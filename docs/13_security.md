# 13 — Security Considerations

The attack surface of this site is deliberately tiny: no database, no user accounts, no sessions, no cookies, no file uploads, one write endpoint. This document covers what remains, and why each control exists.

**Related:** [08 — API Design](./08_api_design.md) · [10 — NFRs §5](./10_non_functional_requirements.md) · [11 — CI/CD §5](./11_deployment_cicd.md)

---

## 1. Threat Model

```mermaid
graph LR
    subgraph Actors["Threat actors"]
        A1["Spam bots<br/>scraping public contact forms"]
        A2["Scrapers<br/>harvesting the email address"]
        A3["Opportunistic attackers<br/>automated vuln scanners"]
        A4["Supply chain<br/>compromised npm package"]
        A5["Cost attacker<br/>trying to exhaust free tiers"]
    end

    subgraph Surface["Attack surface"]
        S1["POST /api/v1/contact<br/>the only write endpoint"]
        S2["GET /api/v1/github/stats<br/>read, cached"]
        S3["POST /api/v1/vitals<br/>write-only telemetry"]
        S4["Static pages<br/>no dynamic behaviour"]
        S5["Build pipeline<br/>secrets + dependencies"]
    end

    A1 --> S1
    A2 --> S4
    A3 --> S1
    A3 --> S2
    A4 --> S5
    A5 --> S1
    A5 --> S3

    style S1 fill:#2d1214,stroke:#f85149,color:#e6edf3
    style S5 fill:#2d1214,stroke:#f85149,color:#e6edf3
```

**What is explicitly out of scope, and why:**

| Not a concern | Reason |
| --- | --- |
| Session hijacking | No sessions, no cookies |
| SQL / NoSQL injection | No database |
| Broken access control | No authenticated resources |
| IDOR | No user-owned objects |
| CSRF | No cookie-based auth; the one write endpoint is same-origin JSON with a Turnstile token |
| Mass assignment | Zod schemas are strict allowlists; unknown keys are stripped |
| File upload attacks | No uploads |
| Server-side request forgery | No user-controlled URLs are fetched |
| Data breach of stored PII | **No PII is stored** — messages are relayed and discarded |

The two genuine risks are **contact-form abuse** and **supply chain**.

---

## 2. Contact Form Abuse Prevention

Four independent layers. Each is bypassable alone; together they stop essentially all automated abuse while remaining invisible to a human.

```mermaid
graph TD
    A["POST /api/v1/contact"] --> B{"Body ≤ 8 KB?"}
    B -->|no| C["413 — rejected before parsing"]
    B -->|yes| D{"Zod strict parse"}
    D -->|fail| E["400 VALIDATION_FAILED"]
    D -->|pass| F{"Layer 1 · honeypot<br/>company === ''?"}
    F -->|filled| G["202 — silent drop"]
    F -->|empty| H{"Layer 2 · dwell time<br/>elapsedMs ≥ 2500?"}
    H -->|too fast| G
    H -->|ok| I{"Layer 3 · Turnstile<br/>siteverify"}
    I -->|invalid| J["400 TURNSTILE_FAILED"]
    I -->|valid| K{"Layer 4 · rate limit<br/>3/10min IP · 20/day global"}
    K -->|exceeded| L["429 + Retry-After"]
    K -->|ok| M["Sanitize → Resend"]

    style G fill:#1c2128,stroke:#8b949e,color:#e6edf3
    style M fill:#0b2a2e,stroke:#22d3ee,color:#e6edf3
```

### Layer 1 — Honeypot

```tsx
<div aria-hidden="true"
     style={{ position: "absolute", left: "-9999px", width: 1, height: 1,
              overflow: "hidden" }}>
  <label htmlFor="company">Company (leave this empty)</label>
  <input id="company" name="company" type="text"
         tabIndex={-1} autoComplete="off" />
</div>
```

Positioned off-screen rather than `display: none` — sophisticated bots skip `display:none` fields, but many still fill anything with a plausible `name`. `aria-hidden` + `tabIndex={-1}` + `autoComplete="off"` keep it invisible to screen readers, keyboard users, and password managers alike.

### Layer 2 — Dwell timer

The client records `mountedAt` on first interaction and sends `elapsedMs`. The server requires **≥ 2500 ms**. No human fills four fields in 2.5 seconds; most scripted submissions take under 200 ms.

### Layer 3 — Cloudflare Turnstile

Managed mode: invisible for the overwhelming majority of visitors, escalating to an interactive challenge only on suspicion. Server-side verification is mandatory and non-bypassable:

```ts
// src/server/contact/turnstile.ts
export async function verifyTurnstile(token: string, ip?: string): Promise<boolean> {
  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
    ...(ip ? { remoteip: ip } : {}),
  });

  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 3000);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body, signal: ac.signal,
    });
    const json = await res.json();
    if (!json.success) logWarn("contact.turnstile_failed", { codes: json["error-codes"] });
    return json.success === true;
  } catch {
    // Turnstile unreachable → FAIL CLOSED. The other three layers remain,
    // but an unverifiable submission is not accepted.
    logError("contact.turnstile_unreachable");
    return false;
  } finally { clearTimeout(t); }
}
```

Turnstile chosen over reCAPTCHA because it is cookieless and privacy-preserving — on a site that otherwise ships **zero** third-party scripts and needs **no cookie banner**, adding Google's tracker would be a real regression.

### Layer 4 — Rate limiting

| Limiter | Window | Failure mode | Rationale |
| --- | --- | --- | --- |
| Per-IP | 3 / 10 min (sliding) | **Fail open** on Redis outage | A Redis blip must not block a genuine recruiter |
| Global | 20 / day (fixed) | **Fail closed** on Redis outage | Caps worst-case spend and protects the Resend quota |

```ts
const ipHash = createHash("sha256")
  .update(clientIp + env.RATE_LIMIT_SALT)
  .digest("hex").slice(0, 32);
```

**Raw IPs are never stored or logged.** The salted hash preserves the limiting property while keeping the endpoint out of personal-data territory.

### Why not a simple CAPTCHA alone

A visible CAPTCHA costs conversions from exactly the audience the site exists for. The layered approach means a recruiter typing a genuine message never sees a challenge, while a script hits four independent walls.

---

## 3. Input Sanitization & Injection

### Email header injection

The classic contact-form vulnerability: a `name` containing `\r\nBcc: victim@example.com` turns the form into an open relay.

Defences, in order:
1. Zod rejects the field on length/format.
2. `sanitize()` strips all control characters including `\r` and `\n`.
3. Values are placed in the email **body and `reply_to`**, never interpolated into raw headers — Resend's SDK takes structured fields, not a raw MIME blob.
4. `from` is a **constant**: `onboarding@resend.dev` (Resend's shared sender — see [04 §10](./04_system_components_modules.md)). The visitor's address goes in `reply_to` only. A user-supplied `from` enables spoofing and destroys sending reputation.
5. `to` is a **constant** read from `CONTACT_TO_EMAIL`, never derived from request input. This is the control that prevents the endpoint being used as an open relay to arbitrary third parties — and it is enforced twice over, since Resend's free tier will itself reject any recipient other than the account owner.

### HTML/script injection into the notification email

```ts
const strip = (s: string) =>
  s.replace(/<[^>]*>/g, "")
   .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
   .replace(/(\r\n|\r|\n){3,}/g, "\n\n")
   .trim();
```

React Email escapes interpolated values by default; `dangerouslySetInnerHTML` appears nowhere in the codebase. A plain-text alternative part is always sent alongside the HTML.

### MDX content

MDX is authored **only by the repository owner** and compiled at build time — it is trusted code, not user input. Nonetheless:
- `rehype-raw` is **not** enabled; arbitrary HTML in MDX is not processed.
- The MDX component map is an allowlist; an unmapped element renders as plain markup.
- Any future user-generated content (blog comments) would require DOMPurify and a separate review — noted in [14](./14_future_extensibility.md).

### URL parameters

The only user-controllable URL input is `?tech=` on `/projects`. It is validated against the known technology list and ignored otherwise — never reflected into the DOM unescaped.

---

## 4. Content Security Policy

```ts
// middleware.ts — nonce-based, per request
export function middleware(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");

  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com`,
    // 'unsafe-inline' for styles is unavoidable with Tailwind/Next's inlined critical CSS.
    // Accepted risk: style injection cannot execute script under this policy.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https://avatars.githubusercontent.com`,
    `font-src 'self'`,
    `connect-src 'self' https://vitals.vercel-insights.com`,
    `frame-src https://challenges.cloudflare.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`,
  ].join("; ");

  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);

  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}
```

**Notes:**
- **No `unsafe-eval`.** Anywhere. This alone blocks a large class of XSS payloads.
- `'strict-dynamic'` means only scripts loaded by a nonce-approved script can execute — safer than host allowlisting.
- `frame-ancestors 'none'` prevents clickjacking.
- The theme boot script ([02 §9.2](./02_ui_ux_design_system.md)) is inline and therefore carries the nonce.
- CSP is rolled out in `Content-Security-Policy-Report-Only` mode first, verified against real traffic, then enforced.

### Additional headers

```ts
{
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "X-Frame-Options": "DENY",              // legacy backstop for frame-ancestors
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
}
```

**Target: Mozilla Observatory grade A**, verified after each production deploy.

---

## 5. Secrets Handling

| Secret | Scope | Storage | Rotation |
| --- | --- | --- | --- |
| `GITHUB_TOKEN` | Fine-grained PAT, **`public_repo:read` only**, no write, no org access | Vercel env (Sensitive) | 90 days |
| `RESEND_API_KEY` | Domain-scoped sending key | Vercel env (Sensitive) | On suspicion |
| `TURNSTILE_SECRET_KEY` | Site-scoped | Vercel env (Sensitive) | On suspicion |
| `UPSTASH_REDIS_REST_TOKEN` | Database-scoped; separate DBs for preview and production | Vercel env (Sensitive) | On suspicion |
| `RATE_LIMIT_SALT` | ≥ 32 random bytes | Vercel env (Sensitive) | On suspicion |

### Rules

1. **No secret ever crosses the `NEXT_PUBLIC_` boundary.** Anything prefixed `NEXT_PUBLIC_` is compiled into the client bundle and is public by definition.
2. All server modules that touch secrets `import "server-only"` — importing them from a Client Component is a **build error**, not a runtime leak.
3. `src/server/platform/env.ts` Zod-validates every variable at module load, so a missing or malformed secret fails the build.
4. **CI greps the built client bundle** for secret-shaped strings (`re_`, `github_pat_`, `0x4AAA`) and fails on a match ([11 §3](./11_deployment_cicd.md)).
5. `.env.local` is gitignored; `.env.example` is committed with placeholder values only.
6. `gitleaks` runs as a pre-commit hook and in CI on the full history.
7. Secrets are never printed in logs. GitHub's log masking is a backstop, not a control.

### If a secret leaks

1. Revoke at the provider **first** — before investigating, before writing a postmortem.
2. Generate a replacement, update Vercel, redeploy.
3. Purge from git history with `git filter-repo` and force-push (public repo).
4. Review provider audit logs for use during the exposure window.
5. Record what happened in `docs/incidents/`.

---

## 6. GitHub API Token Handling

This is worth its own section because the token belongs to a public GitHub identity that also hosts the owner's real projects.

| Control | Detail |
| --- | --- |
| **Least privilege** | Fine-grained PAT, `Public repositories → read-only`. Cannot write code, cannot read private repos, cannot touch org resources, cannot manage anything. If it leaked, the attacker would gain access to data that is already public. |
| **Server-only** | Used exclusively in `src/server/github/client.ts`. There is no client code path to `api.github.com`. |
| **No pass-through** | The endpoint accepts **no parameters**. The login comes from an env var. This prevents the endpoint becoming an open GitHub proxy for arbitrary accounts. |
| **Rate discipline** | Three cache tiers keep origin calls at ~24/day against a 5 000/hour budget — the endpoint cannot be used to exhaust the quota. |
| **Timeout** | 2.5 s abort; a hanging upstream cannot consume function time. |
| **Response validation** | Every response is Zod-parsed before entering the domain; a compromised or changed upstream cannot inject unexpected structure into the render. |
| **Expiry** | 90-day expiry with a calendar reminder. Expiry produces a graceful stale serve ([03 §3.5](./03_low_level_design.md)), not an outage. |

---

## 7. Dependency Security

| Control | Implementation |
| --- | --- |
| Automated updates | Dependabot, weekly, grouped by ecosystem |
| Vulnerability scanning | `pnpm audit --audit-level=high` gates CI |
| Static analysis | GitHub CodeQL on every push and PR |
| Secret scanning | GitHub secret scanning + push protection enabled; `gitleaks` in CI |
| Lockfile integrity | `pnpm install --frozen-lockfile` everywhere; a modified lockfile is visible in every PR diff |
| Provenance | pnpm's strict `node_modules` prevents phantom dependencies |
| Unused dependencies | `knip` in CI — every unused package is removed, shrinking the surface |
| Install scripts | `enable-pre-post-scripts=false` in `.npmrc`; post-install scripts are the primary npm supply-chain vector |
| Dependency count | **Deliberately small.** Every addition is reviewed for weekly downloads, maintenance activity, transitive count, and whether the problem can be solved in ~50 lines instead. |

**Response SLA:** critical/high advisories patched within 7 days; moderate within 30; low at the next routine update.

---

## 8. Privacy

| Aspect | Position |
| --- | --- |
| Cookies | **None.** No consent banner is needed — which is also a UX and performance win. |
| Analytics | Vercel Web Analytics: cookieless, no cross-site identifiers, no fingerprinting |
| IP addresses | Never stored. Used transiently for rate-limit hashing and Turnstile verification, then discarded |
| Contact messages | Relayed to email and discarded. No database row, no log line containing the body or the sender's address |
| Third-party scripts | Two: Vercel Analytics (first-party proxied) and Turnstile (on `/contact` only) |
| Data retention | Contact: 0 (transit only). Analytics: Vercel's default aggregate window. Logs: 30 days, no PII. |
| GDPR posture | No personal data is stored, so there is no controller obligation for storage. The privacy note on `/contact` states plainly what happens to a submitted message. |

---

## 9. Client-Side Security

| Risk | Control |
| --- | --- |
| XSS via content | No `dangerouslySetInnerHTML`; MDX is trusted, build-time, and `rehype-raw` is disabled; CSP has no `unsafe-eval` |
| DOM clobbering | No `document.write`, no `eval`, no `new Function`, no `innerHTML` assignment |
| Prototype pollution | No deep-merge of untrusted objects; Zod strips unknown keys |
| `postMessage` abuse | No `message` listeners except Turnstile's own iframe, origin-checked |
| Open redirect | All internal navigation uses typed `<Link>` with static hrefs; no `?redirect=` parameter exists |
| External links | `rel="noopener noreferrer"` on every `target="_blank"`, plus a visible `↗` so the behaviour is announced and predictable |
| `localStorage` | Stores exactly one key: `theme` (`"light" \| "dark" \| "system"`). Parsed defensively; any other value falls back to `"dark"`. |
| Clipboard | Write only (copy email / copy code). Never reads the clipboard. |

---

## 10. Cost / Availability Abuse

A free-tier site can be attacked by exhausting quotas rather than breaching data.

| Vector | Control |
| --- | --- |
| Contact-form flood → Resend quota | Global 20/day fixed window, fail-closed |
| GitHub stats scraping → function invocations | CDN `s-maxage=3600` absorbs nearly everything; 60/min per-IP limit behind it |
| Vitals beacon flood → Upstash commands | 120/min per IP; 2 KB body cap; 25 % sampling |
| Bandwidth exhaustion | Static assets are CDN-cached and content-hashed; Vercel Hobby's 100 GB is far beyond realistic portfolio traffic |
| Function timeout abuse | `maxDuration: 10` on contact, 2.5 s upstream abort on GitHub |
| Large-body abuse | 8 KB cap on contact, 2 KB on vitals, both enforced **before** parsing |

**Monitoring:** Upstash and Vercel usage reviewed monthly; alerts if bandwidth or email volume exceeds 50 % of the free tier — which would indicate abuse long before a bill.

---

## 11. Security Checklist (pre-launch and per release)

### Configuration
- [ ] All security headers present and correct (verify with securityheaders.com)
- [ ] CSP enforced (not report-only) with no `unsafe-eval`
- [ ] HSTS with `preload`; domain submitted to the preload list
- [ ] HTTPS enforced; HTTP redirects with 301
- [ ] Mozilla Observatory grade A

### Secrets
- [ ] No secret in the client bundle (CI grep passes)
- [ ] `gitleaks` clean across full history
- [ ] GitHub PAT scoped to `public_repo:read` only
- [ ] All Vercel production secrets marked Sensitive
- [ ] `.env.local` gitignored; `.env.example` has no real values

### Contact form
- [ ] Honeypot invisible to humans and to screen readers
- [ ] Dwell-time gate rejects sub-2.5 s submissions
- [ ] Turnstile verified server-side and fails closed
- [ ] Rate limits behave correctly, including with Redis down
- [ ] `from` is constant; sender is in `reply_to` only
- [ ] Header-injection payload (`\r\nBcc:`) is neutralized
- [ ] Message body never appears in any log

### Dependencies
- [ ] `pnpm audit` clean at high/critical
- [ ] CodeQL clean
- [ ] Dependabot enabled with grouped weekly PRs
- [ ] `knip` reports no unused dependencies
- [ ] Install scripts disabled in `.npmrc`

### Application
- [ ] No `dangerouslySetInnerHTML` anywhere (`grep` verified)
- [ ] All external links carry `rel="noopener noreferrer"`
- [ ] All API inputs Zod-validated with strict schemas
- [ ] Error responses leak no provider details or stack traces in production
- [ ] `/api/` disallowed in `robots.txt`
- [ ] Preview deployments carry `X-Robots-Tag: noindex`

---

## 12. Incident Response

| Step | Action |
| --- | --- |
| 1. Contain | Revoke the affected credential, or disable the affected endpoint via a feature flag and redeploy |
| 2. Assess | Review Vercel runtime logs by `requestId`, Upstash command logs, and Resend delivery history for the exposure window |
| 3. Remediate | Patch, rotate, redeploy. Roll back if the fix is not immediate — previous deployments are one click away |
| 4. Verify | Re-run the security checklist and the full CI gate |
| 5. Document | A short entry in `docs/incidents/YYYY-MM-DD-slug.md`: what happened, how it was found, what changed |

**Kill switches** (env-var flags, no code change, effective on redeploy):
- `NEXT_PUBLIC_CONTACT_ENABLED=false` — replaces the form with the direct email address.
- `NEXT_PUBLIC_ENABLE_HERO_CANVAS=false` — removes the canvas entirely.
- `GITHUB_STATS_ENABLED=false` — serves the bundled snapshot unconditionally.

Each of these degrades the site gracefully rather than breaking it, which is the point: **every optional feature has an off switch that leaves a complete, excellent site behind.**

---

**Next:** [14 — Future Extensibility & Maintainability](./14_future_extensibility.md)
