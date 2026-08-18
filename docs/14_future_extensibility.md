# 14 — Future Extensibility & Maintainability

How the architecture and design system absorb growth — more projects, a blog, more case studies, a CMS — **without a redesign and without a rewrite**.

> The test applied throughout: *when this change arrives, how many files does a competent person have to touch, and does any existing visual decision need revisiting?*

**Related:** [04 — Modules](./04_system_components_modules.md) · [06 — Project Structure](./06_project_structure.md) · [07 — Data Models](./07_data_models.md)

---

## 1. Growth Scenarios

| Scenario | Likelihood | Effort | Redesign needed? |
| --- | --- | --- | --- |
| Add projects 5–10 | **Certain** | ~30 min each, content only | No |
| Update the résumé (new certification, GPA, role) | **Certain** | ~5 min, one TS file | No |
| Add a blog | High | ~1 day | No |
| Add a `/uses` or `/reading` page | Medium | ~2 h | No |
| Add project images/video | Medium | ~1 h + assets | No |
| Migrate to a CMS | Low | ~2 days | No |
| Add an interactive demo to a case study | Medium | ~1 day each | No |
| Add a second language | Very low | ~3 days | No (layout is already flexible) |
| Rebrand (new accent, new type) | Low | **~2 h** | Token change only |

---

## 2. Adding Projects — the primary growth path

### The workflow

```bash
# 1. One file
touch content/projects/inventory-forecasting-service.mdx
# 2. Fill the frontmatter + six fixed headings
# 3. If new tech appears, add it to content/skills.ts with usedIn: ["inventory-forecasting-service"]
pnpm dev        # Velite validates; errors report file + field
```

**Everything else is automatic:** the card appears on `/` and `/projects`, the case-study route is statically generated, the sitemap gains an entry, the OG image is generated, JSON-LD is emitted, the ⌘K index includes it, related-project links recompute, and the skill matrix picks up the new mappings.

**Zero code changes. This is the load-bearing property of the whole architecture.**

### Scaling the UI as N grows

The design already anticipates the counts:

| Projects | `/` behaviour | `/projects` behaviour |
| --- | --- | --- |
| 4 (today) | 1 featured + 3 default cards | Simple grid, filter bar present but rarely used |
| 5–8 | 1 featured + 3 default; `View all →` link becomes prominent | Filter bar earns its place; grid paginates visually by domain |
| 9–15 | Featured only (max 4 cards on home) | Filters become primary; add a domain grouping header |
| 16+ | Featured only | Add search to the index page — reuse the existing ⌘K index, no new infrastructure |

Each step is a **prop change or a small composition change**, never a new component and never a visual rethink. The `<ProjectCard>` `compact` variant already exists for denser layouts.

### Guardrails already in place

- `Project.title` max 64 chars → cards can't break.
- `metrics` max 6, ≤ 1 primary → stat rows can't overflow or fight for attention.
- `stack` max 10 → tag rows can't wrap unpredictably.
- Fixed six-section case-study structure → the TOC rail, progress bar, and OG generation can assume a shape.
- `order` field → explicit control of presentation sequence without renaming files.

---

## 3. Adding a Blog

The slot is reserved throughout the spec (`features.blog` flag in `SiteConfig`, `/blog/**` in the route table). Adding it is additive, not structural.

### What's needed

```
content/posts/                          # NEW
├── measuring-a-20hz-control-loop.mdx
└── why-pure-pursuit-over-stanley.mdx

src/app/blog/
├── page.tsx                            # NEW — index, reuses <PostCard> ≈ <ProjectCard compact>
├── [slug]/page.tsx                     # NEW — reuses <Prose>, <CodeBlock>, <Callout>, TOC rail
└── rss.xml/route.ts                    # NEW — static

velite.config.ts                        # + posts collection
content/site.ts                         # features.blog = true → nav item appears
```

```ts
const posts = defineCollection({
  name: "Post",
  pattern: "posts/**/*.mdx",
  schema: s.object({
    slug: s.slug("posts"),
    title: s.string().max(72),
    description: s.string().max(180),
    publishedAt: s.isodate(),
    updatedAt: s.isodate().optional(),
    draft: s.boolean().default(false),
    tags: s.array(s.string()).max(5),
    /** Links a post to the case study it elaborates on. */
    relatedProject: s.string().optional(),
    body: s.mdx(),
    toc: s.toc(),
    readingTime: s.number(),
  }),
});
```

### What is reused unchanged

`<Prose>`, `<CodeBlock>`, `<Callout>`, `<Section>`, `<TocRail>`, `<ReadingProgress>`, `<Tag>`, the entire token set, the motion system, the SEO module, the OG route, the ⌘K index, the MDX component map.

**New code: one card variant, two route files, one RSS route, one collection.** No design decision is revisited, because the case-study template already solved long-form technical reading.

### The `relatedProject` link

A post about "Why pure pursuit over Stanley control" links bidirectionally to the Advanced Lane Follower case study. This is where a blog earns its place on an engineering portfolio: it deepens the case studies rather than competing with them.

---

## 4. CMS Migration

The Content Layer ([04 §8](./04_system_components_modules.md)) was designed as an **adapter boundary** precisely so this is possible without touching a component.

```mermaid
graph LR
    subgraph Now["Today"]
        A["content/**.mdx + .ts"] --> B["Velite + Zod"]
    end
    subgraph Later["With a CMS"]
        C["Sanity / Payload"] --> D["Fetch adapter"]
        D --> E["Same Zod schemas"]
    end
    B --> F["src/content/index.ts<br/>getProject · getFeatured · getRelated"]
    E --> F
    F --> G["Feature Components<br/>UNCHANGED"]
    F --> H["SEO Module<br/>UNCHANGED"]
    F --> I["Search index<br/>UNCHANGED"]

    style F fill:#0b2a2e,stroke:#22d3ee,color:#e6edf3
    style G fill:#161b22,stroke:#30363d,color:#e6edf3
```

### Migration steps

1. Model the CMS schema **from the existing Zod schemas** ([07](./07_data_models.md)) — they are already the content contract.
2. Write `src/content/adapters/cms.ts` implementing the same accessor signatures, fetching at build time.
3. Parse every CMS response through the **existing Zod schemas** — validation moves from build-time file parsing to build-time API parsing; nothing downstream changes.
4. Switch `src/content/index.ts` to the new adapter behind an env flag; run both in parallel for one deploy to diff the output.
5. Add `POST /api/v1/admin/revalidate` as the CMS webhook target, using the bearer-token contract already specified in [08 §6](./08_api_design.md).
6. Change routes from `force-static` to ISR with `revalidate`.

**Components, tokens, tests and SEO are untouched.** Estimated: ~2 days.

### When it would be worth it

- Content exceeds ~25 items and editing frontmatter becomes tedious.
- A non-technical collaborator needs to edit.
- Rich media management (image transforms, video) becomes a burden.

**Until then, files are strictly better**: faster, free, type-safe, versioned, reviewable in PRs, and impossible to break at runtime.

---

## 5. Design System Evolution

### Rebranding is a token change

Because every component references **only Layer-3 semantic tokens** ([02 §2.3](./02_ui_ux_design_system.md)), a full visual refresh is edits to two CSS files:

```css
/* Change the entire site's accent from cyan-teal to violet: */
--color-a-500: oklch(0.740 0.150 195);   /* before */
--color-a-500: oklch(0.700 0.170 290);   /* after  */
```

Then re-run `pnpm check:contrast` (which will tell you immediately if the new hue fails AA at any pairing) and `pnpm test:visual:update` to review every changed surface. **Estimated time for a complete accent change with verified contrast: ~2 hours.**

The same holds for typography: swapping the primary face means changing `src/lib/fonts.ts` and one token. Because the type scale is fluid `clamp()` values rather than per-breakpoint sizes, no responsive rules need revisiting.

### Adding components without drift

New components are constrained by construction:
1. Only semantic tokens may be referenced (Stylelint allowlist).
2. Only `DUR`/`EASE`/`SPRING_*` may be used for timing (ESLint rule).
3. Full state coverage (`default/hover/focus-visible/active/disabled`) is required by the component checklist in the PR template.
4. A VRT snapshot in both themes is required before merge.
5. axe must pass on the component in isolation.

A component that violates any of these cannot merge. **This is what prevents the slow rot that turns a good design system into an inconsistent one after eighteen months.**

### Extracting the design system

`src/components/ui/**` imports nothing from `content/`, `server/`, or `features/` — enforced by `eslint-plugin-boundaries` ([06 §5](./06_project_structure.md)). Extracting it into `@maharishi/chassis` as a publishable package is a `package.json` and a build config, not a refactor. Worth doing if a second project ever needs the same visual language.

---

## 6. Feature Extension Points

| Extension | How it plugs in | Effort |
| --- | --- | --- |
| **Interactive case-study demo** (e.g. a live pure-pursuit visualiser) | `next/dynamic` component registered in the MDX component map; used as `<Demo name="pure-pursuit" />` inside the case study. Gated behind the same capability checks as the hero canvas. | ~1 day each |
| **Project images / video** | `cover` field already in the schema with `blurDataURL` and mandatory `alt`. `<ProjectCard variant="featured">` already reserves the slot. | ~1 h |
| **Testimonials / references** | New content collection + a `<Quote>` primitive. Renders in the existing `<Section>` rhythm. | ~3 h |
| **Talks / publications** | Reuses `<Timeline>` — the component already accepts four different entity shapes. | ~2 h |
| **`/uses` page** | New TS content file + a route composing `<SkillMatrix>` and `<Prose>`. | ~2 h |
| **Newsletter** | `POST /api/v1/subscribe` following the exact contact-endpoint pattern (Zod → Turnstile → rate limit → provider). The abuse-prevention design is already written. | ~4 h |
| **Dark/light + a third theme** (e.g. high-contrast) | Add `:root[data-theme="contrast"]` with the same semantic token names. No component changes. | ~3 h |
| **Analytics dashboard for the owner** | A protected route using the bearer-token contract from [08 §6](./08_api_design.md). | ~1 day |
| **i18n** | `next-intl` + route groups. The type scale, spacing, and 68ch measure already tolerate longer strings; German and Tamil would need a measure re-check only. | ~3 days |

---

## 7. Deliberate Extension Constraints

Some things are made *harder* on purpose, because unconstrained extension is how portfolios become cluttered.

| Constraint | Enforcement | Why |
| --- | --- | --- |
| ≤ 1 primary metric per project | Zod `.refine()` | One accent per group — visual hierarchy cannot be diluted |
| Every metric needs provenance | Zod `.min(8)` on `context` | Prevents unsourced numbers creeping in as the résumé grows |
| Six fixed case-study sections | Convention + E2E test | Comparability across projects is itself a signal |
| No second accent hue | Stylelint token allowlist | A palette this tight is what makes the accent mean something |
| Animation only on `transform`/`opacity`/`filter` | Stylelint + review | The frame budget survives new features |
| New dependency requires justification in the PR | PR template | The bundle budget survives new features |
| `ui/` cannot import content | ESLint boundaries | The design system stays extractable |

**These constraints are the maintainability strategy.** A codebase stays good not because someone remembers the rules, but because the rules are mechanically enforced.

---

## 8. Maintenance Cadence

| Frequency | Task | Time |
| --- | --- | --- |
| As it happens | Add a project, update the résumé | 5–30 min |
| Weekly (automated) | Dependabot PRs — review and merge | 10 min |
| Daily (automated) | GitHub snapshot refresh PR — auto-merges on green | 0 |
| Monthly | Review Speed Insights field data; check free-tier usage | 15 min |
| Quarterly | Rotate the GitHub PAT; run the full manual test plan ([12 §8](./12_testing_strategy.md)); Lighthouse on production | 1 h |
| Annually | Review the tech stack against the ecosystem; refresh case-study "what I'd improve next" sections with what was actually learned | 3 h |

**Expected ongoing burden: under 1 hour per month.** That number is a design goal, not an estimate — the architecture was chosen to hit it.

---

## 9. Technical Debt Register

Known, accepted, with explicit revisit triggers. Recorded now so future-Maharishi doesn't have to rediscover the reasoning.

| Item | Accepted because | Revisit when |
| --- | --- | --- |
| **Free `is-a.dev` subdomain rather than an owned domain** | $0 permanently, well-regarded among developers, and no renewal to forget. A recruiter reads `maharishi.is-a.dev` as a dev-community domain, not a cheap one. | The owner wants `maharishi.dev` (~$12–15/yr) for a cleaner résumé line, or the registry's terms change. **Migration is one env var + a Vercel domain swap + a 308 from the old host** — nothing in the codebase hard-codes the domain outside `NEXT_PUBLIC_SITE_URL`. |
| **Resend shared sender (`onboarding@resend.dev`)** | The one-recipient contact form fits the free tier's restriction exactly ([04 §10](./04_system_components_modules.md)). Costs an auto-acknowledgement email nobody needs and a one-time Gmail filter. | An owned domain arrives → verify it with Resend, change one env var, and the ack template becomes possible. Or Resend changes its free-tier policy → swap the `Mailer` implementation to Web3Forms. |
| No Storybook | VRT + unit tests cover regression at lower maintenance cost for one contributor | A second contributor joins |
| No error-tracking SDK (Sentry) | Vercel logs + structured logging suffice for two functions; an SDK costs client JS on every page | Error volume becomes non-trivial, or the site gains real interactivity |
| Client-side ⌘K search index | ~6 KB is smaller and faster than any server search at this content volume | Content exceeds ~200 items or the index exceeds 50 KB |
| Vercel-specific PPR + `ImageResponse` | Genuine UX benefit; isolated behind route boundaries with a documented ~1-day migration path | Vercel pricing or terms change materially |
| No component-level code splitting beyond the palette and canvas | Bundle is already well under budget | Any route exceeds 80 % of its budget |
| Mermaid diagrams are static SVG | Interactivity isn't needed; static means zero JS and theme-awareness for free | A case study genuinely needs an explorable diagram |
| Single-locale | Single audience | The owner targets a non-English market |
| No visual editor for content | Frontmatter + MDX is faster for a developer | A non-technical editor is involved → see §4 |

---

## 10. The Extensibility Test

Any proposed addition should be checked against these five questions before it is built:

1. **Does it fit the existing token system**, or does it need a new color, size, or duration? *(If it needs new tokens, is that a real gap or a lapse in discipline?)*
2. **Does it reuse existing components**, or is it genuinely a new primitive?
3. **Does it stay inside the performance budget** — bundle, frame time, request count?
4. **Is it accessible by construction**, or does it need special handling?
5. **Does it make the site more convincing to an SDE-1 recruiter**, or is it just interesting to build?

Question 5 is the one that matters most. This site exists to convert recruiters and earn technical respect. **Every feature that doesn't serve that is a distraction with a maintenance cost** — and the discipline to say no is itself part of what the site is demonstrating.

---

**Back to:** [README — index](./README.md)
