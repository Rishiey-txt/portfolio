# 05 — Tech Stack

Every choice below is justified against at least one credible alternative, weighted for a **UI-first, single-owner, zero-ops** project where animation quality and performance are both non-negotiable.

**Decision weighting used throughout:**

| Criterion | Weight | Why |
| --- | --- | --- |
| UI/motion capability | 30 % | The interface is the deliverable |
| Runtime performance | 25 % | 95+ Lighthouse is a hard gate |
| DX / iteration speed | 20 % | One person, limited hours |
| Ops burden & cost | 15 % | Must be near-zero forever |
| Ecosystem longevity | 10 % | The site should survive 3+ years untouched |

---

## 1. Stack at a Glance

| Layer | Choice | Version | Cost |
| --- | --- | --- | --- |
| Framework | **Next.js (App Router)** | 15.x | — |
| UI runtime | **React** | 19.x | — |
| Language | **TypeScript** (`strict`) | 5.7+ | — |
| Styling | **Tailwind CSS v4** (CSS-first `@theme`) | 4.x | — |
| Variants | `cva` + `tailwind-merge` + `clsx` | — | ~3 KB |
| Animation | **Motion** (`motion/react`) + View Transitions API | 12.x | ~18 KB gz (LazyMotion) |
| Command palette | **cmdk** | 1.x | ~5 KB gz |
| Content | **MDX + TS modules**, compiled by **Velite** (Zod) | 0.2.x | 0 runtime |
| Syntax highlighting | **Shiki** via `rehype-pretty-code` (build time) | 1.x | 0 runtime |
| Diagrams | **Mermaid** → static SVG at build (`rehype-mermaid`) | 11.x | 0 runtime |
| Validation | **Zod** | 3.x | ~13 KB (server + form only) |
| Forms | **react-hook-form** + `@hookform/resolvers` | 7.x | ~9 KB gz |
| Icons | **Lucide React** (tree-shaken) | latest | ~0.4 KB/icon |
| Email | **Resend** + **React Email** | — | Free ≤ 3 k/mo |
| Cache / rate limit | **Upstash Redis** + `@upstash/ratelimit` | — | Free ≤ 10 k cmd/day |
| Bot protection | **Cloudflare Turnstile** | — | Free |
| Domain | **`maharishi.is-a.dev`** (is-a-dev registry) | — | $0, permanent |
| Hosting | **Vercel** | — | $0 (Hobby) |
| Analytics | **Vercel Web Analytics + Speed Insights** | — | $0 (Hobby) |
| Unit / integration | **Vitest** + Testing Library | 2.x | dev |
| E2E / VRT / a11y | **Playwright** + `@axe-core/playwright` | 1.5x | dev |
| Perf gating | **Lighthouse CI** | 0.14+ | dev |
| Lint / format | **ESLint 9** (flat) + **Biome** or Prettier + **Stylelint** | — | dev |
| Package manager | **pnpm** | 9.x | dev |
| CI | **GitHub Actions** | — | free |

**Estimated shipped JS on `/`: ~64 KB gzipped** (React runtime + Next router + LazyMotion + nav/theme/stat islands). Case-study pages: ~48 KB.

---

## 2. Framework — Next.js 15 App Router

### Why

1. **Persistent layout across navigation.** This is the deciding factor. The design brief requires animated route transitions, a persistent command palette, a persistent nav with scroll state, and shared-element morphs from a project card to its case study. All four require the React tree to survive navigation. An MPA cannot do this.
2. **RSC keeps the JS budget honest.** `<ProjectCard>`, `<SkillMatrix>`, `<Timeline>` and `<GitHubPanel>` render entirely on the server and ship zero JS. The client bundle contains only what genuinely needs interactivity.
3. **PPR** gives a static LCP path with a streamed dynamic island — exactly the shape of the home page (see [01 §3](./01_high_level_architecture.md)).
4. **Built-in primitives we'd otherwise hand-roll:** `next/font` with metric-matched fallbacks (which is our entire CLS-from-fonts defence), `next/image` with AVIF/WebP + blur placeholders, `ImageResponse` for OG images, Route Handlers, `generateMetadata`.
5. **Vercel alignment.** First-party hosting means PPR, ISR, image optimization and Speed Insights work without configuration.

### Alternatives weighed

| Alternative | Where it wins | Why not chosen |
| --- | --- | --- |
| **Astro 5 + React islands** | Genuinely lower shipped JS; superb content-site DX; MDX built in; excellent Lighthouse out of the box | Astro's client-side routing (View Transitions) swaps documents — component state does not survive. The persistent palette, the nav scroll state, and shared-element morphs all degrade or require re-implementation. Astro would win a *content-only* portfolio; it loses one whose thesis is motion continuity. Worth revisiting if the site ever drops the SPA-like transitions. |
| **SvelteKit** | Smallest runtime; the best animation primitives of any framework (`crossfade`, `flip`, `animate:` are built in); superb DX | Smaller ecosystem for the exact pieces we need (cmdk equivalent, Velite, React Email). More importantly, the owner's résumé lists **React/Next.js** — the site should demonstrate the stack he's interviewing for. That is a real, non-technical, correct consideration. |
| **Remix / React Router 7** | Excellent nested routing and form primitives (`<Form>` would make the contact flow elegant) | Optimized for data-heavy dynamic apps. There is no data. Static export story is weaker; no PPR; no `ImageResponse` equivalent. |
| **Vite + React SPA** | Simplest mental model; fastest dev server | No SSG → catastrophic for SEO and LCP. Recruiters finding the site via search is a stated requirement. Non-starter. |
| **Plain HTML/CSS/JS** | Absolute minimum payload; maximum "look what I can do without a framework" | Loses type-safe content, MDX case studies, component reuse, and every build-time guarantee. The maintenance cost of adding project #8 by hand is exactly the failure mode this spec is designed to prevent. |

---

## 3. Styling — Tailwind CSS v4

### Why

1. **`@theme` emits real CSS custom properties.** This is the property that makes the whole design system work: a single token declaration is simultaneously a Tailwind utility (`bg-surface`), a CSS variable (`var(--color-surface)`) available to hand-written CSS and SVG fills, and a runtime-swappable value for theming. In Tailwind v3 this required maintaining a parallel CSS-variable file and a JS config that mirrored it — a guaranteed drift source.
2. **Theming without a rebuild.** Because the tokens are CSS variables, switching `data-theme` re-colors code blocks, Mermaid diagrams, and the contribution graph with no JS and no re-render.
3. **No runtime cost.** Zero-runtime by construction, unlike CSS-in-JS.
4. **v4's Oxide engine** builds in single-digit milliseconds incrementally, which matters when iterating on design.
5. **Colocation is a genuine design advantage here.** With ~25 components, seeing the full visual state (default/hover/focus/active/disabled/motion-reduce) in one line makes state coverage auditable at a glance.

### Alternatives weighed

| Alternative | Where it wins | Why not chosen |
| --- | --- | --- |
| **CSS Modules + PostCSS** | Clean separation; no class-name noise; full CSS power | Doubles the token authoring surface (a `.css` token file *and* usage discipline). No design-token type safety. Variant management becomes bespoke. |
| **vanilla-extract** | Type-safe tokens and variants; zero runtime; genuinely excellent | Two build steps, slower iteration, and a much smaller ecosystem. The type safety it adds is largely recovered by `cva` + Stylelint token allowlists at a fraction of the cost. |
| **Panda CSS** | Tailwind-like DX with vanilla-extract-style typing; excellent token system | Younger, smaller ecosystem; the marginal gain over Tailwind v4's `@theme` no longer justifies the risk since v4 shipped. |
| **shadcn/ui as the base** | Enormous head start; accessible primitives for free | **Actively rejected.** shadcn has a recognizable visual signature (its radii, its `border-input`, its default indigo). A portfolio whose thesis is *"I designed this system"* cannot ship the most recognizable component library on the internet. **Radix primitives may be used directly** where the a11y logic is genuinely hard (dialog focus management, tooltip positioning) — but styled entirely from our tokens. Borrowing behaviour is engineering; borrowing appearance is the thing we're avoiding. |
| **Styled-components / Emotion** | Familiar; dynamic theming | Runtime cost, RSC incompatibility, and a documented INP penalty. Disqualified by the performance budget. |

---

## 4. Animation — Motion + View Transitions

### Why Motion (`motion/react`, formerly Framer Motion)

1. **Declarative, React-native, and RSC-compatible** via thin client wrappers, so animation doesn't force whole subtrees to become client components.
2. **`LazyMotion` + `domAnimation`** ships ~18 KB gz instead of ~34 KB, and `strict` mode makes the small bundle enforceable rather than aspirational.
3. **Layout animations (`layout`, `layoutId`)** implement FLIP correctly — which is the only sane way to do the card→case-study shared-element morph and the `/projects` filter reflow without animating layout properties.
4. **First-class `useReducedMotion` and `<MotionConfig reducedMotion="user">`** — accessibility is one config line, not a per-component branch.
5. **Springs when we want them, durations when we need them.** The design system uses durations as the default (budgets are enforceable) and springs in three specific places. Motion supports both idiomatically; most libraries force one.

### Why View Transitions API alongside it

The theme-change circular reveal is a **full-page cross-fade of every pixel**. Doing that in JS would mean animating opacity on a snapshot overlay — expensive and janky. The browser's own view-transition machinery does it on the compositor for free. It's used for exactly this one thing, with a clean instant-swap fallback.

### Alternatives weighed

| Alternative | Where it wins | Why not chosen |
| --- | --- | --- |
| **GSAP** | Unmatched timeline choreography; ScrollTrigger is the best scroll tool in existence; excellent performance | Two problems. (a) The design brief is *restraint* — there is no complex timeline to choreograph, so GSAP's core strength is unused weight (~23 KB core + 8 KB ScrollTrigger, imperative, outside React's model). (b) It fights React's declarative rendering; every animation needs refs and cleanup. **GSAP remains the right tool if the optional hero canvas grows** into a complex scroll-driven sequence. Documented as a deliberate re-evaluation trigger. |
| **CSS animations + Web Animations API only** | Zero bytes; best possible performance | Genuinely used for ~70 % of the motion in this system (see [03 §7](./03_low_level_design.md) — reveals are pure CSS). But shared-element morphs and `AnimatePresence` exit animations are impractical without a library: you cannot animate an unmounting React component out with CSS alone. Motion earns its 18 KB on exactly those two features. |
| **React Spring** | Excellent physics; smaller than Motion | Weaker layout-animation story, no `AnimatePresence` equivalent as ergonomic, and a smaller community. Motion's `layoutId` is the differentiator. |
| **Auto-Animate** | 3 KB, zero config | Too limited — no exit variants, no scroll orchestration, no reduced-motion policy. |

---

## 5. Content — MDX + Velite

### Why Velite

- **Zod schemas as the content contract.** A malformed metric fails the build with the file path and field name. This is what lets the design system enforce "every number has provenance" mechanically rather than by discipline.
- **Framework-agnostic and actively maintained.** Contentlayer — the obvious predecessor — is effectively unmaintained; adopting it would be a knowing liability.
- **Emits `.d.ts`**, so `project.metrics[0].precision` is autocompleted and typo-proof.
- **Build-time MDX compilation** with a full rehype chain: Shiki dual-theme highlighting, Mermaid → SVG, heading slugs, autolinks, reading time, TOC extraction. All of it becomes static output; none of it ships JS.

### Why MDX for case-study bodies but TS for structured content

| Content | Format | Reason |
| --- | --- | --- |
| Case-study prose | **MDX** | Long-form narrative with embedded `<StatBlock>`, `<Callout>`, `<CodeBlock>`, Mermaid diagrams. Writing this as JSON would be miserable. |
| Profile, skills, experience, education, certifications | **TypeScript modules** | Highly structured, no prose. TS gives autocompletion, refactoring, and compile-time checks with zero parsing. A `skills.ts` file where a typo in a category name is a type error is strictly better than YAML. |

### Alternatives weighed

| Alternative | Why not |
| --- | --- |
| **Contentlayer** | Unmaintained; Next 15 compatibility is community-patched. Avoid. |
| **Content Collections** | A good, close competitor with the same Zod-based model. Velite chosen for its wider plugin surface and framework independence; either is defensible and migration between them is ~a day. |
| **Sanity / Contentful** | See [01 §4](./01_high_level_architecture.md). Wrong scale, adds a network dependency and an API key for four documents. |
| **Raw `.md` + gray-matter** | No type safety, no build-time validation, and every consumer re-implements parsing. Loses the single most valuable property of this design. |
| **Everything in TS (no MDX)** | Case studies become unreadable JSX blobs; the content/presentation boundary collapses. |

---

## 6. Supporting Libraries

| Library | Purpose | Justification | Alternative rejected |
| --- | --- | --- | --- |
| **Zod** | Runtime validation: content, env, API bodies, GitHub responses | One schema language across build, server, and client. `ContactSchema` is shared verbatim by the form and the route handler — client and server error copy cannot drift. | Yup (weaker inference), Valibot (smaller, but Velite and RHF resolvers are Zod-native) |
| **react-hook-form** | Contact form | Uncontrolled by default → the form does not re-render on every keystroke, which directly protects INP. First-class `aria-invalid`/`aria-describedby` wiring. | Formik (heavier, controlled, worse INP), raw `useState` (accessible error wiring becomes hand-rolled and error-prone) |
| **cmdk** | ⌘K palette | 5 KB, correct `listbox`/`option`/`aria-activedescendant` semantics out of the box — the part most implementations get wrong. Fully re-skinnable. | kbar (larger, opinionated styling), hand-rolled (a11y is genuinely hard here; not the place to spend the budget) |
| **Radix primitives** (dialog, tooltip, popover only) | Focus trapping, `inert`, positioning | Behaviour only, styled 100 % from our tokens. Focus management and collision-aware positioning are where hand-rolled UI fails. | Headless UI (smaller surface), hand-rolled (focus restore + `inert` + scroll lock has many edge cases) |
| **Shiki** | Syntax highlighting | Runs at build; TextMate grammars = VS Code-accurate; dual-theme output as CSS variables means theme switching costs nothing. | Prism (less accurate, ships runtime JS), highlight.js (runtime cost) |
| **Lucide React** | Icons | Consistent 24×24 grid, 1.5 px stroke — matches the hairline aesthetic exactly. Tree-shaken per icon. | Heroicons (2 px stroke reads heavier), Font Awesome (icon fonts cause FOIT and a11y issues) |
| **Resend + React Email** | Transactional email | Templates authored as React components, previewable locally; 3 000/mo free; a two-line SDK. Used via the **shared sender** `onboarding@resend.dev` because a free `is-a.dev` subdomain cannot be DNS-verified — which is workable only because this endpoint has exactly one recipient ([04 §10](./04_system_components_modules.md)). | Web3Forms/Formsubmit (free, no domain needed, but loses React Email templates — kept as the documented fallback), SendGrid (heavy console, worse DX), Nodemailer + Gmail SMTP (app passwords, poor deliverability, credential risk), AWS SES (needs a verified domain — impossible here) |
| **Upstash Redis** | Rate-limit counters + stats cache | HTTP-based → works from serverless with no connection pooling. `@upstash/ratelimit` implements sliding-window correctly. Free tier is ~100× our need. | Vercel KV (same product, thinner control), in-memory (useless across lambda instances), Postgres (an entire database for two counters) |
| **Cloudflare Turnstile** | Bot verification | Free, unlimited, privacy-preserving, no cookies, usually invisible. reCAPTCHA v3 requires a privacy disclosure and a Google script on a site that otherwise ships zero third-party JS. | hCaptcha (more intrusive UX), reCAPTCHA (privacy + payload), honeypot alone (insufficient against modern scrapers) |

---

## 7. Hosting — Vercel

| Criterion | Vercel | Cloudflare Pages | Netlify |
| --- | --- | --- | --- |
| Next.js App Router / PPR | Native, first-party | `@opennextjs/cloudflare` adapter; PPR unsupported | Adapter; lags releases |
| Edge network | ~20 regions | ~300 PoPs (best raw reach) | ~10 regions |
| Image optimization | Built in | Cloudflare Images (extra config/cost) | Built in |
| Preview deploys | Best-in-class, per-PR | Good | Good |
| Analytics / Speed Insights | First-party, cookieless | Web Analytics (free, good) | Basic |
| Free tier | 100 GB bandwidth, generous | Genuinely more generous | Adequate |
| Cost at this scale | **$0** | $0 | $0 |

**Chosen: Vercel.** PPR and `ImageResponse` are used by this design and are first-party only on Vercel. Cloudflare's larger PoP count is real but irrelevant at this traffic — the page is a cached static document either way, and the difference is single-digit milliseconds.

**Escape hatch:** nothing in the codebase is Vercel-specific except PPR and `ImageResponse`. Both are isolated behind feature flags/route boundaries, so migrating to Cloudflare Pages would be a ~1-day change: disable PPR (home becomes fully static + client-fetched island), swap `ImageResponse` for pre-generated OG images at build. Documented so the choice is never a lock-in.

---

## 8. Tooling

| Tool | Choice | Rationale |
| --- | --- | --- |
| Package manager | **pnpm** | Fast, strict (no phantom dependencies), efficient CI cache |
| TS config | `strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` | If the site's premise is engineering rigor, the compiler settings should reflect it |
| Lint | **ESLint 9 flat config** + `eslint-plugin-jsx-a11y` + `eslint-plugin-boundaries` + `@next/eslint-plugin-next` | `jsx-a11y` catches a meaningful share of a11y regressions at authoring time; `boundaries` enforces the module law from [04](./04_system_components_modules.md) |
| CSS lint | **Stylelint** with a token allowlist | Blocks hard-coded colors, off-scale spacing, and animation of layout properties — the three most common ways a design system silently rots |
| Format | **Prettier** + `prettier-plugin-tailwindcss` | Canonical class ordering makes diffs reviewable and prevents duplicate-utility drift |
| Git hooks | **husky** + **lint-staged** | Typecheck + lint + format on staged files; keeps CI fast |
| Commits | **Conventional Commits** + commitlint | Enables an auto-generated changelog and a meaningful `git log` for a public repo — the repo itself is part of the portfolio |

---

## 9. Deliberate Non-Choices

| Not used | Why |
| --- | --- |
| Global state manager (Redux/Zustand/Jotai) | There is no cross-page mutable state. Theme is `next-themes`; palette state is local; filters are in the URL. |
| Database (Postgres/Mongo) | Content is files; messages are emails. A DB would add cost, ops, backup obligations, and GDPR surface for zero benefit — despite MongoDB Atlas being on the owner's résumé. **Résumé-driven architecture is an anti-pattern; the case studies are where those skills are demonstrated.** |
| ORM (Prisma/Drizzle) | No database. |
| tRPC / GraphQL client | Two endpoints. REST + Zod is smaller and clearer. |
| Docker | Vercel builds from source. A Dockerfile would be ceremony. |
| Storybook | For ~25 components maintained by one person, Playwright component tests + VRT deliver the same regression safety at a fraction of the maintenance. **Reconsider if a second contributor joins.** |
| Sentry | Vercel's runtime logs plus structured logging cover a site with two functions. Adding an error-tracking SDK costs client JS on every page load. Revisit if error volume ever justifies it. |
| i18n | Single audience, single language. `<html lang="en">` and semantic markup keep the door open. |
| WebGL / Three.js | See [02 §12](./02_ui_ux_design_system.md). A WebGL context for a 2D path curve is indefensible weight and battery cost. |

---

## 10. Bundle Budget

Enforced in CI by `next build` output analysis + `size-limit`. Exceeding a budget fails the build.

| Route | First-load JS (gz) | Budget | Notes |
| --- | --- | --- | --- |
| `/` | ~64 KB | **≤ 80 KB** | React + router + LazyMotion + nav/theme/stat islands |
| `/projects` | ~70 KB | ≤ 85 KB | + filter reflow (`AnimatePresence`) |
| `/projects/[slug]` | ~48 KB | ≤ 70 KB | Shiki/Mermaid pre-rendered; TOC observer only |
| `/contact` | ~86 KB | ≤ 100 KB | + RHF + Zod + Turnstile |
| Palette chunk (lazy) | ~11 KB | ≤ 18 KB | Never on initial load |
| Hero canvas (lazy, optional) | ~9 KB | ≤ 14 KB | Gated; off by default |
| CSS (all routes) | ~14 KB | ≤ 22 KB | Tailwind v4, purged |
| Fonts | ~78 KB | ≤ 90 KB | 2 variable WOFF2, subset, preloaded |

---

**Next:** [06 — Project Structure](./06_project_structure.md)
