# 06 — Project Structure

Folder layout, file conventions, and the rules that keep the structure from rotting as projects are added.

**Related:** [04 — Modules](./04_system_components_modules.md) · [07 — Data Models](./07_data_models.md)

---

## 1. Organising Principle

**Grouped by architectural role, not by feature.** With ~25 components and one contributor, feature-folder colocation produces more navigation cost than it saves. The layout mirrors the module map from [04](./04_system_components_modules.md) exactly — so an import path *is* a boundary assertion, and `eslint-plugin-boundaries` can enforce the dependency law from paths alone.

---

## 2. Full Tree

```
maharishi-portfolio/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                       # typecheck · lint · unit · e2e · a11y · VRT
│   │   ├── lighthouse.yml               # LHCI against the Vercel preview URL
│   │   ├── github-snapshot.yml          # daily cron → refresh stats fallback → auto-PR
│   │   └── codeql.yml                   # static analysis
│   ├── dependabot.yml
│   └── pull_request_template.md
│
├── content/                             # ◀── THE ONLY FOLDER THE OWNER EDITS WEEKLY
│   ├── profile.ts                       # name, title, tagline, email, socials
│   ├── skills.ts                        # 4 categories, ordered
│   ├── experience.ts                    # Ad Astra Rover Team
│   ├── education.ts                     # Sri Sairam Engineering College
│   ├── certifications.ts                # LeetCode 50 Days, CrewAI, Internshala
│   ├── leadership.ts                    # National-Level CP Contest
│   ├── site.ts                          # SiteConfig: nav, SEO defaults, feature flags
│   └── projects/
│       ├── advanced-lane-follower.mdx
│       ├── rover-perception-pipeline.mdx
│       ├── call-center-compliance-api.mdx
│       └── aura-voice-companion.mdx
│
├── public/
│   ├── data/
│   │   ├── github-snapshot.json         # build-time fallback (CI-refreshed daily)
│   │   └── search-index.json            # generated at build for ⌘K
│   ├── resume/
│   │   └── Maharishi_M_SDE1_Resume.pdf
│   ├── images/
│   │   └── projects/                    # AVIF/WebP screenshots + diagrams
│   ├── favicon.svg                      # theme-aware via embedded media query
│   ├── icon-192.png · icon-512.png · apple-icon.png
│   └── site.webmanifest
│
├── src/
│   ├── app/                             # ── M4 · Rendering Layer ──
│   │   ├── layout.tsx                   # root: html/body, fonts, providers, JSON-LD
│   │   ├── template.tsx                 # AnimatePresence page transitions
│   │   ├── page.tsx                     # /
│   │   ├── error.tsx · not-found.tsx · global-error.tsx · loading.tsx
│   │   ├── providers.tsx                # ThemeProvider · LazyMotion · MotionConfig
│   │   ├── theme-script.tsx             # 380B blocking anti-FOUC script
│   │   ├── sitemap.ts · robots.ts · manifest.ts
│   │   ├── projects/
│   │   │   ├── page.tsx                 # /projects (filterable index)
│   │   │   └── [slug]/
│   │   │       ├── page.tsx             # case study
│   │   │       ├── error.tsx
│   │   │       └── opengraph-image.tsx
│   │   ├── about/page.tsx
│   │   ├── resume/page.tsx
│   │   ├── contact/page.tsx
│   │   ├── og/[...slug]/route.tsx       # edge · ImageResponse
│   │   └── api/
│   │       └── v1/
│   │           ├── github/stats/route.ts
│   │           ├── contact/route.ts
│   │           └── vitals/route.ts
│   │
│   ├── components/
│   │   ├── ui/                          # ── M1 · Design System ──
│   │   │   ├── button.tsx · tag.tsx · card.tsx · kbd.tsx
│   │   │   ├── callout.tsx · code-block.tsx · section.tsx · prose.tsx
│   │   │   ├── form/ (input · textarea · field · field-error · label)
│   │   │   ├── skeleton.tsx · visually-hidden.tsx · tooltip.tsx · toast.tsx
│   │   │   ├── theme-toggle.tsx
│   │   │   └── index.ts                 # the module's public surface
│   │   │
│   │   ├── motion/                      # ── M3 · Motion Runtime ──
│   │   │   ├── reveal-group.tsx · reveal-item.tsx
│   │   │   ├── count-up.tsx
│   │   │   ├── shared-element.tsx
│   │   │   └── index.ts
│   │   │
│   │   ├── features/                    # ── M2 · Feature Components ──
│   │   │   ├── hero/ (hero.tsx · stat-rail.tsx · hero-canvas.tsx [lazy])
│   │   │   ├── projects/ (project-card.tsx · project-grid.tsx ·
│   │   │   │              project-filters.tsx · related-projects.tsx)
│   │   │   ├── case-study/ (case-study.tsx · toc-rail.tsx ·
│   │   │   │               reading-progress.tsx · architecture-diagram.tsx)
│   │   │   ├── stats/ (stat-block.tsx · metric-bar.tsx)
│   │   │   ├── skills/ (skill-matrix.tsx)
│   │   │   ├── timeline/ (timeline.tsx · timeline-item.tsx)
│   │   │   ├── github/ (github-panel.tsx · contribution-grid.tsx ·
│   │   │   │           github-panel-skeleton.tsx · language-bar.tsx)
│   │   │   ├── contact/ (contact-form.tsx · copyable-email.tsx · turnstile.tsx)
│   │   │   ├── palette/ (palette-trigger.tsx · command-palette.tsx)
│   │   │   └── layout/ (nav.tsx · nav-links.tsx · mobile-sheet.tsx ·
│   │   │                footer.tsx · skip-link.tsx)
│   │   │
│   │   ├── analytics/                   # ── M6 ──
│   │   │   ├── vitals-reporter.tsx · vitals-badge.tsx · track.ts
│   │   │
│   │   └── mdx/
│   │       └── mdx-components.tsx        # maps every MDX element → design system
│   │
│   ├── content/                         # ── M7 · typed accessors ──
│   │   ├── index.ts                     # getProject, getFeatured, getRelated…
│   │   └── search-index.ts              # build-time index generator
│   │
│   ├── server/                          # ── M8 · M9 · M10 · all `server-only` ──
│   │   ├── github/ (service.ts · client.ts · query.ts · normalize.ts · snapshot.ts)
│   │   ├── contact/ (service.ts · turnstile.ts · sanitize.ts · mailer.ts ·
│   │   │             templates/notify.tsx)
│   │   └── platform/ (cache.ts · rate-limit.ts · logger.ts · env.ts)
│   │
│   ├── lib/
│   │   ├── schemas/                     # Zod — shared client ↔ server
│   │   │   ├── content.ts · github.ts · contact.ts · vitals.ts
│   │   ├── http/
│   │   │   ├── envelope.ts              # ok() / fail() — see 09
│   │   │   └── errors.ts                # ErrorCode union
│   │   ├── seo/ (metadata.ts · json-ld.ts · og.ts)
│   │   ├── motion.ts                    # DUR · EASE · SPRING · variants
│   │   ├── use-reveal.ts · use-media-query.ts · use-restore-focus.ts
│   │   ├── format.ts                    # dates, numbers — fixed locale (no hydration drift)
│   │   ├── cn.ts                        # clsx + tailwind-merge
│   │   └── constants.ts
│   │
│   ├── styles/                          # ── M1 · tokens ──
│   │   ├── globals.css                  # @import tailwind · resets · base
│   │   ├── tokens.css                   # @theme primitives (colors/space/type/motion)
│   │   ├── themes.css                   # :root + [data-theme="light"] semantics
│   │   ├── typography.css               # .prose rules for MDX
│   │   ├── code.css                     # Shiki dual-theme variable mapping
│   │   └── print.css                    # /resume print stylesheet
│   │
│   └── assets/
│       └── fonts/
│           ├── InterVariable.woff2
│           └── JetBrainsMonoVariable.woff2
│
├── tests/
│   ├── unit/                            # Vitest — components, utils, schemas
│   ├── integration/                     # Vitest — server services, msw-mocked
│   ├── e2e/                             # Playwright
│   │   ├── navigation.spec.ts · case-study.spec.ts · contact.spec.ts
│   │   ├── theme.spec.ts · keyboard.spec.ts · palette.spec.ts
│   │   ├── a11y.spec.ts                 # axe on every route × both themes
│   │   ├── no-js.spec.ts                # content readable with JS disabled
│   │   └── visual.spec.ts               # VRT snapshots
│   ├── fixtures/                        # REAL content fixtures, never lorem ipsum
│   └── setup.ts
│
├── scripts/
│   ├── refresh-github-snapshot.ts
│   ├── check-contrast.ts                # asserts every token pair in 02 §2.5
│   └── analyze-bundle.ts
│
├── velite.config.ts
├── next.config.ts
├── tailwind.config.ts                   # minimal — v4 tokens live in CSS
├── postcss.config.mjs
├── tsconfig.json
├── eslint.config.mjs
├── stylelint.config.mjs
├── playwright.config.ts
├── vitest.config.ts
├── lighthouserc.json
├── size-limit.json
├── .env.example
├── .env.local                           # gitignored
├── package.json
├── pnpm-lock.yaml
├── README.md
└── docs/                                # ◀── this specification
    ├── 01_high_level_architecture.md … 14_future_extensibility.md
```

---

## 3. Naming Conventions

| Kind | Convention | Example |
| --- | --- | --- |
| Component files | `kebab-case.tsx` | `project-card.tsx` |
| Component exports | `PascalCase`, **named** (no default exports outside `app/`) | `export function ProjectCard()` |
| Hooks | `use-kebab.ts` → `useCamelCase` | `use-reveal.ts` → `useReveal` |
| Server modules | `kebab-case.ts` under `src/server/`, first line `import "server-only"` | `github/service.ts` |
| Zod schemas | `PascalCaseSchema` + inferred type | `ContactSchema` / `ContactInput` |
| CSS custom props | `--<category>-<name>` | `--color-fg-muted`, `--dur-slow` |
| Content files | `kebab-case` matching the URL slug | `advanced-lane-follower.mdx` → `/projects/advanced-lane-follower` |
| Test files | `*.test.ts(x)` unit, `*.spec.ts` E2E | |
| Env vars | `SCREAMING_SNAKE`; browser-exposed ones **must** start `NEXT_PUBLIC_` | |

**Named exports everywhere except Next.js route files**, which require defaults. Named exports make refactors mechanical and keep auto-import honest.

---

## 4. Path Aliases

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*":        ["./src/*"],
      "@/ui":       ["./src/components/ui"],
      "@/motion":   ["./src/components/motion"],
      "@/features/*":["./src/components/features/*"],
      "@/lib/*":    ["./src/lib/*"],
      "@/server/*": ["./src/server/*"],
      "@/content":  ["./src/content"],
      "#velite":    ["./.velite"]
    },
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true
  }
}
```

---

## 5. Boundary Enforcement

```js
// eslint.config.mjs (excerpt)
export default [
  {
    plugins: { boundaries },
    settings: {
      "boundaries/elements": [
        { type: "ui",       pattern: "src/components/ui/*" },
        { type: "motion",   pattern: "src/components/motion/*" },
        { type: "features", pattern: "src/components/features/**" },
        { type: "app",      pattern: "src/app/**" },
        { type: "content",  pattern: "src/content/*" },
        { type: "server",   pattern: "src/server/**" },
        { type: "lib",      pattern: "src/lib/**" },
      ],
    },
    rules: {
      "boundaries/element-types": ["error", {
        default: "disallow",
        rules: [
          { from: "ui",       allow: ["ui", "motion", "lib"] },
          { from: "motion",   allow: ["lib"] },
          { from: "features", allow: ["ui", "motion", "lib", "content"] },
          { from: "app",      allow: ["ui","motion","features","lib","content","server"] },
          { from: "content",  allow: ["lib"] },
          { from: "server",   allow: ["lib", "server"] },
          { from: "lib",      allow: ["lib"] },
        ],
      }],
      // The design system must never learn about domain objects.
      "no-restricted-imports": ["error", {
        patterns: [
          { group: ["@/content", "@/server/*"],
            message: "ui/ and motion/ must not import content or server modules." },
        ],
      }],
    },
  },
];
```

The rule that matters most: **`ui` cannot import `content`.** It is what keeps the design system extractable into a package for a future blog without dragging Maharishi's résumé data with it.

---

## 6. Token Files

### `src/styles/tokens.css`
Primitive ramps only — the OKLCH color scales, spacing, type scale, radii, motion durations/easings. Full contents in [02 §2.4, §3.3, §4.1, §6.2](./02_ui_ux_design_system.md).

### `src/styles/themes.css`
Semantic mappings for `:root` (dark) and `:root[data-theme="light"]`.

### `src/lib/motion.ts`
The TypeScript mirror of the motion tokens. **Drift guard:** a unit test parses `tokens.css` and asserts that every `--dur-*` and `--ease-*` matches its `DUR`/`EASE` counterpart. CSS and JS cannot silently disagree.

```ts
// tests/unit/motion-tokens.test.ts
it("CSS motion tokens match the TS mirror", () => {
  const css = readFileSync("src/styles/tokens.css", "utf8");
  expect(parseDuration(css, "--dur-slow")).toBe(DUR.slow * 1000);
  expect(parseCubicBezier(css, "--ease-out")).toEqual(EASE.out);
});
```

---

## 7. Content File Shapes

### `content/profile.ts`

```ts
import type { Profile } from "@/lib/schemas/content";

export const profile = {
  name: "Maharishi M",
  title: "Software Development Engineer",
  specialties: ["Backend", "Computer Vision", "Robotics"],
  tagline:
    "CS undergraduate building REST APIs, full-stack web applications, and " +
    "real-time computer-vision and robotics pipelines in Python, C++ and JavaScript.",
  summary:
    "Skilled in backend development (FastAPI, Node.js/Express), DSA, Git/GitHub, " +
    "Docker, CI/CD, and NoSQL data stores, with a strong foundation in OOP, " +
    "debugging, and system integration.",
  location: "Chennai, India",
  email: "maharishi6002@gmail.com",
  resumeUrl: "/resume/Maharishi_M_SDE1_Resume.pdf",
  socials: [
    { platform: "github",   handle: "Rishiey-txt",    url: "https://github.com/Rishiey-txt" },
    { platform: "linkedin", handle: "maharishi2006",  url: "https://linkedin.com/in/maharishi2006" },
  ],
  availability: { status: "seeking", note: "Open to SDE-1 roles · Graduating May 2029" },
} as const satisfies Profile;
```

### `content/skills.ts`

```ts
export const skills = [
  { id: "languages", label: "Languages", order: 1, items: [
    { name: "Python",      level: "advanced",     usedIn: ["advanced-lane-follower","rover-perception-pipeline","call-center-compliance-api","aura-voice-companion"] },
    { name: "C++",         level: "intermediate", usedIn: [] },
    { name: "SQL",         level: "intermediate", usedIn: [] },
    { name: "JavaScript",  level: "intermediate", usedIn: ["aura-voice-companion"] },
    { name: "HTML/CSS",    level: "intermediate", usedIn: ["aura-voice-companion"] },
  ]},
  { id: "frameworks", label: "Frameworks & Libraries", order: 2, items: [
    { name: "ROS 2 (Humble)", level: "intermediate", usedIn: ["rover-perception-pipeline"] },
    { name: "YOLO",           level: "intermediate", usedIn: ["rover-perception-pipeline"] },
    { name: "OpenCV",         level: "advanced",     usedIn: ["advanced-lane-follower","rover-perception-pipeline"] },
    { name: "NumPy",          level: "advanced",     usedIn: ["advanced-lane-follower"] },
    { name: "FastAPI",        level: "advanced",     usedIn: ["aura-voice-companion","call-center-compliance-api"] },
    { name: "Next.js",        level: "intermediate", usedIn: ["aura-voice-companion"] },
    { name: "Node.js",        level: "intermediate", usedIn: [] },
    { name: "Express.js",     level: "intermediate", usedIn: [] },
    { name: "React",          level: "intermediate", usedIn: ["aura-voice-companion"] },
  ]},
  { id: "tools", label: "Tools & Platforms", order: 3, items: [
    { name: "Git" }, { name: "GitHub" }, { name: "Docker" }, { name: "CI/CD" },
    { name: "REST APIs" }, { name: "Multithreading" },
    { name: "Serial / Embedded Interfaces", usedIn: ["advanced-lane-follower"] },
    { name: "Vector Databases", usedIn: ["call-center-compliance-api"] },
    { name: "Ollama", usedIn: ["aura-voice-companion"] },
    { name: "Label Studio", usedIn: ["rover-perception-pipeline"] },
    { name: "Google Colab", usedIn: ["rover-perception-pipeline"] },
    { name: "MongoDB Atlas" }, { name: "Postman" }, { name: "Railway" },
    { name: "DBMS" }, { name: "PHP" },
  ]},
  { id: "concepts", label: "Concepts", order: 4, items: [
    { name: "OOP" }, { name: "Data Structures & Algorithms" }, { name: "System Design" },
  ]},
] as const;
```

`usedIn` is what powers the skill→project cross-highlight in `<SkillMatrix>` — the falsifiable replacement for skill bars. **Velite validates every `usedIn` slug against the projects collection**, so a renamed project cannot leave a dangling reference.

### `content/projects/advanced-lane-follower.mdx`

```mdx
---
slug: advanced-lane-follower
title: Advanced Lane Follower
tagline: Real-time vision and control for an Ackermann-steered vehicle
summary: >
  A 20 Hz perception-and-control loop that detects lane geometry from a single
  camera and drives an Ackermann vehicle with a pure-pursuit controller —
  97.9% detection accuracy across a 1 900-frame benchmark with zero loop overruns.
domain: robotics
role: Solo — perception, control, and embedded integration
period: { start: 2025-08-01, end: 2025-12-15 }
featured: true
order: 1
stack: [Python, OpenCV, NumPy, PySerial, Pure Pursuit Control]
metrics:
  - key: accuracy
    value: 97.9
    unit: "%"
    precision: 1
    label: Lane detection accuracy
    context: Measured across a 1 900-frame benchmark
    emphasis: primary
  - key: loop-rate
    value: 20
    unit: Hz
    precision: 0
    label: Control loop frequency
    context: Sustained with zero overruns
  - key: frame-time
    value: 7.9
    unit: ms
    precision: 1
    label: Mean frame processing time
    context: Against a 50 ms budget — 84% headroom
    baseline: { value: 50, label: Budget }
  - key: overruns
    value: 0
    unit: ""
    precision: 0
    label: Loop overruns
    context: Across the full benchmark run
links:
  repo: https://github.com/Rishiey-txt/advanced-lane-follower
diagram: perception-control-loop
---

## 01 / Problem
…

## 02 / Constraints
…

## 03 / Architecture
<ArchitectureDiagram name="perception-control-loop" />

## 04 / Key Decisions
<Callout intent="tradeoff" title="Pure pursuit over Stanley control">…</Callout>

## 05 / Measured Outcome
<StatGroup metrics={["accuracy","frame-time","overruns"]} />

## 06 / What I'd Improve Next
<Callout intent="future">…</Callout>
```

**The six `##` headings are fixed across all four case studies.** Comparability is itself a signal of systems thinking, and it lets the TOC rail, reading-progress bar, and OG image generation assume a known structure.

---

## 8. Configuration Files

### `next.config.ts`

```ts
import { build } from "velite";
import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: false,
  experimental: { ppr: "incremental", optimizePackageImports: ["lucide-react", "motion"] },
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 31536000 },
  eslint: { ignoreDuringBuilds: false },
  typescript: { ignoreBuildErrors: false },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy",        value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy",     value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ],
    }];
  },
  webpack(cfg, { isServer, dev }) {
    if (isServer && !dev) void build({ watch: false, clean: false });  // Velite on build
    return cfg;
  },
};
export default config;
```

### `.env.example`

```bash
# ── Public (exposed to the browser — never put secrets here) ──
NEXT_PUBLIC_SITE_URL=https://maharishi.is-a.dev
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAA…
NEXT_PUBLIC_ENABLE_HERO_CANVAS=false

# ── Server only ──
GITHUB_TOKEN=github_pat_…            # fine-grained PAT, public_repo:read ONLY
GITHUB_LOGIN=Rishiey-txt

RESEND_API_KEY=re_…
# MUST be the address the Resend account was created with — see 04 §10.
CONTACT_TO_EMAIL=maharishi6002@gmail.com
# Resend's shared sender. We do not own maharishi.is-a.dev's DNS apex, so no
# custom sending domain can be verified. Constant — never user-supplied.
CONTACT_FROM_EMAIL=onboarding@resend.dev

TURNSTILE_SECRET_KEY=0x4AAAAAAA…

UPSTASH_REDIS_REST_URL=https://….upstash.io
UPSTASH_REDIS_REST_TOKEN=…
RATE_LIMIT_SALT=<32+ random bytes, base64>
```

### `package.json` scripts

```jsonc
{
  "scripts": {
    "dev":            "velite --watch & next dev --turbo",
    "build":          "velite && next build",
    "start":          "next start",
    "typecheck":      "tsc --noEmit",
    "lint":           "eslint . && stylelint 'src/**/*.css'",
    "format":         "prettier --write .",
    "test":           "vitest run",
    "test:watch":     "vitest",
    "test:e2e":       "playwright test",
    "test:a11y":      "playwright test tests/e2e/a11y.spec.ts",
    "test:visual":    "playwright test tests/e2e/visual.spec.ts",
    "test:visual:update": "playwright test tests/e2e/visual.spec.ts --update-snapshots",
    "check:contrast": "tsx scripts/check-contrast.ts",
    "check:size":     "size-limit",
    "lhci":           "lhci autorun",
    "snapshot:github":"tsx scripts/refresh-github-snapshot.ts",
    "verify":         "pnpm typecheck && pnpm lint && pnpm test && pnpm check:contrast && pnpm build && pnpm check:size"
  }
}
```

`pnpm verify` is the single command that reproduces CI locally.

---

## 9. Adding a Fifth Project — the maintainability test

The structure is designed so this is the only workflow that happens frequently:

1. Create `content/projects/new-project.mdx` with the frontmatter shape above and the six fixed headings.
2. If it introduces new technologies, add them to `content/skills.ts` with `usedIn: ["new-project"]`.
3. `pnpm dev` — Velite validates the schema and reports any missing field by path.
4. Open a PR. The preview deployment renders the finished case study.

**Zero code changes.** The following happen automatically: the card appears on `/` and `/projects`, the case-study route is statically generated, the sitemap gains an entry, the OG image is generated, JSON-LD is emitted, the ⌘K index includes it, related-project links are recomputed, and the skill matrix cross-highlight picks up the new mappings.

If any future content addition requires touching a component, that is a bug in the Content Layer — fix the layer, not the symptom.

---

**Next:** [07 — Data Models](./07_data_models.md)
