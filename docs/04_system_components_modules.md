# 04 — System Components & Modules

Module decomposition, responsibilities, contracts, and enforced boundaries.

**Related:** [01 — HLD](./01_high_level_architecture.md) · [06 — Project Structure](./06_project_structure.md)

---

## 1. Module Map

```mermaid
graph TD
    subgraph P["① Presentation"]
        M1["M1 · Design System / UI Kit"]
        M2["M2 · Feature Components"]
        M3["M3 · Motion Runtime"]
    end
    subgraph A["② Application"]
        M4["M4 · Rendering Layer"]
        M5["M5 · SEO Module"]
        M6["M6 · Analytics & Vitals"]
    end
    subgraph D["③ Domain"]
        M7["M7 · Content Layer"]
    end
    subgraph I["④ Integration"]
        M8["M8 · GitHub Stats Service"]
        M9["M9 · Contact / Notification Service"]
        M10["M10 · Platform Services<br/>cache · rate-limit · logging"]
    end

    M2 --> M1
    M2 --> M3
    M1 --> M3
    M4 --> M2
    M4 --> M7
    M4 --> M5
    M4 --> M6
    M4 --> M8
    M2 -.->|"HTTP only"| M9
    M8 --> M10
    M9 --> M10
    M5 --> M7
    M2 -.->|"typed props"| M7

    style M1 fill:#0b2a2e,stroke:#22d3ee,color:#e6edf3
    style M7 fill:#161b22,stroke:#30363d,color:#e6edf3
```

**The dependency law:** arrows point downward and rightward only. Specifically:

| Rule | Rationale |
| --- | --- |
| M1 (Design System) imports **nothing** from M2, M7, M8, M9 | The UI kit must be extractable to a separate package and usable in a future blog or a Storybook without dragging content or integrations |
| M7 (Content) imports **no React** | Content is data; it must be consumable by the search-index generator, the sitemap, and the OG route — none of which render React |
| M8/M9/M10 are `server-only` | Enforced by the `server-only` package: importing them from a Client Component is a build error, not a runtime leak |
| M2 reaches M9 only over HTTP | The contact form is a client island; it must never import server code |

Enforced by `eslint-plugin-boundaries` with `no-restricted-imports` fallbacks. Violations fail CI.

---

## 2. M1 — Design System / UI Kit

**Location:** `src/components/ui/**`, `src/styles/**`
**Owner concern:** visual and interaction consistency.

### Responsibilities
- Own all design tokens (color, type, space, radius, motion, elevation) as CSS custom properties + a mirrored TS export.
- Provide unstyled-to-styled primitives with complete state coverage and baked-in accessibility.
- Provide the theming mechanism (`ThemeProvider`, boot script, `<ThemeToggle>`).
- Guarantee every primitive is keyboard-operable and passes axe in isolation.

### Explicitly not responsible for
- Knowing what a "Project" is.
- Fetching anything.
- Page layout composition (that's M2/M4).

### Public surface

```ts
// src/components/ui/index.ts
export { Button }        from "./button";
export { Tag }           from "./tag";
export { Card }          from "./card";
export { Input, Textarea, Field, FieldError } from "./form";
export { Kbd }           from "./kbd";
export { Callout }       from "./callout";
export { CodeBlock }     from "./code-block";
export { Section }       from "./section";
export { Prose }         from "./prose";
export { Skeleton }      from "./skeleton";
export { VisuallyHidden } from "./visually-hidden";
export { Tooltip }       from "./tooltip";
export { Toast, useToast } from "./toast";
export { ThemeToggle }   from "./theme-toggle";
```

### Contracts
- **No hard-coded color, spacing, or duration values.** Enforced by Stylelint (`declaration-property-value-allowed-list` on `color`, `background-color`, `padding`, `margin`, `transition-duration`).
- Every primitive forwards `ref` and spreads `...rest` onto its root — no prop is silently swallowed.
- Every primitive accepts `className` merged via `cn()` (clsx + tailwind-merge) so consumers can adjust without `!important`.
- Variants declared with `cva` so the variant matrix is a single readable table, and TypeScript rejects invalid combinations.

```tsx
// Representative: src/components/ui/button.tsx
const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-sm font-medium " +
  "transition-[background-color,border-color,color,transform] duration-[--dur-fast] " +
  "ease-[--ease-out] focus-visible:outline-none focus-visible:shadow-[--focus-ring] " +
  "disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.985] " +
  "motion-reduce:transition-none motion-reduce:active:scale-100",
  {
    variants: {
      variant: {
        primary:  "bg-accent text-accent-fg hover:bg-accent-hover hover:-translate-y-px",
        secondary:"border border-border-strong text-fg hover:bg-surface-raised hover:border-border-accent",
        ghost:    "text-fg-secondary hover:bg-surface hover:text-fg",
        danger:   "border border-err text-err hover:bg-err hover:text-n-0",
      },
      size: { sm: "h-8 px-4 text-xs", md: "h-10 px-5 text-sm", lg: "h-12 px-6 text-base" },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);
```

### Testing obligation
Every primitive ships with: a Vitest render test covering all variants × states, an axe assertion, and a Playwright VRT snapshot in both themes.

---

## 3. M2 — Feature Components

**Location:** `src/components/features/**`
**Owner concern:** rendering *this owner's* content correctly.

| Component | Input | Responsibility |
| --- | --- | --- |
| `<Hero>` | `Profile` | Identity, summary, CTAs, stat rail |
| `<ProjectCard>` | `Project`, variant | The scannable project unit |
| `<ProjectGrid>` | `Project[]`, filters | Layout + URL-driven filtering + `AnimatePresence` reflow |
| `<StatBlock>` | `Metric` | Animated, sourced numbers |
| `<CaseStudy>` | `Project` | Fixed 6-section case-study template + sticky TOC rail |
| `<SkillMatrix>` | `SkillCategory[]`, `Project[]` | Skill→project cross-highlight |
| `<Timeline>` | `(Experience \| Education \| Leadership \| Certification)[]` | Unified vertical spine |
| `<GitHubPanel>` | `GitHubStats` | Server-rendered SVG contribution grid + repo stats |
| `<ContactForm>` | — | The only client-side write surface |
| `<CommandPalette>` | `SearchIndex` | ⌘K navigation |
| `<ArchitectureDiagram>` | pre-rendered SVG | Case-study diagrams + text alternative |
| `<VitalsBadge>` | — | Live CWV readout in the footer |

### Contracts
- **Feature components accept fully-typed domain objects, never raw fetch results.** `<ProjectCard project={project} />`, never `<ProjectCard slug="..." />` with an internal lookup. This keeps them pure and trivially testable.
- Feature components never fetch. Data arrives as props from M4.
- Every feature component has a Storybook-equivalent fixture using **real content** from `content/` — no lorem ipsum in tests either, so VRT catches real-world text-length regressions (e.g. "AURA — Local AI Voice Support Companion" is the longest project title and must not wrap badly).

---

## 4. M3 — Motion Runtime

**Location:** `src/lib/motion.ts`, `src/components/motion/**`

### Responsibilities
- Own duration/easing/spring tokens as the **single source of truth**, mirrored from CSS.
- Provide `<RevealGroup>`, `<RevealItem>`, `<PageTransition>`, `useCountUp`, `useReveal`.
- Own the `prefers-reduced-motion` policy in one place — components never branch on it themselves.
- Lazily load Motion features: `LazyMotion` + `domAnimation` (18 KB) instead of the full `motion` bundle (~34 KB).

```tsx
// src/app/providers.tsx
import { LazyMotion, domAnimation, MotionConfig } from "motion/react";

<LazyMotion features={domAnimation} strict>
  <MotionConfig reducedMotion="user">
    {children}
  </MotionConfig>
</LazyMotion>
```

`strict` forbids the full-featured `motion.*` components, forcing the smaller `m.*` API — a compile-time guard against bundle bloat.

### Contracts
- No component may define an inline `transition={{ duration: 0.35 }}`. All timing comes from `DUR`/`EASE`/`SPRING_*`. Enforced by an ESLint rule (`no-restricted-syntax` on numeric literals in `transition` props).
- Any animation touching layout must use Motion `layout`/`layoutId` or View Transitions — never direct width/height animation.

---

## 5. M4 — Rendering Layer

**Location:** `src/app/**`

### Responsibilities
- Route definitions, layouts, `generateStaticParams`, segment config.
- Data assembly: read from M7, call M8, pass typed props into M2.
- Suspense boundaries and their dimension-matched fallbacks.
- Error boundaries (`error.tsx`, `not-found.tsx`, `global-error.tsx`).
- Route Handlers under `app/api/v1/**` — thin controllers only.

### Contract: route handlers contain no business logic

```ts
// src/app/api/v1/github/stats/route.ts  — the whole file
import { getGitHubStats } from "@/server/github/service";
import { ok, fail } from "@/lib/http/envelope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, source, stale } = await getGitHubStats();
    return ok(data, { source, stale, generatedAt: new Date().toISOString() }, {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    });
  } catch (err) {
    return fail("UPSTREAM_UNAVAILABLE", "GitHub stats are temporarily unavailable", 503, err);
  }
}
```

All caching, retries, fallbacks and validation live in `src/server/github/service.ts` (M8) — which is unit-testable without Next.js, HTTP, or a running server.

---

## 6. M5 — SEO Module

**Location:** `src/lib/seo/**`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/og/**`

### Responsibilities

| Concern | Implementation |
| --- | --- |
| Per-route metadata | `generateMetadata()` reading from M7 — title, description, canonical, OG, Twitter |
| Structured data | JSON-LD: `Person` (site-wide), `SoftwareSourceCode` (per project), `BreadcrumbList`, `WebSite` with `SearchAction` |
| OG images | `/og/[...slug]` Edge route using `ImageResponse` (Satori) — dark-themed, renders the project title, tagline, and top metric |
| Sitemap | Generated from Velite; `lastModified` from file mtime / frontmatter |
| robots.txt | Allows all; points at sitemap; disallows `/api/` |
| Canonicals | Absolute, from `NEXT_PUBLIC_SITE_URL`; no trailing-slash duplicates (`trailingSlash: false` + a redirect) |

### Site-wide `Person` JSON-LD (real content)

```jsonc
{
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Maharishi M",
  "jobTitle": "Software Development Engineer",
  "email": "mailto:maharishi6002@gmail.com",
  "url": "https://maharishi.is-a.dev",
  "sameAs": [
    "https://github.com/Rishiey-txt",
    "https://linkedin.com/in/maharishi2006"
  ],
  "alumniOf": {
    "@type": "CollegeOrUniversity",
    "name": "Sri Sairam Engineering College",
    "address": { "@type": "PostalAddress", "addressLocality": "Chennai", "addressCountry": "IN" }
  },
  "knowsAbout": [
    "Backend Development", "Computer Vision", "Robotics", "ROS 2",
    "FastAPI", "Python", "C++", "Data Structures and Algorithms", "System Design"
  ],
  "memberOf": { "@type": "Organization", "name": "Ad Astra Rover Team" }
}
```

### Per-project `SoftwareSourceCode` JSON-LD

```jsonc
{
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  "name": "Advanced Lane Follower",
  "description": "Real-time vision and control system for an Ackermann-steered vehicle, running a 20 Hz control loop at 97.9% lane-detection accuracy.",
  "programmingLanguage": ["Python"],
  "runtimePlatform": "Python 3.11",
  "author": { "@type": "Person", "name": "Maharishi M" },
  "keywords": "OpenCV, NumPy, PySerial, Pure Pursuit, Ackermann steering, computer vision"
}
```

### Contract
Metadata is **derived from content**, never hand-written per route. Adding a fifth project automatically produces its sitemap entry, OG image, canonical URL, and JSON-LD with zero additional code.

---

## 7. M6 — Analytics & Vitals

**Location:** `src/components/analytics/**`, `src/app/api/v1/vitals/route.ts`

### Responsibilities
- Load Vercel Web Analytics + Speed Insights (cookieless, no consent banner required).
- Report `LCP`, `CLS`, `INP`, `FCP`, `TTFB` via `web-vitals/attribution`.
- Feed `<VitalsBadge>` with the **current page load's** real metrics.
- Track a small set of deliberate custom events.

### Custom events (the complete list — analytics is not a data-hoarding exercise)

| Event | Properties | Why |
| --- | --- | --- |
| `project_view` | `slug`, `scroll_depth_bucket` | Which case study converts |
| `resume_download` | `source` (`nav`\|`hero`\|`palette`) | Strongest intent signal on the site |
| `contact_submit` | `outcome` | Funnel health |
| `palette_open` | `trigger` (`kbd`\|`click`\|`slash`) | Is the signature interaction actually used |
| `theme_change` | `to` | Validates the dark-default choice |
| `external_link` | `target` (`github`\|`linkedin`\|`repo`) | Off-site intent |

### Privacy contract
No cookies. No IP storage. No cross-site identifiers. No third-party scripts beyond Vercel's first-party-proxied script and Cloudflare Turnstile (loaded only on `/contact`). This is both an ethical position and a performance one — third-party scripts are the single largest cause of poor INP on portfolio sites.

---

## 8. M7 — Content Layer

**Location:** `content/**` (source), `src/content/**` (typed accessors), `.velite/` (generated)

### Responsibilities
- Own the schemas for every content type ([07](./07_data_models.md)).
- Validate at build; fail loudly with file+field precision.
- Compile MDX with the full rehype chain (slugs, autolinks, Shiki, Mermaid, token remapping).
- Expose typed, sorted, memoized accessors.
- Emit derived artifacts: `search-index.json`, sitemap input, reading times, related-project links.

### Accessor API

```ts
// src/content/index.ts  — the ONLY way the app reads content
import { projects as raw, profile, skills, experience,
         education, certifications, leadership } from "#velite";
import type { Project } from "@/lib/schemas/content";

export const getProfile      = () => profile;
export const getSkills       = () => skills;
export const getExperience   = () => [...experience].sort(byPeriodDesc);
export const getEducation    = () => education;
export const getCertifications = () => certifications;
export const getLeadership   = () => leadership;

export const getAllProjects  = (): Project[] => [...raw].sort((a, b) => a.order - b.order);
export const getFeatured     = (): Project[] => getAllProjects().filter((p) => p.featured);
export const getProject      = (slug: string) => getAllProjects().find((p) => p.slug === slug);
export const getProjectSlugs = () => getAllProjects().map((p) => p.slug);

/** Related = same domain first, then shared stack, capped at 2. */
export const getRelated = (slug: string, limit = 2): Project[] => { /* … */ };

/** All distinct technologies, for the /projects filter bar. */
export const getAllTechnologies = (): string[] =>
  [...new Set(getAllProjects().flatMap((p) => p.stack))].sort();
```

### Contract
- Zero React imports.
- Pure and synchronous — all I/O happened at build.
- Adding content is **only** a file change. If adding a project requires touching a component, the Content Layer has failed and must be fixed rather than worked around.

---

## 9. M8 — GitHub Stats Service

**Location:** `src/server/github/**` (all files import `server-only`)

```
src/server/github/
├── service.ts       # orchestration: T0 → T1 → origin → T1s → T2
├── client.ts        # GraphQL fetch, timeout, typed error taxonomy
├── query.ts         # the single GraphQL document
├── normalize.ts     # upstream shape → GitHubStats domain model
├── snapshot.ts      # build-time snapshot writer (used by the CI cron)
└── service.test.ts  # all five cache tiers + all failure paths
```

### Responsibilities
- Fetch, normalize, validate, and cache GitHub data.
- Guarantee a non-empty result under every failure mode.
- Keep `GITHUB_TOKEN` strictly server-side.
- Expose staleness honestly via `meta`.

### Contract
- **Never throws to the caller.** The public `getGitHubStats()` return type has no error variant — the snapshot path is unconditionally available because it's a bundled build artifact.
- Upstream responses are Zod-parsed before entering the domain. GitHub changing a field name produces a logged parse error and a stale serve, not a broken page.
- No client-side code path exists that could reach `api.github.com`.

---

## 10. M9 — Contact / Notification Service

**Location:** `src/server/contact/**`

```
src/server/contact/
├── service.ts       # orchestration: verify → limit → sanitize → send
├── turnstile.ts     # siteverify
├── sanitize.ts      # strip markup/control chars, clamp, header-injection guard
├── mailer.ts        # Resend adapter behind a Mailer interface
├── templates/
│   └── notify.tsx   # React Email → owner notification
└── service.test.ts
```

### Responsibilities
- Verify humanity (honeypot → dwell → Turnstile).
- Enforce rate limits (per-IP + global).
- Sanitize and clamp all input.
- Deliver via Resend with correct `from`/`reply-to` semantics.
- Emit structured logs without ever logging message bodies or raw IPs.

### The shared-sender constraint

`maharishi.is-a.dev` is a free subdomain from a registry we do not control the DNS apex of, so **no custom sending domain can be verified with Resend.** Without a verified domain, Resend permits sending only *to* the address the account was registered with.

That restriction happens to fit this endpoint exactly:

```ts
await mailer.send({
  from:    "Portfolio <onboarding@resend.dev>",  // Resend's shared sender
  to:      env.CONTACT_TO_EMAIL,                 // maharishi6002@gmail.com — the account owner
  replyTo: sanitized.email,                      // the visitor
  subject: sanitized.subject,
  html, text,
});
```

The contact form has exactly one recipient — the owner — which is the one address the free tier allows. `replyTo` is untouched, so hitting Reply in Gmail still goes to the recruiter.

**Two consequences, both accepted:**

| Consequence | Detail |
| --- | --- |
| **No auto-acknowledgement email** | An `ack.tsx` template sending a "thanks, I got it" to the *visitor* cannot work — the visitor is not the account owner. The `<ContactForm>` success block ([02 §7.13](./02_ui_ux_design_system.md)) already confirms receipt on-screen and names the address the reply will come from, so nothing is lost that the user actually needed. |
| **Shared-sender deliverability** | `onboarding@resend.dev` is a shared reputation pool, so a notification can land in Promotions or spam. Mitigation: the owner adds a Gmail filter on `from:onboarding@resend.dev` marked *never send to spam*. Only one person receives this mail, so a one-time filter fully solves it — a cost that would be unacceptable for a real transactional product and is trivial here. |

> Verify Resend's current free-tier sending rules before launch; this is the single external policy the contact flow depends on. If it changes, the `Mailer` interface below is the swap point.

### Provider abstraction

```ts
export interface Mailer {
  send(msg: {
    to: string; from: string; replyTo: string;
    subject: string; html: string; text: string;
  }): Promise<{ id: string }>;
}
```

Resend is one implementation. This interface exists precisely because the free-tier sending policy is the least stable dependency in the system. Documented fallbacks, in order of preference:

1. **Web3Forms / Formsubmit** — free, unlimited, no domain and no account required. Costs the React Email templates; the service layer, all four abuse layers, and the response envelope are unchanged.
2. **A real domain later** — if the owner ever buys one, verify it with Resend and change one env var. Nothing else moves.

### Contract
- No persistence. `ContactMessage` is a transport DTO; the owner's inbox is the store.
- `from` is a **constant** (`onboarding@resend.dev`); the visitor's address appears only in `reply_to`.
- `to` is a **constant** read from `CONTACT_TO_EMAIL` — never derived from request input. This is what keeps the endpoint from becoming an open relay, and it is also what satisfies the free-tier restriction.
- Bot submissions receive `202 Accepted` and are silently dropped — a `400` teaches the bot what to fix.

---

## 11. M10 — Platform Services

**Location:** `src/server/platform/**`

| Service | Contract |
| --- | --- |
| `cache.ts` | Thin Upstash wrapper. **Every method is failure-tolerant** — a Redis outage degrades performance, never correctness. `get()` returns `null` on error; `set()` is fire-and-forget. |
| `rate-limit.ts` | Sliding-window per-IP + fixed-window global. Hashes IPs with a salt before use as keys. Documented fail-open/fail-closed policy per limiter. |
| `logger.ts` | Structured JSON to stdout: `{ level, event, requestId, durationMs, ...ctx }`. **A redaction allowlist**: only whitelisted keys are ever serialized, so a future refactor cannot accidentally log a message body. |
| `envelope.ts` | `ok()` / `fail()` builders implementing the response standard ([09](./09_response_formats.md)). Every function response goes through these — no ad-hoc `NextResponse.json`. |
| `env.ts` | Zod-validated environment at module load. A missing `RESEND_API_KEY` fails the build, not the first user's submission. |

```ts
// src/server/platform/env.ts
import { z } from "zod";

const server = z
  .object({
    GITHUB_TOKEN:            z.string().min(20),
    GITHUB_LOGIN:            z.string().default("Rishiey-txt"),
    /** "resend" in production, "noop" in preview and CI — see 11 §5. */
    MAILER_DRIVER:           z.enum(["resend", "noop"]).default("noop"),
    RESEND_API_KEY:          z.string().startsWith("re_").optional(),
    CONTACT_TO_EMAIL:        z.string().email().optional(),
    CONTACT_FROM_EMAIL:      z.string().email().default("onboarding@resend.dev"),
    TURNSTILE_SECRET_KEY:    z.string().min(10),
    UPSTASH_REDIS_REST_URL:  z.string().url(),
    UPSTASH_REDIS_REST_TOKEN:z.string().min(10),
    RATE_LIMIT_SALT:         z.string().min(16),
  })
  // The Resend driver's requirements are enforced here rather than on each
  // field, so preview builds need no mail credentials at all.
  .refine(
    (e) => e.MAILER_DRIVER !== "resend" || (e.RESEND_API_KEY && e.CONTACT_TO_EMAIL),
    "MAILER_DRIVER=resend requires RESEND_API_KEY and CONTACT_TO_EMAIL",
  );

const client = z.object({
  NEXT_PUBLIC_SITE_URL:              z.string().url(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY:    z.string().min(10),
  NEXT_PUBLIC_ENABLE_HERO_CANVAS:    z.enum(["true","false"]).default("false"),
});

export const env = server.parse(process.env);           // server modules only
export const publicEnv = client.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  NEXT_PUBLIC_ENABLE_HERO_CANVAS: process.env.NEXT_PUBLIC_ENABLE_HERO_CANVAS,
});
```

---

## 12. Cross-Module Data Flow — rendering `/projects/advanced-lane-follower`

```mermaid
sequenceDiagram
    participant B as Build
    participant M7 as M7 Content
    participant M4 as M4 Rendering
    participant M2 as M2 Features
    participant M1 as M1 Design System
    participant M5 as M5 SEO

    B->>M7: velite build
    M7->>M7: Zod validate + MDX compile + Shiki + Mermaid
    M7-->>B: typed Project[] + toc + search index
    B->>M4: generateStaticParams() → 4 slugs
    M4->>M7: getProject("advanced-lane-follower")
    M7-->>M4: Project (metrics, stack, body, toc)
    M4->>M5: generateMetadata(project)
    M5-->>M4: title, description, OG /og/projects/advanced-lane-follower, JSON-LD
    M4->>M2: <CaseStudy project={project} />
    M2->>M1: Section · Prose · StatBlock · Callout · CodeBlock · Tag
    M1-->>M2: styled, accessible markup
    M2-->>M4: RSC tree
    M4-->>B: static HTML + RSC payload → CDN
```

**Total runtime cost at request time: zero.** The page is a file on a CDN.

---

## 13. Module Ownership & Change Frequency

| Module | Expected change frequency | Risk of change | Test coverage target |
| --- | --- | --- | --- |
| M1 Design System | Low after Phase 1 | High (touches everything) | 90 % + full VRT |
| M2 Features | Medium | Medium | 80 % + VRT |
| M3 Motion | Very low | High | 70 % + trace assertions |
| M4 Rendering | Low | Medium | E2E only |
| M5 SEO | Low | Low | Snapshot tests on metadata + JSON-LD validity |
| M6 Analytics | Very low | Low | Smoke |
| M7 Content | **Weekly** — this is the module the owner touches | Low (schema-guarded) | Schema tests |
| M8 GitHub | Very low | Medium | 95 % — every cache tier + every failure path |
| M9 Contact | Very low | High (security) | 95 % + abuse-path E2E |
| M10 Platform | Very low | High | 90 % |

The architecture is optimized so that **the highest-frequency change (adding a project) touches the lowest-risk module (M7) and requires no code review beyond content accuracy.**

---

**Next:** [05 — Tech Stack](./05_tech_stack.md)
