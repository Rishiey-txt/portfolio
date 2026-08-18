# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

**The site is built and committed** (`3e29398`). Next.js 15 App Router + React 19 + Tailwind v4, TypeScript strict. `pnpm dev` (or the `portfolio-dev` preview config) runs it; `pnpm build` and `pnpm typecheck` both pass clean.

Routes: `/` (hero · about · projects · stack · experience · contact) and `/projects/[slug]` — **all four case studies** are statically generated from `generateStaticParams`, which returns every project carrying a `sections` array.

The case-study route is fully generic. Adding a fifth project with a writeup is a `content/projects.ts` change and nothing else: the card, the static route, the TOC, the stat tiles and the budget bar all follow from the data. The `budget` field is optional and drives the measured-against-budget bar (only the lane follower has one); `metrics` drives the stat tiles (lane follower and AURA).

**Case-study prose is seeded only from documented facts** — the résumé, `docs/`, and the owner's own words. Every section that needs the owner's knowledge carries a `todo` string that renders as a visible dashed "NEEDS YOUR INPUT" panel. There are 24 of them (6 per project). **Never replace a `todo` with invented narrative**: plausible-sounding detail about hardware, model choices or benchmark methodology is exactly the kind of thing an interviewer will probe, and the site's credibility rests on its numbers being real. Two projects (rover, call-center) have no measured figures at all — their `outcome` todos say so plainly, which is honest and also the strongest nudge to go measure something.

**Never run `pnpm build` (or `rm -rf .next`) while `next dev` is running.** They share `.next`, and the production build deletes the dev manifests out from under the running server, which then serves blank pages with `ENOENT ... build-manifest.json`. Stop the dev server first, or the fix is `rm -rf .next` and restart.

What exists locally (all gitignored — never commit these paths):
- `docs/` — a complete, approved 14-document technical specification for the site. **This is the authoritative source of truth for every decision below.** Read `docs/README.md` first; it defines the reading order.
- `.claude/launch.json` — dev-server config (`portfolio-dev` → `pnpm dev`, port 3000). Use the preview tools with `{name: "portfolio-dev"}`, never `pnpm dev` via Bash.

The spec in `docs/` remains the reference for anything not yet built (contact API, GitHub stats panel, ⌘K palette, tests, CI). Where this file records an explicit decision, **this file wins** — the owner overrode several spec defaults during the build.

**Deliberate deviations from the spec, all recorded below:** content lives in typed TS modules under `content/` rather than MDX + Velite (the case-study prose does not exist yet, so a compile step would buy nothing today; Velite can be added without touching components); no contact/GitHub/vitals API routes (they need secrets and are Phase 2); no test suite yet.

`docs/BUILD_PROMPT.md` is a condensed paste-into-a-generator prompt, not the spec. Where it disagrees with docs 01–14 (it mentions Lenis/GSAP and TS-only content; the spec uses Motion + MDX/Velite), **docs 01–14 win**.

## Project

`maharishi.is-a.dev` — personal engineering portfolio for Maharishi M (backend · computer vision · robotics). The thesis: **the interface itself is the deliverable**, i.e. a live work sample proving frontend craft. All content is real résumé data — the spec forbids lorem ipsum anywhere, including test fixtures, because placeholder text never wraps the way "AURA — Local AI Voice Support Companion" or `97.9` does.

## Commands

```bash
pnpm dev        # next dev --turbopack, port 3000
pnpm build      # production build (stop the dev server first)
pnpm typecheck  # tsc --noEmit
pnpm lint       # next lint
pnpm verify     # typecheck + lint + build
```

`docs/06` §8 lists further scripts (vitest, playwright, size-limit, check:contrast) for tooling not yet installed.

## Bundle budget

`/` is **112 kB** first-load JS, of which 102 kB is the shared React 19 + router baseline; the page itself is 6.6 kB. That is over the spec's 80 kB target — the gap is framework baseline, not page code.

**The trap that caused it:** `src/lib/icons.ts` imports all of `simple-icons` (~2 MB). A single `"use client"` component importing anything from that module pulls the whole brand set into the browser bundle — first-load JS went to **2.26 MB** exactly this way. Generic glyphs therefore live in `src/lib/glyphs.ts`, which has no `simple-icons` import; **client components must import glyphs from `@/lib/glyphs`, never `@/lib/icons`.** Re-check `pnpm build` output after any new client component.

Single test:
```bash
pnpm vitest run tests/unit/motion-tokens.test.ts -t "matches the TS mirror"
```
```bash
pnpm exec playwright test tests/e2e/palette.spec.ts --project=chromium-desktop
```

Playwright defines six projects (chromium/webkit desktop, mobile-safari, mobile-chrome, `reduced-motion`, `no-js`); `--project=` is usually needed to keep runs fast. E2E targets `process.env.BASE_URL ?? "http://localhost:3000"`.

## Architecture

Static-first, no application server: prerendered Next.js 15 (App Router, React 19, TS strict) on Vercel's edge, plus three narrow serverless functions. No database, no sessions, no cookies. Anything computable at build time is computed at build time.

- **Content is files, not a database.** `content/*.ts` (profile, skills, experience, education, certifications, leadership, site) + `content/projects/*.mdx`. Velite compiles and Zod-validates them at build → zero runtime cost. Velite also validates cross-references (e.g. every `usedIn` slug in `skills.ts` must resolve to a project).
- **Rendering mode is per-route** (`docs/01` §3): `/` is SSG + PPR — a static shell with the GitHub activity panel streamed into a **fixed-height reserved slot**; `/projects/[slug]` is SSG via `generateStaticParams()`; `/og/[...slug]` is Edge `ImageResponse`.
- **Three endpoints** under `/api/v1/`: `github/stats` (Node; 3-tier cache + build-time `public/data/github-snapshot.json` fallback so the graph never renders empty), `contact` (Node; 4 abuse layers), `vitals` (Edge; RUM ingest). Contracts in `docs/08`.
- **Every API response uses one envelope** (`docs/09`): `{ data, meta }` or `{ error, meta }` — mutually exclusive, `meta` always present, built via `ok()`/`fail()` in `src/lib/http/envelope.ts`.

### The dependency law

Ten modules (`docs/04` §1), grouped by architectural role — `src/` folders mirror the module map exactly, so an import path *is* a boundary assertion. Enforced by `eslint-plugin-boundaries` + `no-restricted-imports`; violations fail CI.

| Rule | Why |
| --- | --- |
| `components/ui/` imports nothing from `features/`, `content/`, `server/` | The design system must stay extractable as a package |
| `src/content/` imports no React | Content is data — consumed by the search-index generator, sitemap, and OG route |
| `src/server/**` is `server-only` (first line of every file) | Importing it from a client component becomes a build error, not a runtime leak |
| Feature components reach the contact service **only over HTTP** | The form is a client island |

Allowed edges: `ui → ui, motion, lib` · `motion → lib` · `features → ui, motion, lib, content` · `app → everything` · `content → lib` · `server → lib, server`.

## Non-negotiables

These are quality gates, not preferences — CI fails on them, and they are the reason the site exists.

- **Zero hard-coded colors, spacing values, or durations in any component.** Tokens live in `src/styles/tokens.css` (`@theme` primitives) and `themes.css` (semantic `:root` / `[data-theme="dark"]` — see Palette below, light is the default). `src/lib/motion.ts` is the TS mirror of the motion tokens, kept honest by a unit test that parses `tokens.css`.
- **Animate only `transform`, `opacity`, `filter`.** Never `width`, `height`, `top`, `left`, `margin`. Layout-affecting motion goes through FLIP or the View Transitions API. Max 12 elements animating at once; signature easing `cubic-bezier(0.16, 1, 0.30, 1)`.
- **`prefers-reduced-motion` means a smaller vocabulary, not zero feedback** — fade only, 140 ms, counters render final values immediately. Nothing may be left stuck at `opacity: 0`.
- **Every Suspense fallback / skeleton renders at its resolved content's exact dimensions.** CLS budget is 0.02.
- **No number without stated provenance.** The `Metric` schema requires a `context` field ("Measured across a 1,900-frame benchmark"), so this is enforced by the content schema, not by review.
- **Budgets:** Lighthouse ≥95/95/95 + SEO 100 · LCP ≤1.6 s · INP ≤100 ms · first-load JS ≤80 KB on `/`, ≤70 KB on a case study · zero axe violations on all routes × both themes · contrast floor 4.5:1.
- **No component library.** shadcn/ui, MUI, Chakra, DaisyUI are all forbidden — a recognizable library signature defeats the point. Every component is custom.
- **No theme flash.** A ~380 B blocking inline script in `<head>` resolves `localStorage` → `prefers-color-scheme` and writes `data-theme` + `color-scheme` on `<html>` before first paint. Light is the default, so the script writes `dark` only.
- **Works with JS disabled**: all content readable, all links functional. A `no-js` Playwright project asserts it.
- The **⌘K palette is never the only path to anything** — every action in it also exists as a normal link or button.

## Palette — supersedes docs/02 §2

**Decided 2026-08-19, by the owner.** The site is **light-first: warm cream canvas with an orange accent**, matching the visual register of `aditya-gupta.com.np`. This **overrides the dark-first near-neutral + cyan-teal palette in `docs/02`**; every other part of that document (type scale, spacing, elevation, motion system, component inventory, a11y rules) still stands. The owner was told the cyan was chosen to evoke HUD overlays / vision pipelines and that a close visual match reads as derivative; they chose the reference match anyway. Do not re-open the question.

Light is the default theme (`:root`); dark is the remap (`[data-theme="dark"]`), the reverse of what `docs/02` describes. Solved values, all verified against the 4.5:1 text / 3:1 non-text floor:

```css
:root{ color-scheme:light;
  --bg:oklch(0.985 0.006 85);          --surface:oklch(1 0 0);
  --surface-raised:oklch(0.972 0.008 85);
  --fg:oklch(0.220 0.010 60);          --fg-secondary:oklch(0.400 0.012 60);
  --fg-muted:oklch(0.520 0.012 60);    --fg-subtle:oklch(0.558 0.012 60);
  --border:oklch(0.895 0.008 85);      --border-strong:oklch(0.800 0.010 85);
  --border-input:oklch(0.658 0.010 60);
  --accent:oklch(0.674 0.170 45);      /* fills/graphics only — 3.03:1 */
  --accent-text:oklch(0.572 0.160 42); /* accent AS TEXT — 4.55:1 */
  --accent-hover:oklch(0.574 0.175 45);
  --accent-fg:oklch(0.220 0.010 60);   /* text ON an accent fill — 5.61:1 */
}
:root[data-theme="dark"]{ color-scheme:dark;
  --bg:oklch(0.165 0.008 60);          --surface:oklch(0.195 0.009 60);
  --surface-raised:oklch(0.225 0.010 60);
  --fg:oklch(0.965 0.004 85);          --fg-secondary:oklch(0.820 0.008 85);
  --fg-muted:oklch(0.690 0.010 60);    --fg-subtle:oklch(0.620 0.010 60);
  --border:oklch(0.300 0.010 60);      --border-strong:oklch(0.380 0.012 60);
  --accent:oklch(0.750 0.150 50);      /* 8.28:1 — safe as text and as fill */
}
```

**`--accent` and `--accent-text` are not interchangeable in light mode.** The bright orange clears 3:1 (fills, icons, timeline nodes, the dot after the name) but fails as text at 2.96:1. Eyebrows, links, and the mailto use `--accent-text`. In dark mode both point at the same value.

`--border` is deliberately low-contrast (1.79:1) — it separates surfaces and is not an essential boundary. Form inputs use `--border-input`, which does clear 3:1 per WCAG 1.4.11.

Decorative-but-still-real: the canvas carries a 64 px graph-paper lattice (two `linear-gradient`s, zero requests), not the dot lattice `docs/02` specifies.

## Hero — no stat rail

**Decided 2026-08-19, by the owner.** The hero has **no 4-stat rail**. `docs/02` and `docs/BUILD_PROMPT.md` both specify one (20 Hz / 97.9% / 7.9 ms / 8.4 GPA under the CTAs) — it is removed. The hero ends at the CTA row and flows into `02 / Selected Work`.

The numbers are not lost: 97.9% / 20 Hz / 7.9 ms live in the featured project card's metric column, and GPA 8.4 lives in the experience timeline. P2 ("the measurement is the message") is still satisfied on the home page, just lower down.

## Home section 02 — "Projects", cards link to GitHub

Renamed from `Selected Work` (as written in `docs/02` and `BUILD_PROMPT.md`) to **`02 / Projects`**, on the owner's request. The nav item stays `Work 03`.

**Each card is an `<a>` to its GitHub repository** (`target="_blank" rel="noopener noreferrer"`), not to an internal `/projects/[slug]` route. This is a deliberate owner decision and it has a consequence worth knowing: the spec's case-study subsystem — the six-section template, sticky TOC rail with scroll-spy, reading-progress bar, per-route OG images, the shared-element `layoutId` morph — all exist to serve internal routes that now have no entry point from the home page. Either those routes get linked from somewhere else, or that subsystem is dead weight. Raise it before building `docs/03`'s case-study machinery.

Only one repo URL is known (`advanced-lane-follower`, from `docs/06` §7). The other three point at `github.com/Rishiey-txt?tab=repositories` as a placeholder — **replace them before launch.**

Layout is **1 featured card spanning full width + the other three in a 3-column row** — not the 2-column grid the spec describes, which left an orphan card and a hole beside it. Cards are flex columns with `margin-top:auto` on the tag list so tag rows bottom-align across differing description lengths, and the `↗` glyph sits top-right (clear of the tags) rather than bottom-right. Below 900px everything collapses to one column.

## Case study page

Built as `docs/_mockup-case-study.html` (Advanced Lane Follower). Layout follows `docs/03`: prose column + sticky rail carrying TOC, stack list, and repo button; reading-progress bar in the nav; the six fixed `01–06` headings.

**Scroll-spy must not use a narrow-band IntersectionObserver.** A band like `rootMargin:"-110px 0px -65%"` goes stale whenever a section is taller than the band — it scrolls out without any entry firing, and the TOC keeps highlighting the previous section. Derive the active section from scroll position instead (last section whose `top <= 140`), plus an explicit bottom-of-document case so the final section can become active at all.

Sections a reader must write are marked with a `.need` block ("NEEDS YOUR INPUT") — a visible dashed panel, never invented prose. **Do not fabricate technical narrative for these projects.** Metrics, stack, and period are real; the problem/constraints/decisions narrative is the owner's to supply.

Home cards use a **hybrid link**: the title is an `<a>` to the case study with a stretched `::after` making the whole card clickable, and a separate GitHub icon button sits top-right at a higher `z-index` for the repo. This resolves the earlier all-or-nothing choice between writeup and repo.

## Two bugs that will recur — read before touching layout or motion

**1. `Effects` must re-run on route change.** It lives in the root layout, so it does *not* remount on client-side navigation. Its `useEffect` has `[pathname]` as its dependency for exactly this reason: without it, the IntersectionObservers stay bound to the previous route's DOM, and every `.rv` element on the newly-rendered page is left stuck at `opacity: 0`. The user hit this returning from a case study — the whole page appeared blank except the hero and contact, which are the only sections without `.rv`. Same applies to the card spotlight and magnetic CTA listeners. **Never change that dependency array to `[]`.**

**2. Grid tracks need `minmax(0, …)`, never a bare `1fr`.** A `1fr` track carries an implicit `min-width: auto`, so a wide child (the stats grid, a long unbreakable token) pushes the track past its container and the page scrolls horizontally. This shipped in the case-study mobile override and caused overflow at 768px. Every track in `globals.css` and `case-study.css` is now `minmax(0, …)`; keep it that way.

## Effects

Deliberately chosen to be *the owner's*, not generic motion:

- **Hero canvas (`#pp`)** — a live pure-pursuit controller tracing a lane centreline, with its lookahead vector, lookahead radius, and follower point drawn behind the name. It is the same algorithm as the featured project, which makes it the one flourish nobody can copy. Pauses via IntersectionObserver when off-screen; removed entirely under reduced motion.
- **Scroll reveals** — `.rv` elements, 14px rise + fade, `once` (unobserved after firing), 55ms stagger capped at 5 steps.
- **Count-up** — cubic ease-out over 1100ms on `[data-count]`, final unit rendered from frame one so the box never resizes. Skipped entirely under reduced motion (final value rendered immediately).
- **Magnetic primary CTAs** — pointer-tracked translate, 0.18/0.28 damping.
- **Cursor spotlight on cards** — `--mx`/`--my` custom properties feeding a radial gradient at 14% accent.

**No-JS guard:** the hidden state for reveals is scoped to `.js` on `<html>`, added by script before anything else. With JS disabled nothing is stuck at `opacity: 0` — which the spec's `no-js` Playwright project asserts.

## Responsive

Breakpoints: **900px** (nav links → mobile sheet, project grid → 1 column, featured card → stacked), **700px** (contact details stack), **560px** (brand shrinks, `Connect` pill hidden — it lives in the sheet instead).

**Mobile sheet** (`#sheet`): full-screen panel, 75px tap targets, staggered entry. Wired for `aria-expanded`/`aria-controls`, Escape to close, Tab cycling between the trigger and the links, `body.locked` scroll lock, focus moved to the first link on open and returned to the trigger on close, and auto-close when crossing back above 901px. Before this existed there was **no navigation at all** below 900px.

Verified on the running site with no horizontal scroll and no sub-24px tap targets at 320, 375, 768, and 945px, on both the home page and a case study.

On the case study, `.rail` gets `order: -1` below 900px — DOM order places it after the article, which would otherwise bury the table of contents at the bottom of the page. Its stack list and repo button are hidden there, since both already appear in the masthead and the card. The 320px case was a real failure twice: first the email, then the `Connect` pill overflowing the header — re-check it after any header or hero change, since it is the width the spec commits to.

## Theme transition

Circular clip-path reveal expanding from the toggle's own centre, per `docs/02`: `startViewTransition()` + `element.animate()` on `::view-transition-new(root)`, radius `Math.hypot` to the farthest corner, 560ms on the signature easing. `::view-transition-old/new` get `animation:none` so only the clip drives it.

Two fallbacks: browsers without View Transitions get a `.theming` class for 320ms that cross-fades every colour property; reduced motion takes that same path. Never leave the theme swap as an untransitioned snap.

## Cursors

No cursor overrides except `pointer` on `<button>` elements, which need it. `.chip` previously forced `cursor:default` — removed. Anchors are already `pointer` natively; do not re-declare it.

## Navigation and CTAs

Nav is five items, each anchored to a real section: `Home 01 → #top`, `Projects 02 → #work`, `Stack 03 → #stack`, `Experience 04 → #experience`, `Contact 05 → #contact`. `About` was dropped when no About section existed, then **reinstated as `02`** on 2026-08-19 once the owner supplied copy.

Sections carry `scroll-margin-top: 104px` so anchored jumps clear the sticky nav (the same failure as commit `8657c4a`).

Hero CTAs: `View Work → #work`, `Résumé ↓` opens the PDF in a new tab, `GitHub ↗ → github.com/Rishiey-txt`. Header `Connect ↗ → #contact`.

**Résumé asset:** `Maharishi_M_SDE1_Resume_v3.pdf` in the repo root (118 KB, untracked). In the real build it belongs at `public/resume/` and is linked by path. The mockup additionally embeds it as base64 and swaps in a blob URL at runtime, purely so the button works when the file is viewed outside its directory — that is mockup-only scaffolding, not a pattern to carry into the build.

## Contact — the email

The address is **not display type**. It renders as a pill: Lucide `mail` icon in `--accent-text`, address at `clamp(1rem, .86rem + .55vw, 1.35rem)` weight 600 in `--fg`, beside a dashed **Copy** button that swaps to a check icon and "Copied" for 1.8s (falling back to `mailto:` if the clipboard API is unavailable).

It was previously 40px bold orange with `-0.035em` headline tracking, which read as cramped and shouty on an address, and overflowed the viewport at 320px. `.mailrow` uses `align-items:stretch` so the pill and Copy button match height when they share a row.

## Content rule: no GPA

**Never display GPA anywhere on the site.** Removed from the education timeline entry on the owner's instruction. `docs/README.md`, `docs/02`, `docs/06`, and `BUILD_PROMPT.md` all cite "GPA 8.4/10" (including as a hero stat) — every one of those is superseded. The education entry shows degree, institution, and dates only.

## Contact — socials

Contact section is: large `mailto` link, then pill links for **GitHub, LinkedIn, Instagram, X**, then location. Each pill shows **icon + platform name only** — no handle, no URL text (owner's call). Destinations: `github.com/Rishiey-txt`, `linkedin.com/in/maharishi2006`, `instagram.com/rishiii07_`, `x.com/Rishiiiey`. The owner removed the availability line ("Open to SDE-1 roles · Graduating May 2029") — do not reintroduce it.

**LinkedIn's glyph is hand-authored, not from `simple-icons`** — LinkedIn had it removed from the set over trademark, and Lucide dropped brand icons entirely. The path lives inline as `LINKEDIN_PATH`. Any icon-set upgrade will not restore it; keep the hand-authored symbol.

Social icons are monochrome in both themes (`currentColor`, accent on hover) — the brand-in-light rule applies to stack chips only, since these sit inline with text links.

## Emphasis: robotics / CV / AI lead

Owner asked (2026-08-19) for more weight on robotics, computer vision, and AI. Applied throughout — keep this ordering when editing:

- **Hero specialties:** `Computer Vision · Robotics · AI/ML · Backend` (backend moved last).
- **Tagline** leads with pipelines, not APIs: "building real-time computer-vision and robotics pipelines, AI systems, and the REST APIs behind them".
- **Stack categories reordered and renamed** — `Robotics & Computer Vision` → `AI & Machine Learning` → `Backend & APIs` → `Languages` → `Tooling` → `Concepts`. The old flat `Languages / Frameworks / Tools / Concepts` split buried ROS 2, YOLO and OpenCV inside a generic "Frameworks" row.
- **About fact rail** gained a `Focus` row (Computer vision · Robotics · AI/ML), and `Works in` became `Python · C++ · ROS 2 · OpenCV · FastAPI`.

Everything added is real: CrewAI comes from the certification, LLMs/NLP/Vector Databases from the Call Center project, Label Studio and Colab from the rover pipeline. **Do not pad these categories with technologies the owner has not used** — an inflated stack is the fastest way to lose the credibility the measured metrics buy.

## About section

Home section `02 / About`, added 2026-08-19 from copy the owner wrote themselves. **Keep their voice** — first person, plainspoken, specific ("optimising a lane-tracking system to run under 8 milliseconds", "debugging coordinate drift in a navigation stack"). Do not rewrite it into third-person marketing prose, and do not add claims they did not make.

Layout: lead sentence at `clamp(1.15rem, 1rem + .7vw, 1.5rem)` capped at 26ch, two body paragraphs at 64ch, and a `Currently / Studying / Based in / Works in` fact rail on a left border. Rail moves below the prose in two columns under 900px, one column under 520px.

`About` is back in the nav as `02`, so the whole site renumbers: Home 01 · About 02 · Projects 03 · Stack 04 · Experience 05 · Contact 06. Section eyebrows match.

## Hero copy

Specialties line reads **`Backend · AI/ML · Computer Vision · Robotics`** — AI/ML added on 2026-08-19 at the owner's request (justified by the LLM/NLP, YOLO, Ollama and CrewAI work). Wraps to two lines below ~430px, which is fine.

## Hero avatar

The owner's headshot sits inline in the `<h1>`, immediately after the name, as a round bubble sized `0.78em` so it scales with the display type. Source: `IMG_20260730_224344.png` in the repo root — 1252×1252, 1.8 MB PNG, **untracked and unoptimized**. For the real build it goes to `public/images/avatar.*` as AVIF + WebP via `next/image` with explicit `width`/`height` (never a data URI — that was a mockup-only convenience) and `priority`, since it is above the fold and adjacent to the LCP element.

`alt="Maharishi M"` — it is the person the page is about, not decoration. Sized `1.12em` after two rounds of owner feedback.

## Tech logos (stack chips)

Logos come from the `simple-icons` npm package, inlined as an SVG `<symbol>` sprite at build time — import only the icons named in `content/skills.ts`, reference with `<use href="#i-slug">`. Zero requests, zero runtime JS, the chip stays a server component. Icons are CC0; trademarks remain their owners'.

**The rule: brand color on the light canvas, monochrome in dark.** Each chip carries its hex as an inline custom property (`style="--brand:#3776AB"`); light mode reads it, dark mode ignores it so logos inherit `currentColor` and take `--accent` on hover. Two CSS rules, one sprite, both themes.

Dark mode *must* stay monochrome — GitHub `#181717`, Express `#0A0A0A`, Next.js and Ollama `#000000`, Railway `#0B0D0E` are invisible on a dark canvas.

Four brand hexes are too light for a white chip surface and are darkened along their own hue to clear 3:1 — **JavaScript** `#F7DF1E → #A39314`, **React** `#61DAFB → #469DB5`, **Google Colab** `#F9AB00 → #C28500`, **Postman** `#FF6C37 → #F56835`. Keep this override map next to the icon map; re-run the check when adding a logo.

**Icon selection is a four-way rule, not two:**
1. **Brand logo** where `simple-icons` has one.
2. **Generic Lucide glyph** for generic *technologies* with no brand — SQL and DBMS use `database`, Vector Databases uses `layers`, REST APIs `webhook`, Multithreading `cpu`, Serial/Embedded `cable`. These render stroked (`fill:none;stroke:currentColor`) and stay neutral (`--fg-muted`) in both themes, so they read as a different class of thing than a brand mark.
3. **Typography** for abstract *concepts* — OOP, DSA, System Design.
4. **Dashed chip + two-letter initials** for *branded products* with no available logo (Label Studio). A generic glyph here would misrepresent a specific product.

Original two-way phrasing, kept for context: 21 of 33 stack items have an icon, and the twelve without are almost all concepts (SQL, REST APIs, Multithreading, Vector Databases, OOP, DSA, System Design…). Never substitute a generic glyph — the Concepts row stays mono-typographic so the absence reads as a decision. Logo-less chips in the other rows use a dashed border and two-letter mono initials.

Chips are decoration layered on the spec's real mechanic, not a replacement for it: hovering a skill still dims the project cards that don't use it, and the tooltip carries `used in N projects` from `usedIn` in `content/skills.ts`.

Working mockup of all of the above: `docs/_mockup-home.html` (gitignored, open it in a browser).

## Gotcha: `clamp()` needs whitespace around `+`

`clamp(2.8rem,1rem+7.2vw,6.5rem)` is **invalid** and is silently dropped by every browser — inside a math function, `+7.2vw` lexes as a signed number, not an addition. The element then falls back to its default size with no console error and no visual clue beyond "the type looks small". This bit the mockup: every heading and the hero rendered at browser defaults (h1 at 32px instead of 84px) through several rounds of review.

Write `clamp(2.8rem, 1rem + 7.2vw, 6.5rem)`. `-` needs the same treatment; `*` and `/` do not. Worth a Stylelint rule when the real CSS lands.

## Conventions

- Files `kebab-case.tsx`; exports `PascalCase` and **named** — default exports only in `app/` route files, which require them.
- Hooks: `use-reveal.ts` → `useReveal`. Zod: `ContactSchema` + inferred `ContactInput`. CSS custom props: `--<category>-<name>`.
- Tests: `*.test.ts(x)` for unit/integration (Vitest), `*.spec.ts` for E2E (Playwright).
- Content filenames match the URL slug: `content/projects/advanced-lane-follower.mdx` → `/projects/advanced-lane-follower`.
- Path aliases: `@/*` → `src/*`, plus `@/ui`, `@/motion`, `@/features/*`, `@/lib/*`, `@/server/*`, `@/content`, and `#velite` → `.velite`. TS is strict with `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`.
- **All four case studies use the same six fixed `##` headings** — `01 / Problem`, `02 / Constraints`, `03 / Architecture`, `04 / Key Decisions`, `05 / Measured Outcome`, `06 / What I'd Improve Next`. The TOC rail, reading-progress bar, and OG generation assume that structure.
- Formatting/date/number output uses a fixed locale via `src/lib/format.ts` — locale-dependent output causes hydration drift.

## The maintainability test

Adding a fifth project must be **content-only**: one new `.mdx` file (+ `usedIn` entries in `skills.ts`), zero component edits. The card, static route, sitemap entry, OG image, JSON-LD, ⌘K index entry, related-project links, and skill cross-highlight all follow automatically. If a content addition ever requires touching a component, that is a bug in the Content Layer — fix the layer, not the symptom.

## Secrets

`.env.local` is gitignored; `.env.example` documents the shape (`docs/06` §8). Server-only: `GITHUB_TOKEN` (fine-grained PAT, `public_repo:read` only), `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `UPSTASH_*`, `RATE_LIMIT_SALT`. Browser-exposed vars must start `NEXT_PUBLIC_`. `CONTACT_FROM_EMAIL` is a constant (`onboarding@resend.dev` — no custom sending domain is verifiable), never user-supplied. CI greps `.next/static/` for secret-shaped strings and fails the build on a hit.
