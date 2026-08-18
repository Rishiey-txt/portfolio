# 01 — High-Level Architecture (HLD)

**Project:** `maharishi.is-a.dev` — Personal engineering portfolio for Maharishi M
**Owner:** Maharishi M — Software Development Engineer (Backend • Computer Vision • Robotics)
**Document status:** Baseline v1.0 — approved for build
**Related:** [02 — UI/UX Design System](./02_ui_ux_design_system.md) · [05 — Tech Stack](./05_tech_stack.md)

---

## 1. Architectural Thesis

> The interface is the product. The architecture exists to make that interface fast, stable, and provably correct.

Most portfolio architectures start from "what backend do I need?" This one starts from a UX constraint set and derives the system from it:

| UX requirement | Architectural consequence |
| --- | --- |
| Hero must be legible and interactive in < 1.0 s on a mid-tier phone over 4G | Static pre-rendering at build time; no client-side data fetch on the critical path; fonts self-hosted and subset; zero blocking JS above the fold |
| Route changes must feel instant and animated, not like page loads | Client-side navigation with a persistent React tree + `<AnimatePresence>`; prefetch on viewport/intent |
| Theme must never flash (FOUC) on first paint | Blocking inline script in `<head>` before hydration; theme resolved from `localStorage` → `prefers-color-scheme` |
| Live GitHub contribution graph and repo stats | Server-side proxy with layered cache + build-time snapshot fallback — the browser never talks to `api.github.com`, and the graph never renders empty |
| Animated stat blocks driven by real measured data (97.9 %, 20 Hz, 7.9 ms) | Metrics are **typed content fields**, not JSX literals — a single `Metric` model rendered by a single `<StatBlock>` |
| Zero-jank motion | Animation restricted to `transform` / `opacity` / `filter`; all layout-affecting animation goes through FLIP or View Transitions |
| Recruiters must find it via search | Fully static HTML with real content in the initial payload; JSON-LD `Person` + `SoftwareSourceCode`; per-route OG images |
| Single owner, near-zero ops | No database, no container, no queue. Content is version-controlled files; the only stateful dependency is a serverless KV used for rate limiting |

**Corollary:** there is no application server. The system is a statically-generated site plus four narrow serverless functions. Everything that *can* be computed at build time *is* computed at build time.

---

## 2. System Shape

```mermaid
graph TB
    subgraph Author["Authoring — single owner"]
        MDX["content/**<br/>projects/*.mdx · profile.ts · skills.ts<br/>experience.ts · certifications.ts"]
        GIT["GitHub repo<br/>Rishiey-txt/portfolio"]
        MDX --> GIT
    end

    subgraph Build["Build & Validate — GitHub Actions + Vercel"]
        ZOD["Velite + Zod<br/>content schema validation"]
        NEXT["Next.js build<br/>SSG + PPR + RSC"]
        SNAP["GitHub snapshot job<br/>→ public/data/github-snapshot.json"]
        LHCI["Lighthouse CI · axe · Playwright · Vitest"]
        GIT --> ZOD --> NEXT
        SNAP --> NEXT
        NEXT --> LHCI
    end

    subgraph Edge["Vercel Edge Network — global CDN"]
        HTML["Prerendered HTML + RSC payloads"]
        ASSET["Immutable assets<br/>fonts · images · JS chunks"]
        OG["/og/* — dynamic OG images<br/>Satori/ImageResponse, cached"]
        LHCI --> HTML
        LHCI --> ASSET
    end

    subgraph Fn["Serverless / Edge Functions — Node & Edge runtimes"]
        GHAPI["GET /api/v1/github/stats<br/>Node runtime · proxy + cache"]
        CONTACT["POST /api/v1/contact<br/>Node runtime · validate → verify → rate-limit → send"]
        VITALS["POST /api/v1/vitals<br/>Edge runtime · RUM ingest"]
    end

    subgraph Ext["External services"]
        GH["GitHub GraphQL v4<br/>contributionsCollection + repos"]
        KV["Upstash Redis<br/>rate limit + stats cache"]
        TS["Cloudflare Turnstile<br/>bot verification"]
        RESEND["Resend<br/>transactional email"]
        VA["Vercel Analytics<br/>+ Speed Insights"]
    end

    USER(("Visitor<br/>recruiter · engineer")) -->|"HTTPS"| HTML
    USER --> ASSET
    USER --> OG
    HTML -.->|"RSC fetch, cached 1 h"| GHAPI
    USER -->|"form submit"| CONTACT
    USER -.->|"web-vitals beacon"| VITALS

    GHAPI --> KV
    GHAPI --> GH
    CONTACT --> TS
    CONTACT --> KV
    CONTACT --> RESEND
    VITALS --> VA

    style USER fill:#0b1220,stroke:#22d3ee,color:#e6edf3
    style Edge fill:#0d1117,stroke:#30363d,color:#e6edf3
    style Fn fill:#0d1117,stroke:#30363d,color:#e6edf3
```

---

## 3. Rendering Strategy

The site uses **four rendering modes**, assigned per route by what the route actually needs. Nothing renders on the client that could have rendered on the server; nothing renders on the server that could have rendered at build.

| Route | Mode | Revalidate | Rationale |
| --- | --- | --- | --- |
| `/` | SSG + **PPR** (static shell, streamed GitHub island) | 3600 s | Hero, project grid and skills are build-time constants. Only the GitHub activity panel is dynamic — it streams into a reserved, dimension-stable slot so it cannot cause CLS. |
| `/projects` | SSG | on deploy | Pure content. |
| `/projects/[slug]` | SSG via `generateStaticParams()` | on deploy | Four case studies today (`advanced-lane-follower`, `rover-perception-pipeline`, `call-center-compliance-api`, `aura-voice-companion`); scales to N with no architecture change. |
| `/about`, `/resume`, `/uses` | SSG | on deploy | Content. |
| `/contact` | SSG shell + client island | on deploy | Form is interactive-only; submission goes to a function. |
| `/og/[...slug]` | Edge, `ImageResponse` | `s-maxage=31536000, immutable` | Deterministic per slug; cached forever at the edge. |
| `/api/v1/*` | Serverless (Node / Edge) | n/a | See [08 — API Design](./08_api_design.md). |
| `/blog/**` *(future)* | SSG + ISR | 3600 s | Slot already reserved; see [14](./14_future_extensibility.md). |

### Why Partial Prerendering (PPR) for `/`

The home page mixes permanently-static content with one hour-fresh island (GitHub contributions). The alternatives:

- **Full SSR of `/`** — rejected. TTFB becomes a function of GitHub's latency and Vercel's cold start; a 400 ms GitHub call would sit directly on LCP.
- **Client-side fetch after hydration** — rejected. Costs a hydration-blocked network round trip, needs a skeleton, risks CLS, and pushes an unauthenticated request pattern into the browser.
- **PPR** — chosen. The static shell (including the LCP element) is served from CDN edge cache with a ~0 ms origin cost; the GitHub island streams in behind a `<Suspense>` boundary into a **fixed-height reserved container**, so the layout is final before the data arrives.

> **Non-negotiable:** every Suspense fallback in this codebase renders at the exact final dimensions of its resolved content. CLS budget is 0.02 — see [10 — NFRs](./10_non_functional_requirements.md).

---

## 4. Content Architecture

Content is **files in the repo**, not a database. This is the single highest-leverage architectural decision for a one-person site.

```
content/
├── profile.ts          # name, title, tagline, email, socials  → typed object
├── skills.ts           # 4 categories, ordered, typed
├── experience.ts       # Ad Astra Rover Team
├── education.ts        # Sri Sairam Engineering College, GPA 8.4
├── certifications.ts   # LeetCode 50 Days, CrewAI, Internshala
├── leadership.ts       # National-Level CP Contest team lead
└── projects/
    ├── advanced-lane-follower.mdx
    ├── rover-perception-pipeline.mdx
    ├── call-center-compliance-api.mdx
    └── aura-voice-companion.mdx
```

**Pipeline:** `content/**` → **Velite** (Zod schema validation + MDX compile) → typed `.velite/` output → imported by RSCs at build time.

Properties this buys:

1. **Type-safe content.** A case study missing `metrics[].unit` fails `pnpm build`, not production. Adding `97.9 %` as a string where a `number` is expected is a compile error.
2. **Content and code review together.** Adding a project is a PR with a preview deployment — the owner sees the rendered case study before merge.
3. **Zero runtime cost.** Content is inlined into the prerendered output; no fetch, no client, no bundle weight beyond the rendered HTML.
4. **CMS-ready.** Velite's Zod schemas *are* the content contract. Migrating to Sanity/Contentlayer later means writing one adapter that satisfies the same schema — see [14](./14_future_extensibility.md).

**Rejected alternative — headless CMS from day one (Sanity/Contentful).** For four projects updated a few times a year it adds an external dependency, an API key, a network hop, a free-tier ceiling, and a second place where content can break. Revisit at ~20 content items or when a non-technical editor is involved.

---

## 5. The GitHub Stats Subsystem

This is the only genuinely dynamic surface, and it is the one most likely to embarrass the site (rate limits, outages, empty graphs). It gets a defence-in-depth design.

```mermaid
sequenceDiagram
    autonumber
    participant RSC as Home RSC (Suspense island)
    participant API as /api/v1/github/stats
    participant MEM as In-process LRU (60 s)
    participant KV as Upstash Redis (1 h TTL + 7 d stale)
    participant GH as GitHub GraphQL v4
    participant SNAP as Build snapshot JSON

    RSC->>API: fetch(next.revalidate = 3600)
    API->>MEM: get("gh:stats:v1")
    alt warm lambda
        MEM-->>API: hit
    else
        API->>KV: GET gh:stats:v1
        alt fresh (< 1 h)
            KV-->>API: hit
        else
            API->>GH: GraphQL (contributions + pinned repos)
            alt 200 OK
                GH-->>API: payload
                API->>KV: SETEX 1h (fresh) + SETEX 7d (stale copy)
            else 403 rate-limited / 5xx / timeout 2.5 s
                API->>KV: GET gh:stats:v1:stale
                alt stale present
                    KV-->>API: stale payload (meta.stale = true)
                else
                    API->>SNAP: read build-time snapshot
                    SNAP-->>API: last-known-good (meta.source = "snapshot")
                end
            end
        end
    end
    API-->>RSC: 200 { data, meta: { source, generatedAt, stale } }
    Note over RSC: The graph is NEVER empty.<br/>Staleness is disclosed in the UI<br/>as a muted "synced 4h ago" label.
```

**Design principles encoded here:**

- **The token never reaches the browser.** `GITHUB_TOKEN` is a fine-grained PAT with `public_repo:read` only, held in Vercel env vars, used exclusively server-side.
- **Three cache tiers** (lambda memory → Redis → build snapshot) mean GitHub's 5 000 req/h authenticated limit is effectively untouchable: the origin makes at most ~24 calls/day.
- **Degradation is visible but graceful.** A `meta.stale` flag drives a small monospace `stale` chip rather than an error state. Recruiters see data; the engineering reviewer who opens DevTools sees an honest cache header.

Detailed sequence, headers and error taxonomy: [03 — LLD §3](./03_low_level_design.md).

---

## 6. Contact Pipeline

```mermaid
graph LR
    A["Client form<br/>RHF + Zod, same schema as server"] -->|"POST JSON"| B["/api/v1/contact<br/>Node runtime"]
    B --> C{"Honeypot empty?<br/>Dwell time > 2.5 s?"}
    C -->|no| D["202 Accepted (silent drop)<br/>bot sees success"]
    C -->|yes| E{"Turnstile token valid?"}
    E -->|no| F["400 TURNSTILE_FAILED"]
    E -->|yes| G{"Rate limit<br/>3/10 min per IP hash<br/>20/day global"}
    G -->|exceeded| H["429 + Retry-After"]
    G -->|ok| I["Zod parse + sanitize<br/>strip HTML, clamp lengths"]
    I --> J["Resend → maharishi6002@gmail.com<br/>reply-to = sender"]
    J -->|ok| K["200 { data: { id } }"]
    J -->|fail| L["502 EMAIL_DELIVERY_FAILED<br/>+ structured log"]

    style D fill:#1c2128,stroke:#8b949e,color:#e6edf3
    style K fill:#0b2a2e,stroke:#22d3ee,color:#e6edf3
```

Four independent layers of abuse resistance (honeypot, dwell timer, Turnstile, rate limit) because a public contact endpoint on a site linked from LinkedIn *will* be scraped. See [13 — Security](./13_security.md).

---

## 7. Deployment Topology

```mermaid
graph TB
    DEV["Local dev<br/>pnpm dev · Turbopack"] --> PR["Pull request"]
    PR --> CI["GitHub Actions<br/>typecheck · lint · vitest · playwright · axe · VRT"]
    PR --> PRV["Vercel Preview<br/>unique immutable URL"]
    PRV --> LH["Lighthouse CI<br/>vs preview URL<br/>gate: P95 A95 BP95 SEO100"]
    CI --> GATE{"All checks green?"}
    LH --> GATE
    GATE -->|no| BLOCK["Merge blocked"]
    GATE -->|yes| MERGE["Squash-merge to main"]
    MERGE --> PROD["Vercel Production<br/>atomic, instant-rollback"]
    PROD --> CDN["Global edge cache<br/>~20 PoPs"]
    CRON["GitHub Action — daily 03:00 UTC"] --> SNAPJOB["Refresh github-snapshot.json<br/>→ auto-PR if changed"]
    SNAPJOB --> PR

    style GATE fill:#0d1117,stroke:#22d3ee,color:#e6edf3
    style BLOCK fill:#2d1214,stroke:#f85149,color:#e6edf3
```

- **Hosting:** Vercel (Hobby tier is sufficient; Pro if custom analytics retention is wanted). Rationale and alternatives in [05 §7](./05_tech_stack.md).
- **Rollback:** Vercel deployments are immutable and atomic. Rollback = promote previous deployment; ~5 s, no rebuild.
- **Cost envelope: $0/mo, indefinitely.** `maharishi.is-a.dev` is a free permanent subdomain from the [is-a-dev registry](https://github.com/is-a-dev/register) (no renewal, no card). Vercel Hobby, Upstash, Resend, Turnstile and the GitHub API all sit inside free tiers at this traffic. There is no paid tier anywhere in the system and no year-one trial that later converts.

Full pipeline definition: [11 — Deployment & CI/CD](./11_deployment_cicd.md).

---

## 8. Module Boundaries (10 000-ft view)

```mermaid
graph TD
    subgraph L1["Presentation Layer"]
        DS["Design System / UI Kit<br/>tokens · primitives · motion"]
        FEAT["Feature Components<br/>Hero · ProjectCard · StatBlock<br/>CaseStudy · CommandPalette · GitHubPanel"]
    end
    subgraph L2["Application Layer"]
        ROUTES["Rendering Layer<br/>App Router · layouts · metadata"]
        SEO["SEO Module<br/>metadata · JSON-LD · sitemap · OG"]
        ANL["Analytics Module<br/>Vercel Analytics · web-vitals"]
    end
    subgraph L3["Domain / Content Layer"]
        CONTENT["Content Layer<br/>Velite + Zod · typed accessors"]
    end
    subgraph L4["Integration Layer"]
        GHM["GitHub Stats Service"]
        CONTACTM["Contact / Notification Service"]
    end

    FEAT --> DS
    ROUTES --> FEAT
    ROUTES --> CONTENT
    ROUTES --> SEO
    ROUTES --> ANL
    FEAT -.->|"typed props only"| CONTENT
    ROUTES --> GHM
    FEAT --> CONTACTM

    style DS fill:#0b2a2e,stroke:#22d3ee,color:#e6edf3
    style CONTENT fill:#161b22,stroke:#30363d,color:#e6edf3
```

**Dependency rule (enforced by ESLint `no-restricted-imports` + `eslint-plugin-boundaries`):**
`Design System` knows nothing about content or integrations. `Content Layer` knows nothing about React. `Integration Layer` is reachable only through server modules. Violations fail CI.

Detailed responsibilities and contracts: [04 — System Components & Modules](./04_system_components_modules.md).

---

## 9. Cross-Cutting Decisions & Trade-offs

| # | Decision | Chosen | Alternative considered | Why |
| --- | --- | --- | --- | --- |
| AD-1 | Framework | Next.js 15 App Router | Astro 5 with React islands | Astro wins on raw shipped-JS. Next wins on *shared layout persistence across route changes*, which is a hard requirement for the animated page transitions and the persistent command palette. A portfolio whose thesis is "motion with intent" cannot use an MPA that tears down the React tree on navigation. Astro's View Transitions get close but don't preserve component state. |
| AD-2 | Content store | MDX + TS files, Zod-validated | Headless CMS | See §4. Type safety and PR-based review beat a CMS at this content volume. |
| AD-3 | Styling | Tailwind CSS v4 (`@theme`, OKLCH) | CSS Modules + vanilla-extract | Tailwind v4's CSS-first `@theme` emits real CSS custom properties — meaning design tokens are *simultaneously* Tailwind utilities and runtime-swappable CSS variables. That single property is what makes flicker-free theming and JS-readable motion tokens trivial. vanilla-extract gives stronger typing but doubles the token authoring cost. |
| AD-4 | Animation | Motion (`motion/react`) + View Transitions API | GSAP | GSAP is more powerful for timeline choreography; Motion is declarative, React-native, tree-shakeable (~18 KB with `LazyMotion` + `domAnimation`), and has first-class `useReducedMotion` and layout animations. Given a design brief of *restraint*, the timeline power of GSAP is not needed and its license/bundle cost is not justified. GSAP stays on the table for the optional hero canvas only. |
| AD-5 | State | None global; URL + React state | Zustand/Jotai | There is no cross-page mutable state. Theme lives in `next-themes`; palette open/closed is local. Adding a store would be architecture theatre. |
| AD-6 | Persistence | None (KV for ephemeral counters only) | Postgres for contact messages | Messages are delivered as email — the owner's inbox *is* the datastore. A DB adds GDPR surface, cost, and ops for zero user benefit. `ContactMessage` is modelled ([07](./07_data_models.md)) as a transport DTO, not a stored row. |
| AD-7 | Runtime split | Node for contact/GitHub, Edge for OG/vitals | All Edge | Resend and Upstash SDKs are happiest on Node; OG generation and beacon ingest benefit from Edge's global low latency and instant cold start. Split by need, not by fashion. |

---

## 10. Risk Register

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| GitHub API outage / rate limit during a recruiter visit | Medium | High (empty hero panel = broken site) | 3-tier cache + build snapshot; UI never renders an empty state (§5) |
| Optional hero canvas tanks LCP on low-end mobile | Medium | High | Canvas is dynamically imported, gated on `matchMedia('(min-width: 768px)')`, `prefers-reduced-motion: no-preference`, and `navigator.hardwareConcurrency >= 4`; a static SVG is the default and the SSR output |
| Contact endpoint abused as a spam relay | High | Medium | 4-layer defence (§6); Resend `reply-to` never used as `from`; body length clamped |
| Design drift as projects are added | Medium | Medium | Every surface composes from the token set and component inventory in [02](./02_ui_ux_design_system.md); VRT catches unintended visual change |
| Font loading causes CLS/FOUT | Medium | High (CLS budget 0.02) | `next/font/local` with variable WOFF2, `display: swap`, `size-adjust` fallback metrics tuned to Inter/JetBrains Mono |
| Owner's time — spec is over-scoped | Medium | Medium | Build order is phased in [README §Build Phases](./README.md); Phase 1 ships a complete, excellent site without command palette, canvas, or vitals badge |

---

## 11. What "Done" Means for This Architecture

- [ ] `/` LCP ≤ 1.6 s on Moto G Power / Slow 4G (lab), ≤ 2.0 s p75 field
- [ ] CLS ≤ 0.02 on every route, including with the GitHub island cold
- [ ] Zero client-side JS on `/projects/[slug]` beyond the shared runtime + one motion chunk
- [ ] GitHub panel renders correct data with `GITHUB_TOKEN` deliberately revoked (snapshot path)
- [ ] Full site keyboard-operable, `⌘K` reachable from any route, no focus trap escapes
- [ ] Lighthouse ≥ 95 / ≥ 95 / ≥ 95 / 100 enforced in CI on the preview URL, not on localhost

---

**Next:** [02 — UI/UX Design System](./02_ui_ux_design_system.md) — the primary deliverable.
