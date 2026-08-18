# 09 — Response Format Standards

One envelope, one error taxonomy, one place it is constructed. Every serverless function on this site returns a response produced by the builders in this document — ad-hoc `NextResponse.json(...)` is a lint error.

**Related:** [08 — API Design](./08_api_design.md) · [10 — NFRs](./10_non_functional_requirements.md)

---

## 1. The Envelope

Every response is exactly one of two shapes. `data` and `error` are **mutually exclusive** — never both, never neither.

### Success

```jsonc
{
  "data":  { /* endpoint-specific payload */ },
  "meta":  { /* always present */ }
}
```

### Failure

```jsonc
{
  "error": {
    "code": "MACHINE_READABLE_CODE",
    "message": "Human-readable, user-facing sentence.",
    "retryable": true,
    "fields": [ /* optional, validation only */ ],
    "retryAfterSeconds": 420,           // optional, 429 only
    "details": { /* optional, non-production only */ }
  },
  "meta":  { /* always present */ }
}
```

### Why a wrapper rather than a bare payload

| Consideration | Bare payload | Envelope |
| --- | --- | --- |
| Adding metadata (cache source, staleness, request id) later | Breaking change | Free |
| Client type-narrowing | `if (Array.isArray(res))` guesswork | `"error" in res` — exhaustive and typed |
| Debuggability | Request id must go in a header, easily lost in logs and screenshots | Visible in the body, copy-pasteable |
| Top-level array security | JSON hijacking (historical, but still a smell) | Always an object |
| Cost | — | ~90 bytes per response |

Ninety bytes on three endpoints is the cheapest extensibility on the site.

---

## 2. `meta` — always present

```ts
interface ResponseMeta {
  /** Correlates the response with the server log line. Echoed from
      X-Request-Id if the client sent one, otherwise generated (UUIDv7). */
  requestId: string;
  /** ISO 8601 UTC, when the response was constructed. */
  timestamp: string;

  /* ── Optional, endpoint-specific ── */
  source?: "memory" | "redis" | "github" | "stale" | "snapshot";
  stale?: boolean;
  ttl?: number;               // seconds of freshness remaining
  version?: "v1";
}
```

`requestId` is also returned as an `X-Request-Id` response header, so it is available to `fetch` callers, to `curl -I`, and to Vercel's log drain — three places that need to agree.

**UUIDv7** is used rather than v4 because it is time-ordered, which makes log correlation and sorting trivial.

---

## 3. Error Codes

A closed union. Adding a code is a deliberate act with a type change, not a string typo.

```ts
// src/lib/http/errors.ts
export const ERROR_CODES = [
  /* 400 */ "VALIDATION_FAILED",
  /* 400 */ "TURNSTILE_FAILED",
  /* 400 */ "MALFORMED_JSON",
  /* 405 */ "METHOD_NOT_ALLOWED",
  /* 413 */ "PAYLOAD_TOO_LARGE",
  /* 429 */ "RATE_LIMITED",
  /* 500 */ "INTERNAL_ERROR",
  /* 502 */ "EMAIL_DELIVERY_FAILED",
  /* 503 */ "UPSTREAM_UNAVAILABLE",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const ERROR_STATUS: Record<ErrorCode, number> = {
  VALIDATION_FAILED:     400,
  TURNSTILE_FAILED:      400,
  MALFORMED_JSON:        400,
  METHOD_NOT_ALLOWED:    405,
  PAYLOAD_TOO_LARGE:     413,
  RATE_LIMITED:          429,
  INTERNAL_ERROR:        500,
  EMAIL_DELIVERY_FAILED: 502,
  UPSTREAM_UNAVAILABLE:  503,
};

export const ERROR_RETRYABLE: Record<ErrorCode, boolean> = {
  VALIDATION_FAILED:     false,   // the user must change something
  TURNSTILE_FAILED:      true,    // a page refresh usually fixes it
  MALFORMED_JSON:        false,
  METHOD_NOT_ALLOWED:    false,
  PAYLOAD_TOO_LARGE:     false,
  RATE_LIMITED:          true,
  INTERNAL_ERROR:        true,
  EMAIL_DELIVERY_FAILED: true,
  UPSTREAM_UNAVAILABLE:  true,
};
```

`retryable` exists so the client can decide **without parsing prose** whether to offer "Try again" or "Fix the highlighted fields." UI behaviour driven by string matching on error messages is a bug waiting to happen.

---

## 4. Message Copy Rules

Error `message` is **user-facing UI copy**, written to the same standard as everything else on the site.

| Rule | ✅ | ❌ |
| --- | --- | --- |
| Say what happened, in plain language | "Verification failed. Please refresh the page and try again." | "Turnstile siteverify returned success: false" |
| Offer a next action | "…or email maharishi6002@gmail.com directly." | "Please try again later." |
| Never leak internals | "Your message couldn't be delivered right now." | "Resend API returned 422: domain not verified" |
| Never blame the user | "A little more detail helps — 20 characters minimum." | "Invalid input: message too short" |
| No error codes in prose | The code lives in `error.code` | "Error 502: EMAIL_DELIVERY_FAILED" |
| Sentence case, full stop, no exclamation marks | "You've sent a few messages already." | "Oops! Something went wrong!!" |

**Diagnostic detail belongs in the logs, keyed by `requestId`** — not in the response. `details` is populated only when `NODE_ENV !== "production"`.

---

## 5. Field-Level Validation Errors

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

- `field` uses **dot notation** for nested paths (`links.repo`) and bracket notation for arrays (`metrics[2].context`).
- `code` is the raw Zod issue code — machine-readable, stable.
- `message` is the same string the client-side resolver produced, because both sides parse with the identical schema. **Client and server can never show contradictory copy.**
- The `fields` array is ordered to match DOM order, so the client can focus the first invalid field by taking `fields[0]`.

**Honeypot rule:** validation failures on the `company` honeypot field are **never** surfaced. That path returns `202` (see [08 §4](./08_api_design.md)) — telling a bot which field betrayed it is free intelligence.

---

## 6. Builder Implementation

The single construction point. Nothing else in the codebase builds a `NextResponse` for an API route.

```ts
// src/lib/http/envelope.ts
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ERROR_STATUS, ERROR_RETRYABLE, type ErrorCode } from "./errors";
import { logError, logWarn } from "@/server/platform/logger";

type Meta = Partial<Omit<ResponseMeta, "requestId" | "timestamp">>;

function baseMeta(extra?: Meta): ResponseMeta {
  return {
    requestId: currentRequestId(),          // AsyncLocalStorage-scoped
    timestamp: new Date().toISOString(),
    version: "v1",
    ...extra,
  };
}

export function ok<T>(data: T, meta?: Meta, headers?: HeadersInit) {
  const m = baseMeta(meta);
  return NextResponse.json({ data, meta: m }, {
    status: 200,
    headers: { "X-Request-Id": m.requestId, ...headers },
  });
}

export function accepted<T>(data: T, meta?: Meta) {
  const m = baseMeta(meta);
  return NextResponse.json({ data, meta: m }, {
    status: 202,
    headers: { "X-Request-Id": m.requestId },
  });
}

export function noContent() {
  return new NextResponse(null, {
    status: 204,
    headers: { "X-Request-Id": currentRequestId() },
  });
}

export function fail(
  code: ErrorCode,
  message: string,
  status = ERROR_STATUS[code],
  cause?: unknown,
  headers?: HeadersInit,
  extra?: { retryAfterSeconds?: number },
) {
  const m = baseMeta();

  // Log server-side faults; client faults are noise at error level.
  if (status >= 500) logError(code, { requestId: m.requestId, cause });
  else if (status === 429) logWarn(code, { requestId: m.requestId });

  return NextResponse.json({
    error: {
      code,
      message,
      retryable: ERROR_RETRYABLE[code],
      ...(extra?.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: extra.retryAfterSeconds } : {}),
      ...(process.env.NODE_ENV !== "production" && cause
        ? { details: serializeCause(cause) } : {}),
    },
    meta: m,
  }, { status, headers: { "X-Request-Id": m.requestId, ...headers } });
}

export function fieldErrors(err: ZodError) {
  const m = baseMeta();
  return NextResponse.json({
    error: {
      code: "VALIDATION_FAILED" satisfies ErrorCode,
      message: "Some fields need attention.",
      retryable: false,
      fields: err.issues
        .filter((i) => i.path[0] !== "company")     // never expose the honeypot
        .map((i) => ({
          field: i.path.join(".").replace(/\.(\d+)\./g, "[$1]."),
          code: i.code,
          message: i.message,
        })),
    },
    meta: m,
  }, { status: 400, headers: { "X-Request-Id": m.requestId } });
}
```

---

## 7. Client-Side Consumption

```ts
// src/lib/http/client.ts
export type ApiSuccess<T> = { data: T; meta: ResponseMeta };
export type ApiFailure    = { error: ApiError; meta: ResponseMeta };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export function isFailure<T>(r: ApiResponse<T>): r is ApiFailure {
  return "error" in r;
}

export async function apiFetch<T>(
  input: RequestInfo, init?: RequestInit,
): Promise<ApiResponse<T>> {
  try {
    const res = await fetch(input, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "X-Request-Id": crypto.randomUUID(),
        ...init?.headers,
      },
    });
    return (await res.json()) as ApiResponse<T>;
  } catch {
    // Network failure — synthesize an envelope so callers have ONE shape to handle.
    return {
      error: {
        code: "INTERNAL_ERROR",
        message: "Couldn't reach the server. Check your connection and try again.",
        retryable: true,
      },
      meta: { requestId: "client-network-failure", timestamp: new Date().toISOString() },
    };
  }
}
```

The synthesized network-failure envelope matters: without it every call site needs a `try/catch` *and* a response check. With it, there is exactly one branch.

```tsx
// Usage in <ContactForm>
const res = await apiFetch<{ id: string; receivedAt: string }>("/api/v1/contact", {
  method: "POST",
  body: JSON.stringify(payload),
});

if (isFailure(res)) {
  if (res.error.fields?.length) {
    res.error.fields.forEach((f) => setError(f.field as keyof ContactInput,
                                             { message: f.message }));
    focusField(res.error.fields[0].field);
  } else {
    setBanner({ message: res.error.message, retryable: res.error.retryable });
  }
  return;                                   // values are never cleared on failure
}

setState("success");                        // res.data is typed and narrowed
```

---

## 8. Non-API Error Surfaces

Route-level failures are **UI**, not JSON, and are designed with the same care as any other screen.

| Surface | File | Design |
| --- | --- | --- |
| Route error | `app/**/error.tsx` | Mono eyebrow `ERROR`, plain-language heading, a `Try again` primary button wired to `reset()`, a secondary link home, and the error `digest` in `--color-fg-subtle` mono so a report can reference it. **Never a stack trace.** |
| Global error | `app/global-error.tsx` | Inline-styled minimal fallback — cannot assume the design system loaded. Dark background, legible text, one link home. |
| 404 | `app/not-found.tsx` | Mono `404`, "That page doesn't exist.", the ⌘K prompt, and direct links to all four case studies. A 404 on a portfolio is a navigation opportunity, not a dead end. |
| Island failure | `<ErrorBoundary>` around `<GitHubPanel>` | Renders the snapshot graph. No visible error. |
| Form failure | Inline banner | See §7. |

All error UIs share the same rule: **state what happened, offer a way forward, never expose internals, never lose the user's work.**

---

## 9. Response Format Test Matrix

Every row is an integration test in `tests/integration/envelope.test.ts` ([12](./12_testing_strategy.md)).

| Scenario | Status | `data`/`error` | Key assertions |
| --- | --- | --- | --- |
| GitHub stats, cache hit | 200 | `data` | `meta.source === "redis"`, `meta.stale === false`, `Cache-Control` present |
| GitHub stats, GitHub 403 | 200 | `data` | `meta.source === "stale"`, `meta.stale === true`, **still 200** |
| GitHub stats, everything down | 200 | `data` | `meta.source === "snapshot"`, contributions array length ≥ 300 |
| Contact, valid | 200 | `data` | `data.id` present, Resend called once with `reply_to` = sender |
| Contact, bad email | 400 | `error` | `fields[0].field === "email"`, message matches the client string exactly |
| Contact, honeypot filled | 202 | `data` | `data.accepted === true`, **no `fields`**, Resend not called |
| Contact, `elapsedMs` 900 | 202 | `data` | Silent drop, Resend not called |
| Contact, bad Turnstile token | 400 | `error` | `code === "TURNSTILE_FAILED"`, `retryable === true` |
| Contact, 4th send in 10 min | 429 | `error` | `Retry-After` header, `retryAfterSeconds` in body, message contains the direct email |
| Contact, 9 KB body | 413 | `error` | Rejected before JSON parse |
| Contact via GET | 405 | `error` | `code === "METHOD_NOT_ALLOWED"` |
| Contact, Resend 500 | 502 | `error` | `code === "EMAIL_DELIVERY_FAILED"`, no provider detail leaked |
| Vitals, valid | 204 | — | Empty body, `X-Request-Id` header present |
| Any response | * | * | `meta.requestId` matches the `X-Request-Id` header |
| Any production error | * | `error` | `details` absent |

---

**Next:** [10 — Non-Functional Requirements](./10_non_functional_requirements.md)
