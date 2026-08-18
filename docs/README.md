# Technical Specification — `maharishi.is-a.dev`

**Personal engineering portfolio for Maharishi M**
Software Development Engineer · Backend • Computer Vision • Robotics

`maharishi6002@gmail.com` · [github.com/Rishiey-txt](https://github.com/Rishiey-txt) · [linkedin.com/in/maharishi2006](https://linkedin.com/in/maharishi2006)

**Version:** 1.0 (baseline) · **Status:** Approved for build

---

## 1. What This Is

A production-grade specification for a portfolio site whose **primary deliverable is the interface itself**. The architecture, stack, and pipeline in this document were all chosen in service of one goal: an interface polished enough to function as a live work sample — proof that its owner can design and build production-grade frontend systems, alongside the backend, computer-vision and robotics work on his résumé.

**Purpose:** convert recruiters and technical reviewers within seconds by pairing rigorous, résumé-accurate content with an interface that is itself evidence of engineering craft.

---

## 2. Read It In This Order

| # | Document | What it covers |
| --- | --- | --- |
| 01 | [High-Level Architecture](./01_high_level_architecture.md) | System shape, rendering strategy, content approach, serverless topology, cross-cutting decisions, risk register |
| 02 | [**UI/UX Design System**](./02_ui_ux_design_system.md) | ⭐ **The primary deliverable.** Design thesis, OKLCH color system, typography, grid, elevation, motion system, full component inventory with states and a11y, theming, responsive strategy, the signature interaction |
| 03 | [Low-Level Design](./03_low_level_design.md) | Per-route rendering, server/client boundary, content pipeline, GitHub fetch flow, contact flow, theme switch, ⌘K palette, scroll machinery |
| 04 | [System Components & Modules](./04_system_components_modules.md) | Ten modules, responsibilities, contracts, enforced dependency law |
| 05 | [Tech Stack](./05_tech_stack.md) | Every choice justified against alternatives, weighted for a UI-first single-owner project; bundle budget |
| 06 | [Project Structure](./06_project_structure.md) | Full folder tree, naming, boundary enforcement, token files, real content file shapes, config |
| 07 | [Data Models](./07_data_models.md) | ER diagram, Zod schemas for every entity with Maharishi's real résumé data |
| 08 | [API Design](./08_api_design.md) | Three endpoints — request/response, error paths, caching, versioning, future auth contract |
| 09 | [Response Format Standards](./09_response_formats.md) | The envelope, error taxonomy, copy rules, builders, client consumption, test matrix |
| 10 | [Non-Functional Requirements](./10_non_functional_requirements.md) | CWV targets, resource budgets, **animation performance budget**, a11y targets, SEO, reliability, observability, cost |
| 11 | [Deployment & CI/CD](./11_deployment_cicd.md) | Environments, quality gate, Lighthouse CI config, preview deploys, secrets, snapshot cron, rollback |
| 12 | [Testing Strategy](./12_testing_strategy.md) | Inverted pyramid, unit/integration/E2E/a11y/VRT/perf, manual plan, what's deliberately untested |
| 13 | [Security](./13_security.md) | Threat model, 4-layer form defence, CSP, secrets, GitHub token handling, dependencies, privacy |
| 14 | [Future Extensibility](./14_future_extensibility.md) | Adding projects, adding a blog, CMS migration, rebranding as a token change, debt register |

---

## 3. The Design Thesis

> The site should look like it was designed by the same mind that wrote a 20 Hz control loop with zero overruns — precise, measured, unshowy, and obviously correct.

Six principles govern every decision. Each forbids something specific; full treatment in [02 §1](./02_ui_ux_design_system.md).

| | Principle | Forbids |
| --- | --- | --- |
| **P1** | Signal density over visual noise | Stock illustration, gradient blobs, decorative iconography |
| **P2** | The measurement is the message | Any number without stated provenance — *enforced by the content schema* |
| **P3** | Structure is visible | Fake depth via drop shadows; unaligned floating cards |
| **P4** | Motion is feedback, never decoration | Scroll-jacking, parallax, anything that moves while being read |
| **P5** | Restraint is the flourish | A second accent hue; competing CTAs |
| **P6** | Fast is a design property | Any asset added without a budget line |

**Design language at a glance**

| | |
| --- | --- |
| **Color** | Dark-first, OKLCH-authored. Cool near-neutral base (hue 250) + a single cyan-teal accent (`oklch(0.74 0.15 195)`) evoking HUD overlays and vision pipelines. Light mode is a first-class remap, not an inversion. |
| **Type** | **Inter Variable** (primary — tabular figures for the stat blocks) + **JetBrains Mono Variable** (technical metadata, units, code). Two files, ~78 KB, self-hosted, metric-matched fallbacks. |
| **Space** | 4 px base, 8 px rhythm. 12-column grid, 1120 px max, 24 px gutter. Small radii (2–6 px) — instrument panel, not consumer app. |
| **Depth** | No drop shadows for layout. Depth is surface lightness + border contrast, IDE-style. Exactly one shadow token, licensed to overlays only. |
| **Motion** | Signature curve `cubic-bezier(0.16, 1, 0.30, 1)`. Duration tokens 80–480 ms; springs in exactly three places. `transform`/`opacity`/`filter` only. Reduced motion is a smaller vocabulary, not an absence. |
| **Signature** | ⌘K command palette (Phase 1) — the rare flourish that is also the fastest path through the site. Optional pure-pursuit hero canvas (Phase 3, killable). |

---

## 4. Content Model (real, not placeholder)

Every example throughout this specification uses Maharishi's actual résumé data.

**Four flagship case studies**, each rendered from a fixed six-section template — *Problem → Constraints → Architecture → Key Decisions → Measured Outcome → What I'd Improve Next*:

| Project | Stack | Headline metrics |
| --- | --- | --- |
| **Advanced Lane Follower** | Python, OpenCV, NumPy, PySerial, Pure Pursuit | **97.9 %** accuracy (1 900-frame benchmark) · **20 Hz** loop · **7.9 ms** mean frame time · **0** overruns |
| **Autonomous Rover Perception & Tracking** | ROS 2 Humble, YOLO, OpenCV, Label Studio, Colab | ArUco + 3D depth sensor sync eliminating coordinate drift; integrated with the ROS 2 nav stack for the Ad Astra Rover Team |
| **Call Center Compliance & Analytics API** | Python, NLP, LLMs, vector DBs, REST | Base64 audio → STT/NLP → SOP evaluation, sentiment scoring, Tanglish/Hinglish classification, vector-indexed semantic search |
| **AURA — Local AI Voice Companion** | FastAPI, Next.js, Ollama, Kokoro-82M, Apple Silicon | **90 %** reduction in external data transmission · **< 1 s** local TTS response |

Plus: education (Sri Sairam Engineering College, Integrated M.Tech CSE, **GPA 8.4**, expected May 2029), experience (Software Subsystem Member, Ad Astra Rover Team, Aug 2025–present), leadership (Team Leader, National-Level CP Contest, May 2026), and certifications (LeetCode 50 Days Badge, CrewAI, Internshala Web Development).

---

## 5. Architecture Summary

```mermaid
graph LR
    A["content/**<br/>MDX + TS · Zod-validated"] --> B["Velite<br/>build-time compile"]
    B --> C["Next.js 15<br/>SSG + PPR + RSC"]
    C --> D["Vercel Edge<br/>global CDN"]
    D --> E(("Visitor"))

    C -.->|"streamed island"| F["/api/v1/github/stats<br/>3-tier cache + snapshot"]
    E -->|"form"| G["/api/v1/contact<br/>4-layer abuse defence"]
    F --> H["GitHub GraphQL"]
    F --> I["Upstash Redis"]
    G --> I
    G --> J["Turnstile"]
    G --> K["Resend"]

    style D fill:#0d1117,stroke:#22d3ee,color:#e6edf3
```

| | |
| --- | --- |
| **Framework** | Next.js 15 App Router · React 19 · TypeScript strict |
| **Styling** | Tailwind CSS v4 (`@theme`, CSS-variable tokens) |
| **Motion** | Motion (`motion/react`, LazyMotion ~18 KB) + View Transitions API |
| **Content** | MDX + TS modules, compiled and validated by Velite/Zod — zero runtime cost |
| **Functions** | 3 endpoints: GitHub stats proxy, contact, vitals ingest |
| **Services** | Resend · Upstash Redis · Cloudflare Turnstile · Vercel Analytics |
| **State** | None. No database, no sessions, no cookies. |
| **Domain** | `maharishi.is-a.dev` — free permanent subdomain, no renewal |
| **Cost** | **$0/month, permanently** — every dependency sits inside a free tier with no trial that converts |

---

## 6. Success Criteria

The build is done when all of the following are true and **verified in CI against a deployed preview**, not localhost.

### Performance
- [ ] Lighthouse ≥ **95** Performance / ≥ **95** Accessibility / ≥ **95** Best Practices / **100** SEO, mobile profile
- [ ] LCP ≤ **1.6 s**, CLS ≤ **0.02**, INP ≤ **100 ms**
- [ ] First-load JS ≤ 80 KB (`/`), ≤ 70 KB (case study)
- [ ] Zero dropped frames during the hero stagger, card hover, and page transition

### Accessibility
- [ ] **Zero** axe violations on all 10 routes × both themes
- [ ] Full keyboard operability including ⌘K and the mobile sheet; focus never lost or invisible
- [ ] VoiceOver and NVDA pass on `/` and one case study
- [ ] No horizontal scroll at 320 px or 200 % zoom
- [ ] Reduced motion: fully usable, no information lost, nothing stuck at `opacity: 0`

### Craft
- [ ] All four case studies complete, with architecture diagrams and text alternatives
- [ ] GitHub panel renders correct data with `GITHUB_TOKEN` deliberately revoked
- [ ] No flash of wrong theme on hard refresh, in either theme, on every route
- [ ] JS disabled: all content readable, all links functional
- [ ] Zero hard-coded colors, spacing values, or durations in any component

### Reach
- [ ] Indexed for "Maharishi M" and long-tail technical queries
- [ ] Rich results validate for `Person` and all four `SoftwareSourceCode` entries
- [ ] Contact form delivers reliably; abuse paths verified

---

## 7. Build Phases

Each phase ends with a **complete, shippable, excellent site**. Nothing later is required for the site to be good — that is the point.

### Phase 0 — Claim the domain *(day 1, ~20 min)*
Open the `is-a-dev/register` PR for `maharishi.is-a.dev` ([11 §1.1](./11_deployment_cicd.md)) — it merges in a few days, so start it before writing any code. Deploy an empty Next.js app to Vercel on `*.vercel.app` the same day so the pipeline is live from commit one.

### Phase 1 — Foundation *(~2 weeks)*
Design tokens, theming with the anti-FOUC boot script, the full UI kit with every state, content layer + all four case studies, home / projects / case study / about / contact routes, responsive layout, base motion, SEO module, CI with typecheck + lint + unit + axe + Lighthouse. Point `NEXT_PUBLIC_SITE_URL` at the custom domain once the registry PR merges.
**Ships:** a fast, accessible, complete portfolio.

### Phase 2 — Signal *(~1 week)*
GitHub stats subsystem with all three cache tiers and the build snapshot, `<StatBlock>` count-up, contact form end-to-end with all four abuse layers, ⌘K command palette, shared-element page transitions, VRT + full E2E suite.
**Ships:** the "Exhibit A" version — live data, the signature interaction, verified quality.

### Phase 3 — Polish *(~1 week, optional)*
Live vitals badge, optional pure-pursuit hero canvas (gated and killable), OG image generation per route, resume print stylesheet, analytics events, manual screen-reader and real-device pass.
**Ships:** the award-caliber version.

### Phase 4 — Growth *(ongoing)*
New projects as content-only PRs; blog when there's something worth writing; revisit the debt register in [14 §9](./14_future_extensibility.md) quarterly.

---

## 8. Quick Reference

**Local development**

```bash
pnpm install && pnpm dev
```

**Reproduce the full CI gate locally**

```bash
pnpm verify
```

**Add a project** — one file, zero code changes

```bash
cp content/projects/_template.mdx content/projects/my-new-project.mdx
```

**Key thresholds**

| | |
| --- | --- |
| Lighthouse | P ≥ 95 · A ≥ 95 · BP ≥ 95 · SEO 100 |
| LCP / CLS / INP | ≤ 1.6 s / ≤ 0.02 / ≤ 100 ms |
| First-load JS | ≤ 80 KB (`/`) |
| Frame budget | ≤ 16.7 ms; `transform`/`opacity`/`filter` only |
| axe violations | 0 |
| Contrast floor | 4.5:1 — no token in the system falls below it |

---

## 9. Document Conventions

- **Mermaid** diagrams for architecture, sequences, state machines, and the ER model.
- **Code and config snippets are real** — token definitions, prop interfaces, schemas, handlers, and workflow YAML are meant to be used, not read past.
- **Every non-trivial decision states its rejected alternative** and why. A decision without a documented trade-off is an assumption.
- **All content is Maharishi's actual résumé data.** No lorem ipsum, no placeholder people, no invented metrics — including in test fixtures, where real content is what catches real layout problems.

---

*Specification authored as a joint engineering and product-design brief. Both teams — in this case, one person — should be able to build directly from it.*
