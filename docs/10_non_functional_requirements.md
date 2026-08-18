# 10 — Non-Functional Requirements

Budgets, thresholds and targets. Everything here is **measured and gated in CI** — an NFR that isn't enforced is a wish.

**Related:** [11 — Deployment & CI/CD](./11_deployment_cicd.md) · [12 — Testing](./12_testing_strategy.md)

---

## 1. Performance

### 1.1 Core Web Vitals targets

Measured at **p75 of field data** (Vercel Speed Insights) and in **lab** (Lighthouse CI, mobile profile: Moto G Power, 4× CPU slowdown, Slow 4G).

| Metric | Good threshold | **Our target** | Gate (lab) | Rationale |
| --- | --- | --- | --- | --- |
| **LCP** | ≤ 2.5 s | **≤ 1.6 s** | fail > 1.8 s | The LCP element is the hero `<h1>` — static text with a preloaded font. There is no image, no JS, and no network dependency on the critical path. 1.6 s is not aspirational; it is what this architecture should produce. |
| **CLS** | ≤ 0.1 | **≤ 0.02** | fail > 0.03 | Every dynamic slot has reserved dimensions; fonts are metric-matched. Anything above 0.02 indicates a genuine bug. |
| **INP** | ≤ 200 ms | **≤ 100 ms** | fail > 150 ms | Interactions are theme toggle, palette open, filter toggle, form input. All are cheap. RHF's uncontrolled inputs keep typing off the re-render path. |
| **FCP** | ≤ 1.8 s | ≤ 1.2 s | fail > 1.5 s | |
| **TTFB** | ≤ 800 ms | ≤ 200 ms | fail > 400 ms | Static HTML from CDN edge cache |
| **TBT** (lab) | ≤ 200 ms | ≤ 120 ms | fail > 200 ms | Proxy for INP in the lab |
| **Speed Index** | ≤ 3.4 s | ≤ 1.8 s | fail > 2.5 s | |

### 1.2 Lighthouse thresholds (enforced per PR)

| Category | Minimum | Target |
| --- | --- | --- |
| Performance | **95** | 99+ |
| Accessibility | **95** | 100 |
| Best Practices | **95** | 100 |
| SEO | **100** | 100 |

Run against the **deployed Vercel preview URL**, mobile emulation, 3 runs, median. Never against `localhost` — a localhost Lighthouse score is a fiction that ignores TLS, CDN, compression and real latency.

**Routes gated:** `/`, `/projects`, `/projects/advanced-lane-follower`, `/about`, `/contact`.

### 1.3 Resource budgets

| Resource | Budget | Enforcement |
| --- | --- | --- |
| First-load JS, `/` | ≤ 80 KB gz | `size-limit` in CI |
| First-load JS, `/projects/[slug]` | ≤ 70 KB gz | `size-limit` |
| First-load JS, `/contact` | ≤ 100 KB gz | `size-limit` |
| Lazy palette chunk | ≤ 18 KB gz | `size-limit` |
| CSS, all routes | ≤ 22 KB gz | `size-limit` |
| Fonts | ≤ 90 KB total (2 files) | Manual review on any font change |
| Largest image | ≤ 120 KB (AVIF) | `next/image` + build check |
| Total page weight, `/` | ≤ 320 KB | Lighthouse `resource-summary` assertion |
| Total requests, `/` | ≤ 22 | Lighthouse assertion |
| Third-party requests | **≤ 2** (Vercel Analytics; Turnstile on `/contact` only) | Lighthouse `third-party-summary` |
| Main-thread work | ≤ 1.5 s | Lighthouse `mainthread-work-breakdown` |

### 1.4 Caching strategy

| Asset class | `Cache-Control` | Notes |
| --- | --- | --- |
| Immutable build assets (`/_next/static/*`) | `public, max-age=31536000, immutable` | Content-hashed |
| Fonts | `public, max-age=31536000, immutable` | Self-hosted |
| Images (`/_next/image`) | `public, max-age=31536000, immutable` | |
| Static HTML pages | `public, max-age=0, must-revalidate` + CDN `s-maxage` | Instant deploys, no stale HTML |
| `/api/v1/github/stats` | `public, s-maxage=3600, stale-while-revalidate=86400` | |
| `/api/v1/contact`, `/api/v1/vitals` | `no-store` | |
| OG images | `public, max-age=31536000, immutable` | Deterministic per slug |

---

## 2. Animation Performance Budget

The design system's motion is only credible if it never drops a frame. These are hard limits.

| Constraint | Value | Enforcement |
| --- | --- | --- |
| Frame budget | **≤ 16.7 ms** at 60 Hz; ≤ 8.3 ms at 120 Hz | Playwright trace assertion on the hero stagger, card hover, and page transition |
| Animatable properties | **`transform`, `opacity`, `filter` only** | Stylelint rule + code review; DevTools paint-flashing check in design QA |
| Layout-affecting change | Must use Motion `layout`/`layoutId` (FLIP) or View Transitions | Architectural; reviewed |
| Simultaneous animating elements | ≤ **12** per viewport | Stagger caps in `staggerParent`; lists virtualize beyond 12 |
| `will-change` | Applied only for the animation's duration, then removed | `useAnimationHint()` hook; a permanent `will-change` promotes a layer forever and costs GPU memory |
| Compositor layers | ≤ 20 concurrently | DevTools Layers panel spot-check |
| Long-running loops (hero canvas) | ≤ 30 fps, ≤ 2 ms scripting/frame, paused off-screen and on `document.hidden` | `IntersectionObserver` + `visibilitychange`; gated by device capability |
| Entrance animation duration | ≤ 480 ms total, including stagger | `DUR` tokens; no inline durations permitted |
| Scroll listeners | Zero. `IntersectionObserver` and `useScroll` (rAF-throttled) only | Lint rule banning `addEventListener("scroll")` |
| Dropped frames during page transition | 0 | Playwright `--enable-gpu-benchmarking` trace |

**Verification method:** a Playwright test records a performance trace while triggering each catalogued motion pattern ([02 §6.4](./02_ui_ux_design_system.md)) and asserts that no frame exceeds the budget and that no `Layout` or `Paint` event occurs during the animation window.

---

## 3. Accessibility

| Requirement | Target | Verification |
| --- | --- | --- |
| WCAG conformance | **2.1 Level AA**, AAA contrast on body text | axe + manual audit |
| Automated violations | **0** on every route, both themes | `@axe-core/playwright` in CI |
| Keyboard operability | 100 % of functionality | Playwright keyboard-only journey |
| Focus visibility | Every focusable element, both themes | VRT snapshots of focus states |
| Focus management | Correct on route change, palette open/close, mobile sheet, form success/error | E2E assertions |
| Screen-reader pass | VoiceOver/Safari + NVDA/Firefox on `/` and one case study | Manual, per release |
| Contrast | Every token pair ≥ its threshold ([02 §2.5](./02_ui_ux_design_system.md)) | `scripts/check-contrast.ts` in CI |
| Reflow | No horizontal scroll at 320 px width or 200 % zoom | Playwright viewport tests |
| Text spacing (1.4.12) | No clipping under the WCAG spacing overrides | Manual QA bookmarklet |
| Reduced motion | Full functionality, no information lost, nothing stuck at `opacity: 0` | Playwright with `reducedMotion: "reduce"` |
| Forced colors | All affordances visible in Windows High Contrast | Manual, per release |
| No-JS | All content readable, all links functional | `tests/e2e/no-js.spec.ts` |

---

## 4. SEO & Discoverability

| Requirement | Implementation |
| --- | --- |
| Indexable content in initial HTML | 100 % — SSG, no client-rendered content |
| Unique `<title>` and meta description per route | `generateMetadata()` from content |
| Canonical URLs | Absolute, `trailingSlash: false`, redirect duplicates |
| Structured data | `Person`, `SoftwareSourceCode` (×4), `BreadcrumbList`, `WebSite` — validated by Google's Rich Results Test in CI |
| Sitemap | Auto-generated, submitted to Search Console |
| `robots.txt` | Allows all; disallows `/api/`; references sitemap |
| OG/Twitter cards | Per-route images via `/og/*`, 1200×630 |
| Heading hierarchy | One `h1`; no skipped levels — axe-verified |
| Image alt text | Mandatory in the schema (`cover.alt` ≥ 10 chars) |
| Mobile-friendly | Responsive, viewport meta, 44 px targets |
| HTTPS + HSTS | Enforced with preload |
| Target queries | "Maharishi M", "Maharishi M portfolio", "Maharishi M SDE", plus long-tail: "ROS 2 lane follower portfolio", "pure pursuit computer vision project" |

---

## 5. Security

Full treatment in [13](./13_security.md); the measurable targets:

| Requirement | Target |
| --- | --- |
| Security headers | HSTS (2 y, preload), CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` |
| CSP | No `unsafe-eval`; `unsafe-inline` for styles only (Tailwind/Next requirement), scripts nonce-based |
| Mozilla Observatory | Grade **A** minimum |
| Secrets in client bundle | **Zero** — CI greps the build output for known secret prefixes (`re_`, `github_pat_`, `0x4AAA`) |
| Dependency vulnerabilities | 0 high/critical; `pnpm audit` gates CI |
| Dependency freshness | Dependabot weekly; security patches within 7 days |
| Contact form abuse | 4 independent layers ([03 §4](./03_low_level_design.md)) |
| PII storage | **None.** No database, no message retention, no IP logging (hashed only, for counters) |
| Cookies | **Zero.** No consent banner needed, which is also a UX win |

---

## 6. Reliability & Availability

| Requirement | Target | Mechanism |
| --- | --- | --- |
| Uptime | ≥ 99.9 % | Vercel SLA; static pages survive function outages entirely |
| Page availability during a GitHub outage | 100 % | 3-tier cache + bundled snapshot |
| Page availability during an Upstash outage | 100 % | Cache reads fail soft; rate limiter documented fail-open/closed |
| Page availability during a Resend outage | 100 % (form degrades) | `502` with the direct email offered; values preserved |
| Deploy failure blast radius | 0 | Atomic immutable deployments; previous build stays live until the new one is healthy |
| Rollback time | ≤ 60 s | Promote previous deployment — no rebuild |
| Data loss risk | None | Content is in git; there is no mutable state |
| Uptime monitoring | 5-minute checks on `/` and `/api/v1/github/stats` | UptimeRobot free tier → email alert |

---

## 7. Observability

### Structured logging

```ts
// Every log line is a single-line JSON object on stdout.
{
  "level": "warn",
  "event": "github.rate_limited",
  "requestId": "018f3c2a-9b41-7c3d-a5e2-1f0b7c9d4e21",
  "durationMs": 2503,
  "resetAt": "2026-08-16T12:00:00Z",
  "timestamp": "2026-08-16T11:04:33.812Z"
}
```

**Redaction is allowlist-based, not denylist-based.** Only explicitly permitted keys are serialized, so a future refactor cannot accidentally log a message body, an email address, or a raw IP.

```ts
const ALLOWED = new Set([
  "level","event","requestId","durationMs","status","code","source",
  "stale","resetAt","path","metric","value","rating","timestamp",
]);
```

### Event catalogue

| Event | Level | Meaning |
| --- | --- | --- |
| `github.fetch_ok` | info | Origin fetch succeeded — includes `durationMs` |
| `github.cache_hit` | debug | Includes `source` |
| `github.rate_limited` | **warn** | Includes `resetAt` |
| `github.fetch_failed` | **error** | Origin failed; a stale/snapshot serve followed |
| `github.parse_failed` | **error** | Upstream schema changed — needs attention |
| `contact.sent` | info | Successful delivery (no PII) |
| `contact.dropped` | info | Honeypot or dwell-time drop |
| `contact.rate_limited` | warn | |
| `contact.mail_failed` | **error** | Resend failure |
| `redis.unavailable` | warn | Degraded, not broken |
| `vitals.poor` | warn | A CWV metric landed in the "poor" bucket |

### Alerting

| Trigger | Channel | Urgency |
| --- | --- | --- |
| `github.parse_failed` or `github.fetch_failed` ≥ 3× in 1 h | Email | Next day |
| `contact.mail_failed` (any) | Email | **Immediate** — a lost recruiter message is the worst failure this site can have |
| Uptime check fails twice consecutively | Email | Immediate |
| p75 LCP > 2.0 s over 7 days | Speed Insights digest | Weekly review |
| Lighthouse CI regression on `main` | GitHub Actions failure | Blocks merge |

### Dashboards

- **Vercel Speed Insights** — field CWV by route and device.
- **Vercel Web Analytics** — page views, referrers, the six custom events ([04 §7](./04_system_components_modules.md)).
- **Vercel Runtime Logs** — filterable by `requestId`.
- **Upstash console** — rate-limit hit rates, command volume against the free tier.

---

## 8. Maintainability

| Requirement | Target |
| --- | --- |
| Time to add a project | **≤ 30 minutes**, content-only, zero code changes |
| Time to onboard a new contributor | ≤ 1 hour from clone to running dev server |
| Test coverage | ≥ 80 % overall; ≥ 95 % on `src/server/**` |
| Type coverage | 100 % — `strict`, zero `any`, zero `@ts-ignore` without a justifying comment |
| Build time | ≤ 90 s cold, ≤ 30 s incremental |
| Dev server start | ≤ 3 s (Turbopack) |
| Documentation | This `docs/` set kept current; ADRs for any decision that contradicts it |
| Dead code | 0 — `knip` in CI reports unused files, exports and dependencies |

---

## 9. Cost

**Hard constraint: the site must cost $0/month, permanently.** No free trial that converts to paid, no first-year-free domain, no tier that requires a card on file.

| Item | Provider | Monthly | Ceiling |
| --- | --- | --- | --- |
| Domain | `maharishi.is-a.dev` — [is-a-dev registry](https://github.com/is-a-dev/register) | **$0** | Permanent, no renewal |
| Hosting, CDN, functions, analytics | Vercel Hobby | **$0** | 100 GB bandwidth/mo |
| Redis (cache + rate limit) | Upstash free | **$0** | 10 k commands/day |
| Email | Resend free | **$0** | 3 000 emails/mo |
| Bot protection | Cloudflare Turnstile | **$0** | Unlimited |
| Uptime monitoring | UptimeRobot free | **$0** | 50 monitors |
| **Total** | | **$0/month** | |

**Headroom.** At realistic portfolio traffic the system uses a rounding error of each ceiling: ~24 GitHub calls/day against 10 k Upstash commands, and the contact form's own global limiter caps sending at 20/day against a 3 000/month quota — so the abuse controls in [13 §10](./13_security.md) double as cost controls.

**Cost ceiling before action:** if Vercel bandwidth exceeds 50 GB/month or Resend exceeds 1 500 emails/month — half of either free tier — investigate abuse first. Legitimate traffic at that level would be extraordinary for a personal portfolio. The response is never to upgrade a tier by reflex; the kill switches in [13 §12](./13_security.md) can shed load without spending anything.

---

## 10. Browser & Device Support

| Tier | Browsers | Commitment |
| --- | --- | --- |
| **Tier 1 — fully supported, tested** | Chrome/Edge (last 2), Safari 17+, Firefox (last 2), iOS Safari 17+, Chrome Android | Pixel-perfect, all features, all animations |
| **Tier 2 — functional, degraded** | Safari 16, Firefox ESR, Samsung Internet | All content and functionality; View Transitions fall back to instant swaps; `:has()` fallbacks used |
| **Tier 3 — content only** | IE11, Opera Mini, JS disabled | Readable, navigable, semantically correct — no styling guarantees |

**Progressive enhancements** (present when supported, silently absent otherwise): View Transitions, `:has()` cross-highlight, `backdrop-filter`, container queries, `text-wrap: balance`, `content-visibility`, P3 color gamut.

**Test devices:** Moto G Power (perf floor), iPhone SE 2020 (small viewport), iPhone 15 Pro (120 Hz, notch/safe areas), iPad, MacBook Pro 14″, 1080p Windows laptop, 1440p external display.

---

## 11. Error Handling Policy

| Failure class | Policy |
| --- | --- |
| Expected upstream failure (GitHub down) | Degrade silently with disclosed staleness; log `error`; never show an error UI |
| Expected user error (invalid email) | Inline, specific, actionable; preserve input |
| Expected infra failure (Resend down) | Show the failure honestly, offer the direct email, preserve input |
| Unexpected render error | Route-level `error.tsx` with `reset()`; log the digest |
| Unexpected root error | `global-error.tsx`, inline-styled |
| Non-critical island failure | Error boundary → fallback content; never propagates |
| Hydration mismatch | Prevented structurally: no `Date.now()`, `Math.random()`, or locale-dependent formatting in render |

**Universal rules:**
1. Never lose user input.
2. Never show a stack trace or a provider error string to a visitor.
3. Always offer a next action.
4. Every error is logged with a `requestId` the visitor could quote.
5. An error state must be as designed as a success state — it is the moment a visitor is most likely to judge the engineering.

---

**Next:** [11 — Deployment Architecture & CI/CD](./11_deployment_cicd.md)
