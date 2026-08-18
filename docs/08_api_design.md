# 08 — API Design

Three endpoints. Every one of them is designed so that its failure is invisible or graceful in the UI.

**Base path:** `https://maharishi.is-a.dev/api/v1`
**Transport:** HTTPS only, JSON only (`application/json; charset=utf-8`)
**Related:** [09 — Response Formats](./09_response_formats.md) · [13 — Security](./13_security.md)

---

## 1. Principles

| Principle | Application |
| --- | --- |
| **Small surface** | Three endpoints. Anything that can be a static file is a static file. |
| **Path versioning** | `/api/v1/*`. Chosen over header negotiation because it is debuggable from a browser address bar and trivially cacheable per version. |
| **Uniform envelope** | Every response — success or failure — is `{ data, meta }` or `{ error, meta }`. No endpoint returns a bare array or a bare string. |
| **Server is the source of truth** | Client validation exists for UX only. The server re-validates everything with the same Zod schema. |
| **Fail visibly to logs, invisibly to users** | A GitHub outage produces a `warn` log and a cached graph, not an error UI. |
| **No authentication today, extensible tomorrow** | There is no write surface beyond the contact form. The bearer-token pattern for future admin endpoints is specified in §6 so it isn't improvised later. |

### Endpoint summary

| Method | Path | Runtime | Auth | Rate limit | Cache |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/github/stats` | Node | none (public) | 60/min per IP | `s-maxage=3600, swr=86400` |
| `POST` | `/api/v1/contact` | Node | Turnstile | 3/10 min IP · 20/day global | `no-store` |
| `POST` | `/api/v1/vitals` | Edge | none | 120/min per IP | `no-store` |

---

## 2. Common Conventions

### Headers

**Request**
```http
Content-Type: application/json
Accept: application/json
X-Request-Id: <uuid>          # optional; echoed back, generated if absent
```

**Response (all endpoints)**
```http
Content-Type: application/json; charset=utf-8
X-Request-Id: 018f3c2a-...    # always present; the log correlation key
X-Content-Type-Options: nosniff
Cache-Control: <per endpoint>
```

### Status codes used

| Code | Meaning in this API |
| --- | --- |
| `200` | Success with a body |
| `202` | Accepted but not acted on — used **only** for silently-dropped bot submissions |
| `204` | Success, no body — vitals ingest |
| `400` | Validation failure or a failed Turnstile token |
| `405` | Wrong method |
| `413` | Body exceeds the size cap |
| `429` | Rate limited — always accompanied by `Retry-After` |
| `500` | Unexpected server error |
| `502` | Downstream provider (Resend) failed |
| `503` | Upstream unavailable and no fallback (theoretically unreachable for GitHub) |

Codes `401`/`403` are absent — nothing here is authenticated. They are reserved for the future admin surface (§6).

---

## 3. `GET /api/v1/github/stats`

Proxies, normalizes and caches GitHub data so the browser never contacts `api.github.com` and the token never leaves the server.

### Request

```http
GET /api/v1/github/stats HTTP/1.1
Host: maharishi.is-a.dev
Accept: application/json
```

No parameters. The login is a server-side environment variable (`GITHUB_LOGIN=Rishiey-txt`) — accepting it as a query parameter would turn this endpoint into an open GitHub proxy for anyone's account, which is an abuse vector for zero benefit.

### Success — `200`

```jsonc
{
  "data": {
    "login": "Rishiey-txt",
    "totalContributions": 842,
    "totalCommits": 611,
    "totalPullRequests": 37,
    "publicRepos": 18,
    "contributions": [
      { "date": "2025-08-17", "count": 0, "level": 0 },
      { "date": "2025-08-18", "count": 4, "level": 2 },
      { "date": "2025-08-19", "count": 11, "level": 4 }
      // … 365 entries, oldest first
    ],
    "topRepositories": [
      {
        "name": "advanced-lane-follower",
        "description": "Real-time lane detection and pure-pursuit control for an Ackermann vehicle",
        "url": "https://github.com/Rishiey-txt/advanced-lane-follower",
        "stars": 12,
        "forks": 3,
        "pushedAt": "2026-07-28T09:14:02Z",
        "primaryLanguage": { "name": "Python", "color": "#3572A5" },
        "topics": ["computer-vision", "opencv", "robotics", "control-systems"]
      }
      // … up to 12
    ],
    "languages": [
      { "name": "Python",     "percentage": 58.4, "color": "#3572A5" },
      { "name": "C++",        "percentage": 18.1, "color": "#f34b7d" },
      { "name": "JavaScript", "percentage": 14.9, "color": "#f1e05a" },
      { "name": "TypeScript", "percentage": 8.6,  "color": "#3178c6" }
    ],
    "generatedAt": "2026-08-16T11:04:33.812Z"
  },
  "meta": {
    "requestId": "018f3c2a-9b41-7c3d-a5e2-1f0b7c9d4e21",
    "source": "redis",
    "stale": false,
    "ttl": 2841,
    "timestamp": "2026-08-16T11:51:12.004Z"
  }
}
```

### `meta.source` values

| Value | Meaning | UI consequence |
| --- | --- | --- |
| `memory` | Warm lambda cache (< 60 s) | — |
| `redis` | Upstash cache (< 1 h) | — |
| `github` | Fresh origin fetch | — |
| `stale` | Redis stale copy (≤ 7 d); GitHub failed | Muted `cached` chip + "synced Xh ago" |
| `snapshot` | Build-time JSON; Redis and GitHub both unavailable | Muted `cached` chip |

`meta.stale === true` for the last two. **There is no error response the UI has to handle** — see [03 §3.5](./03_low_level_design.md).

### Error — `503` (defensive only)

Reachable only if the bundled snapshot itself fails schema validation, i.e. a broken deployment.

```jsonc
{
  "error": {
    "code": "UPSTREAM_UNAVAILABLE",
    "message": "GitHub statistics are temporarily unavailable.",
    "retryable": true
  },
  "meta": {
    "requestId": "018f3c2a-…",
    "timestamp": "2026-08-16T11:51:12.004Z"
  }
}
```

### Caching headers

```http
Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400
Vary: Accept-Encoding
```

The CDN serves the cached response for an hour and continues serving it for up to a further day while revalidating in the background. Combined with the three server-side tiers, GitHub sees roughly **24 requests per day** against a 5 000/hour budget.

### Rate limit
60 requests/minute per hashed IP — generous for a public endpoint, tight enough to stop scraping. Exceeding it returns `429` with `Retry-After`.

---

## 4. `POST /api/v1/contact`

The only write surface on the site. Four independent abuse defences ([13 §2](./13_security.md)).

### Request

```http
POST /api/v1/contact HTTP/1.1
Content-Type: application/json
X-Request-Id: 018f3c2b-…
```

```jsonc
{
  "name": "Priya Raghavan",
  "email": "priya.raghavan@example.com",
  "subject": "SDE-1 opening — backend platform team",
  "message": "Hi Maharishi — I came across the Advanced Lane Follower case study and the 20 Hz control loop write-up. We have an SDE-1 opening on our backend platform team. Would you be open to a conversation this week?",
  "company": "",
  "elapsedMs": 47210,
  "token": "0.k3Jd8fL2…"
}
```

| Field | Type | Constraints |
| --- | --- | --- |
| `name` | string | trimmed, 2–80 |
| `email` | string | trimmed, lowercased, valid email, ≤ 160 |
| `subject` | string | optional, ≤ 120; defaults to "New portfolio message" |
| `message` | string | trimmed, 20–2000 |
| `company` | string | **honeypot** — must be `""`; any value ⇒ silent drop |
| `elapsedMs` | int | time from form mount to submit; server requires ≥ 2500 |
| `token` | string | Cloudflare Turnstile response token |

**Body size cap: 8 KB.** Exceeded ⇒ `413`, evaluated before parsing.

### Success — `200`

```jsonc
{
  "data": {
    "id": "3f7c1b2e-4a8d-4c11-9e6f-2a5b8c7d1e40",
    "receivedAt": "2026-08-16T11:52:03.117Z"
  },
  "meta": {
    "requestId": "018f3c2b-…",
    "timestamp": "2026-08-16T11:52:03.301Z"
  }
}
```

`id` is Resend's message id — useful for the owner when tracing a delivery, meaningless to an attacker.

### Silent drop — `202`

Returned when the honeypot is filled or `elapsedMs < 2500`. **Deliberately indistinguishable from success** so bots receive no signal about what to change.

```jsonc
{
  "data": { "accepted": true },
  "meta": { "requestId": "018f3c2b-…", "timestamp": "2026-08-16T11:52:03.301Z" }
}
```

The real client never sees this path — the honeypot is off-screen and a human cannot complete a 4-field form in under 2.5 seconds.

### Validation failure — `400`

```jsonc
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Some fields need attention.",
    "retryable": false,
    "fields": [
      { "field": "email",   "code": "invalid_string", "message": "Enter a valid email address" },
      { "field": "message", "code": "too_small",      "message": "A little more detail helps — 20 characters minimum" }
    ]
  },
  "meta": { "requestId": "018f3c2b-…", "timestamp": "2026-08-16T11:52:03.301Z" }
}
```

`fields[].message` strings come from the **same shared Zod schema** the client used, so the server can never contradict the inline errors the user already saw.

### Turnstile failure — `400`

```jsonc
{
  "error": {
    "code": "TURNSTILE_FAILED",
    "message": "Verification failed. Please refresh the page and try again.",
    "retryable": true
  },
  "meta": { "requestId": "018f3c2b-…", "timestamp": "…" }
}
```

### Rate limited — `429`

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 420
X-RateLimit-Limit: 3
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1786954323
```

```jsonc
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "You've sent a few messages already. Please try again in 7 minutes — or email maharishi6002@gmail.com directly.",
    "retryable": true,
    "retryAfterSeconds": 420
  },
  "meta": { "requestId": "018f3c2b-…", "timestamp": "…" }
}
```

The message **offers the direct email as an alternative**. A rate limit that dead-ends a genuine recruiter is a product failure regardless of how correct the security logic is.

### Delivery failure — `502`

```jsonc
{
  "error": {
    "code": "EMAIL_DELIVERY_FAILED",
    "message": "Your message couldn't be delivered right now. Please email maharishi6002@gmail.com directly — your text is still in the form.",
    "retryable": true
  },
  "meta": { "requestId": "018f3c2b-…", "timestamp": "…" }
}
```

The client preserves all form values on every failure path.

### Handler skeleton

```ts
// src/app/api/v1/contact/route.ts
import { ContactSchema } from "@/lib/schemas/contact";
import { submitContact } from "@/server/contact/service";
import { ok, accepted, fail, fieldErrors } from "@/lib/http/envelope";
import { hashIp, clientIp } from "@/server/platform/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const MAX_BODY = 8 * 1024;

export async function POST(req: Request) {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BODY) return fail("PAYLOAD_TOO_LARGE", "Message is too large.", 413);

  const parsed = ContactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fieldErrors(parsed.error);                       // 400

  const result = await submitContact(parsed.data, {
    ipHash: hashIp(clientIp(req)),
    userAgent: req.headers.get("user-agent") ?? "",
  });

  switch (result.status) {
    case "dropped":      return accepted({ accepted: true });               // 202
    case "turnstile":    return fail("TURNSTILE_FAILED", "Verification failed. Please refresh the page and try again.", 400);
    case "rate-limited": return fail("RATE_LIMITED", rateLimitCopy(result.retryAfter), 429,
                                     undefined, { "Retry-After": String(result.retryAfter) });
    case "mail-failed":  return fail("EMAIL_DELIVERY_FAILED", "…", 502);
    case "sent":         return ok({ id: result.id, receivedAt: result.receivedAt });
  }
}

export async function GET() { return fail("METHOD_NOT_ALLOWED", "Use POST.", 405); }
```

The handler is a controller: parse, delegate, map results to envelopes. All logic is in `src/server/contact/service.ts`, unit-testable without HTTP.

---

## 5. `POST /api/v1/vitals`

Real-user monitoring ingest. Runs on the Edge runtime because it must be fast and globally close, and it does no I/O beyond forwarding.

### Request

```jsonc
{
  "name": "LCP",
  "value": 912,
  "rating": "good",
  "path": "/projects/advanced-lane-follower",
  "id": "v4-1786954111234-8271",
  "attribution": { "element": "main > header > h1" }
}
```

### Response — `204 No Content`

No body. The client uses `navigator.sendBeacon`, which ignores responses entirely; returning a body would be wasted bytes.

### Constraints

| Constraint | Value |
| --- | --- |
| Body cap | 2 KB |
| Sampling | 25 % in production, 100 % in preview |
| Rate limit | 120/min per hashed IP |
| PII | **None accepted.** Any unrecognised field is dropped by the Zod schema; there is no session id, user id, or IP in the payload. `path` is capped at 120 chars. |
| Cache | `no-store` |

---

## 6. Authentication — current state and future contract

**There is no authenticated endpoint today**, and adding one would be the largest security change the site could make. The contract below is specified now so that if a future admin surface is built (draft previews, a CMS webhook, a contact-message archive), it is not improvised.

### Future pattern

```http
POST /api/v1/admin/revalidate
Authorization: Bearer <ADMIN_API_TOKEN>
Content-Type: application/json

{ "paths": ["/projects/new-project", "/projects"] }
```

Rules, should it ever be built:

1. **Bearer token in `Authorization`**, compared with `crypto.timingSafeEqual` — never `===`, which leaks length and prefix through timing.
2. Token ≥ 32 random bytes, stored only in Vercel env vars, rotated on any suspicion.
3. Every admin route is under `/api/v1/admin/*` and blocked by `middleware.ts` unless the header is present — defence in depth, so a forgotten check in one handler isn't fatal.
4. `401` for a missing/invalid token, `403` for a valid token lacking scope. Both responses are **constant-time and identical in shape** to avoid enumeration.
5. Rate limited to 10/min regardless of validity.
6. Admin requests are logged with the request id, path, and outcome — never the token.
7. Webhook receivers (e.g. a future CMS) verify an HMAC signature over the raw body with a replay window of ±5 minutes, not a shared bearer token.

### CORS

All endpoints are **same-origin only.** No `Access-Control-Allow-Origin` header is emitted, so browsers block cross-origin XHR by default. This is correct: nothing here is a public API. If a public read-only GitHub-stats endpoint is ever wanted, it would get an explicit allowlist rather than `*`.

---

## 7. Versioning Policy

| Change | Requires a new version? |
| --- | --- |
| Adding an optional response field | No |
| Adding an optional request field | No |
| Adding a new error code | No — clients must treat unknown codes as generic failures |
| Renaming or removing a field | **Yes → `/api/v2`** |
| Changing a field's type or units | **Yes** |
| Changing an endpoint's semantics | **Yes** |

`v1` and `v2` would coexist as sibling route directories; `v1` gets a `Deprecation` and `Sunset` header for at least 90 days before removal. For a single-owner site with a single first-party client this is mostly ceremony — but it is cheap ceremony, and it is the correct habit to demonstrate on a portfolio.

---

## 8. Future Endpoints (reserved, not built)

| Endpoint | Purpose | Notes |
| --- | --- | --- |
| `GET /api/v1/content/projects` | JSON feed of projects | Only if an external consumer appears; today the content is embedded in static HTML, which is faster and better for SEO |
| `GET /api/v1/search` | Server-side search | Only if content exceeds ~200 items; below that the client-side index is smaller and instant |
| `POST /api/v1/admin/revalidate` | On-demand ISR for a future CMS | Contract in §6 |
| `GET /api/v1/blog/rss` | RSS feed | Will be a static `app/rss.xml/route.ts`, not an API |

**Design note:** the strong bias is that new capabilities become **static build outputs**, not endpoints. An endpoint is a permanent operational and security liability; a static file is not.

---

**Next:** [09 — Response Format Standards](./09_response_formats.md)
