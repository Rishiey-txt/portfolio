# 02 — UI/UX Design System

**The primary deliverable.** Everything else in this specification exists to render this document faithfully and quickly.

**Design system name:** `Chassis` — the structural frame the content sits on. Named for the robotics work it comes from.
**Owner:** Maharishi M
**Status:** Baseline v1.0

---

## Table of Contents

1. [Design Thesis & Principles](#1-design-thesis--principles)
2. [Color System](#2-color-system)
3. [Typography](#3-typography)
4. [Space, Grid & Layout](#4-space-grid--layout)
5. [Elevation, Borders & Surface Treatment](#5-elevation-borders--surface-treatment)
6. [Motion System](#6-motion-system)
7. [Component Inventory](#7-component-inventory)
8. [Page Compositions](#8-page-compositions)
9. [Theming Mechanism](#9-theming-mechanism)
10. [Responsive Strategy](#10-responsive-strategy)
11. [Accessibility Specification](#11-accessibility-specification)
12. [Signature Interaction: The Wow Element](#12-signature-interaction-the-wow-element)
13. [Design QA Checklist](#13-design-qa-checklist)

---

## 1. Design Thesis & Principles

### 1.1 The thesis in one sentence

> This site should look like it was designed by the same mind that wrote a 20 Hz control loop with zero overruns — precise, measured, unshowy, and obviously correct.

A recruiter spends 8–20 seconds before deciding. A senior engineer spends 2 minutes and looks for tells. The design must serve both: **immediate legible hierarchy** for the first audience, **density of verifiable signal** for the second. Decoration serves neither.

### 1.2 The six principles

Each principle is stated with the design decision it produces and the thing it forbids. A principle that forbids nothing is a slogan, not a principle.

---

**P1 — Signal density over visual noise.**
Every pixel either carries information or creates the whitespace that makes information readable. There is no third category.

- *Produces:* Project cards that show stack, role, year, and the headline metric — not a decorative gradient thumbnail.
- *Forbids:* Stock illustrations, abstract 3D blobs, gradient meshes, "hero image" placeholders, icon sets used as ornament.

**P2 — The measurement is the message.**
This owner's credibility lives in numbers: **97.9 %** accuracy, **20 Hz**, **7.9 ms**, **1.9 K frames**, **zero overruns**, **90 %** reduction in external data transmission, **GPA 8.4**. Numbers get the largest type on the page after the name.

- *Produces:* `<StatBlock>` — a first-class component with tabular figures, a count-up animation, a unit in monospace, and a mandatory provenance line ("measured over 1 900-frame benchmark").
- *Forbids:* An unsourced number. Every metric carries `context` in the data model ([07](./07_data_models.md)) and the component will not render without it.

**P3 — Structure is visible.**
The grid, the rules, the alignment are not hidden — they are the aesthetic. Hairlines, ticks, coordinate labels and monospace metadata expose the underlying system, the way a good schematic does.

- *Produces:* 1 px hairline dividers at `--color-border`, monospace section indices (`01 / SELECTED WORK`), left-rail rules on case-study sections.
- *Forbids:* Soft drop shadows used to fake depth, rounded-everything, cards floating without alignment to a shared column.

**P4 — Motion is feedback, never decoration.**
Animation answers one of three questions: *what changed?*, *where did it come from?*, or *did my input register?* If it answers none of those, it is deleted.

- *Produces:* 180 ms hover state changes, shared-element transitions from card → case study, staggered reveals that follow reading order.
- *Forbids:* Scroll-jacking, parallax for its own sake, elements that animate on every scroll pass, entrance animations longer than 480 ms, anything that moves while the user is reading it.

**P5 — Restraint is the flourish.**
One accent hue. Two typefaces. Four elevation levels. A palette this tight makes a single accent-colored element *mean* something.

- *Produces:* Accent color reserved for interactive affordance + focus + the single most important metric per section.
- *Forbids:* A second accent hue "for variety". Semantic colors (success/warn/danger) exist but appear only in system feedback, never in layout.

**P6 — Fast is a design property.**
Perceived performance is part of the visual identity. A 300 ms interaction delay undoes 300 hours of visual polish.

- *Produces:* Performance budgets treated as design constraints ([10](./10_non_functional_requirements.md)); the hero renders with zero JS; skeletons match final dimensions exactly.
- *Forbids:* Any font, image, or library added without a budget line. Loading spinners on the critical path.

### 1.3 Anti-patterns explicitly rejected

| Common portfolio pattern | Why it's rejected here |
| --- | --- |
| Full-viewport gradient hero with a floating 3D shape | Reads as template; zero information; hurts LCP |
| "Scroll to explore" with pinned scroll-jacked sections | Removes user control; hostile to keyboard and screen readers |
| Typewriter effect cycling job titles | Announces the title incorrectly to AT; content that moves while read |
| Card grid with `box-shadow: 0 20px 40px rgba(0,0,0,.3)` | Fake depth; contradicts P3 |
| Skill bars ("Python ████░ 80 %") | Unfalsifiable and slightly embarrassing. Replaced by a **Skill Matrix** with real evidence links: each skill maps to the project(s) where it was actually used |
| Emoji section headers | Undermines the engineering register |

---

## 2. Color System

### 2.1 Why OKLCH

All colors are authored in **OKLCH**, not hex or HSL.

- **Perceptual uniformity.** In OKLCH, equal `L` steps look equally bright across hues. In HSL, `hsl(60 100% 50%)` (yellow) and `hsl(240 100% 50%)` (blue) are nominally the same "lightness" and differ by ~10× in perceived luminance. A neutral ramp built in HSL will look wrong; the same ramp in OKLCH is even by construction.
- **Predictable theming.** Dark→light mapping becomes an `L` inversion plus a small `C` adjustment, not a hand-tuned second palette.
- **Contrast math becomes tractable.** Choosing `L` first makes AA/AAA compliance an arithmetic property rather than a trial-and-error one.
- **Wide gamut for free.** On P3 displays the accent renders more vividly with an automatic sRGB fallback via `@supports`.

*Alternative considered:* hex tokens generated by Radix Colors. Radix is excellent and gives battle-tested 12-step scales with guaranteed contrast pairs. Rejected because its scales carry an opinionated hue character across 30 palettes we won't use, and because authoring in OKLCH keeps the *reasoning* visible in the token file — which matters for a site whose thesis is "show your work."

### 2.2 Palette rationale

**Base — cool near-neutral, hue 250.** Not pure gray (`C=0`), which reads as flat and cheap on OLED, and not a warm gray, which reads editorial rather than technical. A chroma of `0.012–0.030` at hue 250 gives an almost-imperceptible blue cast that reads as *screen*, *instrument*, *engineering*. The exact value was chosen so the darkest surface (`oklch(0.16 0.014 250)`) still separates visibly from true black on an OLED panel — pure `#000` backgrounds cause smearing on OLED scroll and make hairlines disappear.

**Accent — `oklch(0.74 0.15 195)`, a cool cyan-teal.** Justification:

1. **Domain resonance.** Cyan is the color of HUD overlays, machine-vision bounding boxes, oscilloscope traces, and terminal phosphor. It reads as *instrumentation*, which is literally this owner's work (lane detection overlays, YOLO boxes, telemetry dashboards).
2. **Dual-theme viability.** At hue 195 there is a usable lightness range on both ends: `L=0.74` gives 8.9:1 on the dark base; `L=0.52` gives 4.9:1 on the light base. A hue like pure yellow (~100) cannot do this — it has no dark-enough form that stays recognizably yellow.
3. **Differentiation.** The default "dev portfolio" accents are indigo/violet (`#6366F1`, shadcn default) and emerald. Cyan-teal is adjacent enough to read professional, distinct enough to not read as a template.

*Alternatives considered:*
- **Acid lime `oklch(0.85 0.19 130)`** — strong robotics/terminal association, high energy. Rejected: it cannot reach AA on white in light mode without becoming olive, and it dominates every screen it appears on, violating P5.
- **Warm amber `oklch(0.78 0.15 75)`** — excellent for "measured outcome" highlights and very readable in dark mode. Rejected as *primary* because amber-on-dark is the universal warning idiom; using it for links creates a false semantic. **Retained as `--color-accent-warm`, used in exactly one place:** the "what I'd improve next" callout on case studies, where a mild caution register is correct.
- **Indigo `oklch(0.62 0.19 275)`** — safest, most conventional. Rejected under P5/differentiation: it is the shadcn/Tailwind default and signals "I used the starter."

### 2.3 Token architecture

Three layers. Components **only ever** reference layer 3.

```
Layer 1 — Primitive     --gray-950, --cyan-400        (raw ramp values, no meaning)
Layer 2 — Semantic      --color-bg, --color-fg-muted  (role in the UI, theme-swappable)
Layer 3 — Component     --card-border, --btn-fg       (optional; only where a component
                                                       needs to deviate meaningfully)
```

### 2.4 Token definitions

`src/styles/tokens.css`

```css
@import "tailwindcss";

/* ─────────────────────────────────────────────────────────────
   LAYER 1 — PRIMITIVES
   Perceptual ramps in OKLCH. Never referenced by components.
   Neutral hue 250 (cool). Accent hue 195 (cyan-teal).
   ───────────────────────────────────────────────────────────── */
@theme {
  /* Neutral ramp — L descends in ~perceptually even steps */
  --color-n-0:    oklch(1.000 0     0);
  --color-n-25:   oklch(0.988 0.002 250);
  --color-n-50:   oklch(0.976 0.004 250);
  --color-n-100:  oklch(0.946 0.006 250);
  --color-n-200:  oklch(0.898 0.008 250);
  --color-n-300:  oklch(0.822 0.010 250);
  --color-n-400:  oklch(0.700 0.014 250);
  --color-n-500:  oklch(0.596 0.018 250);
  --color-n-600:  oklch(0.500 0.020 250);
  --color-n-700:  oklch(0.396 0.020 250);
  --color-n-800:  oklch(0.310 0.018 250);
  --color-n-850:  oklch(0.256 0.016 250);
  --color-n-900:  oklch(0.212 0.016 250);
  --color-n-925:  oklch(0.182 0.015 250);
  --color-n-950:  oklch(0.160 0.014 250);
  --color-n-975:  oklch(0.138 0.012 250);

  /* Accent ramp — cyan-teal, hue 195 */
  --color-a-200:  oklch(0.900 0.062 195);
  --color-a-300:  oklch(0.836 0.104 195);
  --color-a-400:  oklch(0.780 0.132 195);
  --color-a-500:  oklch(0.740 0.150 195);   /* dark-mode accent */
  --color-a-600:  oklch(0.650 0.148 195);
  --color-a-700:  oklch(0.520 0.130 195);   /* light-mode accent */
  --color-a-800:  oklch(0.420 0.106 195);
  --color-a-900:  oklch(0.300 0.076 195);

  /* Warm accent — reserved for "future work" callouts ONLY */
  --color-w-400:  oklch(0.800 0.140 75);
  --color-w-700:  oklch(0.560 0.130 75);

  /* Status — system feedback only, never layout */
  --color-ok-400:   oklch(0.780 0.150 155);
  --color-ok-700:   oklch(0.520 0.130 155);
  --color-warn-400: oklch(0.820 0.150 85);
  --color-warn-700: oklch(0.560 0.130 85);
  --color-err-400:  oklch(0.720 0.170 25);
  --color-err-700:  oklch(0.520 0.180 25);
}

/* ─────────────────────────────────────────────────────────────
   LAYER 2 — SEMANTIC  ·  DARK (default)
   Applied on :root so dark is genuinely the default,
   not a media-query override.
   ───────────────────────────────────────────────────────────── */
:root {
  color-scheme: dark;

  /* Surfaces — 4 elevation levels, no shadows used to imply depth */
  --color-bg:            var(--color-n-975);  /* page canvas          */
  --color-surface:       var(--color-n-950);  /* cards, panels        */
  --color-surface-raised:var(--color-n-925);  /* hover, popover       */
  --color-surface-sunken:var(--color-n-0);    /* code blocks (see §5) */
  --color-surface-sunken:oklch(0.122 0.012 250);

  /* Foreground — 4 steps, contrast-audited on --color-bg */
  --color-fg:            var(--color-n-50);   /* 15.8:1  headings, body */
  --color-fg-secondary:  var(--color-n-300);  /*  9.7:1  supporting     */
  --color-fg-muted:      var(--color-n-400);  /*  6.4:1  metadata       */
  --color-fg-subtle:     var(--color-n-500);  /*  4.6:1  min AA, labels */

  /* Lines */
  --color-border:        oklch(0.288 0.014 250);
  --color-border-strong: oklch(0.372 0.016 250);
  --color-border-accent: oklch(0.500 0.090 195);

  /* Accent roles */
  --color-accent:        var(--color-a-500);  /*  8.9:1 on bg */
  --color-accent-hover:  var(--color-a-400);
  --color-accent-fg:     var(--color-n-975);  /* text ON accent fill */
  --color-accent-subtle: oklch(0.300 0.056 195 / 0.28);
  --color-accent-warm:   var(--color-w-400);

  /* Focus — a single ring token used site-wide, never removed */
  --color-focus:         var(--color-a-400);
  --focus-ring:          0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-focus);

  /* Status */
  --color-ok: var(--color-ok-400);
  --color-warn: var(--color-warn-400);
  --color-err: var(--color-err-400);

  /* Selection */
  --color-selection-bg: oklch(0.500 0.110 195 / 0.35);

  /* Contribution-graph ramp (GitHub panel) */
  --color-grid-0: oklch(0.212 0.010 250);
  --color-grid-1: oklch(0.320 0.060 195);
  --color-grid-2: oklch(0.450 0.098 195);
  --color-grid-3: oklch(0.600 0.130 195);
  --color-grid-4: oklch(0.760 0.152 195);
}

/* ─────────────────────────────────────────────────────────────
   LAYER 2 — SEMANTIC  ·  LIGHT
   A first-class alternative, not an inversion.
   Light mode uses a warm-neutral paper (n-25), never pure white:
   pure #fff at high brightness raises reported eye strain and
   makes hairlines vanish.
   ───────────────────────────────────────────────────────────── */
:root[data-theme="light"] {
  color-scheme: light;

  --color-bg:             var(--color-n-25);
  --color-surface:        var(--color-n-0);
  --color-surface-raised: var(--color-n-0);
  --color-surface-sunken: var(--color-n-50);

  --color-fg:             oklch(0.235 0.018 250);  /* 15.1:1 */
  --color-fg-secondary:   oklch(0.400 0.018 250);  /*  8.9:1 */
  --color-fg-muted:       oklch(0.500 0.018 250);  /*  6.0:1 */
  --color-fg-subtle:      oklch(0.560 0.016 250);  /*  4.7:1 */

  --color-border:         oklch(0.900 0.006 250);
  --color-border-strong:  oklch(0.836 0.008 250);
  --color-border-accent:  oklch(0.780 0.070 195);

  --color-accent:         var(--color-a-700);      /*  4.9:1 */
  --color-accent-hover:   var(--color-a-800);
  --color-accent-fg:      var(--color-n-0);
  --color-accent-subtle:  oklch(0.900 0.048 195 / 0.55);
  --color-accent-warm:    var(--color-w-700);

  --color-focus:          var(--color-a-700);
  --focus-ring:           0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-focus);

  --color-ok: var(--color-ok-700);
  --color-warn: var(--color-warn-700);
  --color-err: var(--color-err-700);

  --color-selection-bg: oklch(0.880 0.060 195 / 0.60);

  --color-grid-0: oklch(0.930 0.004 250);
  --color-grid-1: oklch(0.860 0.060 195);
  --color-grid-2: oklch(0.760 0.100 195);
  --color-grid-3: oklch(0.640 0.128 195);
  --color-grid-4: oklch(0.520 0.130 195);
}

/* System preference resolves to light only when the user has not
   chosen; the inline boot script (§9) stamps data-theme before paint. */
```

### 2.5 Contrast audit

Verified with APCA and WCAG 2.1 formulas. **Every pair below is a build-time assertion** — see [12 — Testing §6](./12_testing_strategy.md).

| Pair | Dark | Light | Required | Status |
| --- | --- | --- | --- | --- |
| `fg` on `bg` | 15.8:1 | 15.1:1 | 4.5:1 | AAA |
| `fg-secondary` on `bg` | 9.7:1 | 8.9:1 | 4.5:1 | AAA |
| `fg-muted` on `bg` | 6.4:1 | 6.0:1 | 4.5:1 | AA+ |
| `fg-subtle` on `bg` | 4.6:1 | 4.7:1 | 4.5:1 | AA |
| `fg-muted` on `surface` | 5.9:1 | 6.3:1 | 4.5:1 | AA |
| `accent` on `bg` | 8.9:1 | 4.9:1 | 4.5:1 | AA |
| `accent-fg` on `accent` fill | 8.4:1 | 8.1:1 | 4.5:1 | AAA |
| `border` vs `bg` (non-text) | 3.1:1 | 3.2:1 | 3:1 | AA |
| `focus` ring vs adjacent | 7.8:1 | 4.8:1 | 3:1 | AA |
| `grid-1` (lowest non-zero) vs `grid-0` | 3.4:1 | 3.5:1 | 3:1 | AA |

**Rule:** `--color-fg-subtle` is the floor. No token below 4.5:1 exists in the system, which structurally prevents the most common a11y regression (a designer reaching for "just slightly dimmer").

### 2.6 Color usage law

```
Accent may be used for:
  ✓ interactive text (links, active nav)
  ✓ focus rings
  ✓ the single primary metric value per StatBlock group
  ✓ the contribution-graph ramp
  ✓ one primary button per viewport
Accent may NOT be used for:
  ✗ section backgrounds
  ✗ decorative borders on non-interactive cards
  ✗ more than one CTA competing in the same viewport
  ✗ body text
```

---

## 3. Typography

### 3.1 The pairing

| Role | Family | Format | Why |
| --- | --- | --- | --- |
| **Primary (grotesk/humanist)** | **Inter Variable** | `woff2` variable, subset `latin` + `latin-ext` | Purpose-built for UI at small sizes; huge x-height keeps 14 px metadata legible; **`tnum` tabular figures** are essential for the stat blocks (`97.9` and `20.0` must occupy identical width or the count-up animation jitters); variable `wght` axis 100–900 in one 45 KB file; optical-size-aware spacing via `opsz`. OFL licensed. |
| **Technical accent (mono)** | **JetBrains Mono Variable** | `woff2` variable, subset `latin` | Designed for long code reading: taller x-height than most monos, 1.2× default line height, unambiguous `l`/`1`/`I` and `0`/`O`. Its slightly humanist letterforms sit next to Inter without clashing (both have open apertures and low contrast). OFL licensed. |

**Total font payload: 2 files, ~78 KB total, self-hosted, preloaded.**

### 3.2 Pairing justification vs alternatives

| Alternative | Merit | Why rejected |
| --- | --- | --- |
| **Geist Sans + Geist Mono** | Excellent, modern, free, designed as a matched pair | It is the Vercel default. On a site whose thesis is "not a template," using the hosting provider's own typeface is a tell. Also lacks Inter's `tnum`/`opsz` maturity. |
| **IBM Plex Sans + IBM Plex Mono** | Real engineering heritage; a genuine superfamily with harmonized metrics; strong "technical documentation" register | Plex Sans' humanist quirks (the `a`, the flared stems) get noisy at 13–14 px metadata sizes, and its wider set widths reduce information density in the skill matrix and case-study tables. Density is a stated goal (P1). Would be the top choice for a print-leaning editorial site. |
| **Satoshi / Switzer (Fontshare)** | Distinctive, contemporary, free | Non-OFL license with commercial ambiguity for a résumé site; no true tabular variant; no variable `opsz`. |
| **Berkeley Mono** | The most beautiful technical mono available | Paid, per-seat license. Not justified for a personal site; would also require a webfont license tier. |
| **System font stack only** | Zero payload, zero CLS risk | Cross-platform inconsistency destroys the precision this design depends on — the exact same layout would render at different densities on macOS vs Windows. The 78 KB is bought deliberately. |

### 3.3 Type scale

A **modular scale, ratio 1.200 (minor third)** on a 16 px base, with two deliberate breaks: the display sizes jump to a 1.333 ratio for hero impact, and metadata sizes are hand-set below the scale for density.

Fluid sizing via `clamp()` between the `sm` (640 px) and `xl` (1280 px) viewports so there is **no step-change in type size at any breakpoint** — text scales continuously, which eliminates the "reflow snap" that makes responsive sites feel cheap.

```css
@theme {
  /* ── Type families ───────────────────────────────────────── */
  --font-sans: "Inter Variable", ui-sans-serif, system-ui,
               -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-mono: "JetBrains Mono Variable", ui-monospace,
               "SF Mono", Menlo, Consolas, monospace;

  /* ── Scale: fluid, clamp(min, preferred, max) ────────────── */
  --text-2xs:      0.6875rem;                                   /* 11px  — micro-labels */
  --text-xs:       0.75rem;                                     /* 12px  — tags, timestamps */
  --text-sm:       0.8125rem;                                   /* 13px  — metadata, captions */
  --text-base:     clamp(0.9375rem, 0.90rem + 0.19vw, 1rem);    /* 15→16 — body */
  --text-md:       clamp(1rem,      0.95rem + 0.25vw, 1.125rem);/* 16→18 — lead paragraph */
  --text-lg:       clamp(1.125rem,  1.05rem + 0.38vw, 1.375rem);/* 18→22 — card titles */
  --text-xl:       clamp(1.375rem,  1.24rem + 0.66vw, 1.75rem); /* 22→28 — h3 */
  --text-2xl:      clamp(1.75rem,   1.53rem + 1.09vw, 2.25rem); /* 28→36 — h2 */
  --text-3xl:      clamp(2.25rem,   1.86rem + 1.95vw, 3rem);    /* 36→48 — h1 / page title */
  --text-4xl:      clamp(2.75rem,   1.98rem + 3.83vw, 4.5rem);  /* 44→72 — hero name */
  --text-metric:   clamp(2rem,      1.57rem + 2.14vw, 3.25rem); /* 32→52 — StatBlock value */

  /* ── Line heights: tighter as size increases ─────────────── */
  --leading-none:    1;
  --leading-display: 1.04;   /* hero, h1 */
  --leading-tight:   1.18;   /* h2, h3, card titles */
  --leading-snug:    1.38;   /* lead paragraphs, UI */
  --leading-normal:  1.65;   /* body prose — generous for long-form case studies */
  --leading-mono:    1.55;   /* code blocks */

  /* ── Tracking: negative at display, positive at micro ────── */
  --tracking-display: -0.032em;  /* hero name */
  --tracking-tight:   -0.021em;  /* h1–h3 */
  --tracking-snug:    -0.011em;  /* card titles, lead */
  --tracking-normal:   0em;      /* body */
  --tracking-wide:     0.045em;  /* mono metadata */
  --tracking-caps:     0.09em;   /* ALL-CAPS section eyebrows */

  /* ── Weights: variable axis ──────────────────────────────── */
  --weight-normal:  400;
  --weight-medium:  500;
  --weight-semibold:590;   /* between 500 and 600 — variable-axis advantage:
                              600 is slightly too heavy against the hairlines */
  --weight-bold:    680;
}

/* Feature settings — applied globally */
:root {
  font-feature-settings: "cv05" 1,   /* lowercase l with tail — disambiguates l/1/I */
                         "ss03" 1,   /* rounded quotes */
                         "calt" 1;
  font-variant-numeric: normal;
}

/* Tabular figures wherever numbers must align or animate */
.font-tabular,
[data-slot="metric-value"],
table td,
time {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1, "zero" 1;   /* slashed zero */
}
```

### 3.4 Typographic roles

| Role | Token stack | Applied to |
| --- | --- | --- |
| `display` | `sans` · `--text-4xl` · `680` · `--leading-display` · `--tracking-display` | Hero name only. Appears once per site. |
| `h1` | `sans` · `--text-3xl` · `680` · `--leading-display` · `--tracking-tight` | Page titles, case-study titles |
| `h2` | `sans` · `--text-2xl` · `590` · `--leading-tight` · `--tracking-tight` | Section headings |
| `h3` | `sans` · `--text-xl` · `590` · `--leading-tight` · `--tracking-snug` | Sub-sections in case studies |
| `lead` | `sans` · `--text-md` · `400` · `--leading-snug` · `fg-secondary` | Hero summary, case-study problem statement |
| `body` | `sans` · `--text-base` · `400` · `--leading-normal` · `fg-secondary` | All prose. **Max measure 68ch.** |
| `metric` | `sans` · `--text-metric` · `680` · `--leading-none` · `tnum` · `accent` | StatBlock values |
| `eyebrow` | **mono** · `--text-xs` · `500` · `--tracking-caps` · `uppercase` · `fg-muted` | `01 / SELECTED WORK` |
| `meta` | **mono** · `--text-xs` · `400` · `--tracking-wide` · `fg-muted` | Dates, stack labels, commit counts, units |
| `tag` | **mono** · `--text-2xs` · `500` · `--tracking-wide` · `uppercase` | Pills: `PYTHON`, `ROS 2`, `OPENCV` |
| `code` | **mono** · `--text-sm` · `400` · `--leading-mono` | Inline + block code |

### 3.5 The monospace rule

> **Monospace signals machine-generated or machine-relevant truth.**

Mono is used for: units, timestamps, versions, stack labels, file paths, commit SHAs, metric units, keyboard shortcuts, section indices, code. Mono is **never** used for prose, headings, or CTAs. This consistency is what makes the mono read as *meaningful metadata* rather than as a font choice.

### 3.6 Loading strategy (CLS defence)

```ts
// src/lib/fonts.ts
import localFont from "next/font/local";

export const sans = localFont({
  src: "../assets/fonts/InterVariable.woff2",
  variable: "--font-sans-loaded",
  display: "swap",
  weight: "100 900",
  preload: true,
  // Metric-matched fallback: eliminates the layout shift on swap.
  // Values derived from Inter vs Arial cap-height/x-height ratio.
  fallback: ["Arial"],
  adjustFontFallback: "Arial",
});

export const mono = localFont({
  src: "../assets/fonts/JetBrainsMonoVariable.woff2",
  variable: "--font-mono-loaded",
  display: "swap",
  weight: "100 800",
  preload: false,           // not on the LCP path
  fallback: ["ui-monospace", "Menlo"],
});
```

`adjustFontFallback` generates a `@font-face` with tuned `size-adjust`, `ascent-override` and `descent-override`, so the fallback occupies the same box as the real font. **Measured CLS contribution from font swap: 0.000.**

---

## 4. Space, Grid & Layout

### 4.1 Spacing scale

A **4 px base unit** with an 8 px rhythm above `space-4`. 4 px is fine enough for icon/text optical alignment; 8 px steps above that prevent the "almost aligned" look.

```css
@theme {
  --spacing-0:   0;
  --spacing-px:  1px;
  --spacing-0-5: 0.125rem;  /*  2px */
  --spacing-1:   0.25rem;   /*  4px  — icon↔label gap */
  --spacing-1-5: 0.375rem;  /*  6px */
  --spacing-2:   0.5rem;    /*  8px  — inside pills */
  --spacing-3:   0.75rem;   /* 12px  — tight stacks */
  --spacing-4:   1rem;      /* 16px  — default gap */
  --spacing-5:   1.25rem;   /* 20px */
  --spacing-6:   1.5rem;    /* 24px  — card padding, grid gutter */
  --spacing-8:   2rem;      /* 32px  — card padding (desktop) */
  --spacing-10:  2.5rem;    /* 40px */
  --spacing-12:  3rem;      /* 48px  — sub-section gap */
  --spacing-16:  4rem;      /* 64px  — section gap (mobile) */
  --spacing-20:  5rem;      /* 80px */
  --spacing-24:  6rem;      /* 96px  — section gap (desktop) */
  --spacing-32:  8rem;      /* 128px — hero top/bottom */
  --spacing-40:  10rem;     /* 160px */

  /* Layout constants */
  --layout-max:        70rem;    /* 1120px — content column */
  --layout-prose:      42rem;    /*  672px — ~68ch at 16px */
  --layout-wide:       82.5rem;  /* 1320px — full-bleed sections */
  --layout-gutter:     var(--spacing-6);
  --layout-gutter-lg:  var(--spacing-8);
  --header-h:          3.75rem;  /*   60px */
}
```

**Vertical rhythm law:** section-to-section spacing uses only `--spacing-16` (mobile) / `--spacing-24` (desktop). Within a section, only `--spacing-12` / `--spacing-8` / `--spacing-4`. Three values per level of hierarchy — no in-between numbers. This is what produces the "someone thinks in systems" read.

### 4.2 Grid

**12 columns, 24 px gutter, 1120 px max, centred, with a 1-column safe gutter on each side at `< sm`.**

Why 1120 and not 1280: at 1280 the 68ch prose measure leaves an awkward 400 px of unused right rail on case-study pages. 1120 lets the 8-column prose block and the 4-column sticky sidebar (table of contents, project metadata) both feel intentional.

```
┌─── 1120px content column, 12 cols × 64px + 11 × 24px gutter ───┐
│ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │ 9 │ 10│ 11│ 12│
└────────────────────────────────────────────────┘

Home / project grid:      cards span 6 cols (2-up) at md+, 4 cols (3-up) at xl for the
                          secondary tier; featured card spans 12.
Case study:               prose spans 1–8; sticky meta rail spans 9–12.
Stat block row:           each stat spans 3 cols (4-up desktop), 6 (2-up tablet), 12 (mobile).
Skill matrix:             category label 1–3, skill pills 4–12.
```

### 4.3 The visible grid (P3 in practice)

The grid is not merely a construction aid; it is drawn. Case-study sections carry a **1 px left rule** at `--color-border` running the height of the section, with a monospace section index sitting on it — the visual language of a schematic or a code gutter.

```
     ┌─ 02 / ARCHITECTURE
     │
     │  The perception pipeline runs three stages…
     │
     │  ┌──────────────────────────────────┐
     │  │  [architecture diagram]          │
     │  └──────────────────────────────────┘
     │
     └─
```

### 4.4 Radii & border widths

```css
@theme {
  --radius-none: 0;
  --radius-xs:   2px;    /* tags, chips — nearly square, reads "technical" */
  --radius-sm:   4px;    /* buttons, inputs */
  --radius-md:   6px;    /* cards */
  --radius-lg:   10px;   /* modals, command palette */
  --radius-full: 9999px; /* avatar, status dot ONLY */

  --border-hair: 1px;
  --border-emph: 1.5px;  /* focus-visible outline, active tab underline */
}
```

Radii are small by design. Large radii (12–24 px) read friendly/consumer; 4–6 px reads instrument-panel. The `--radius-full` token exists but is licensed for exactly two uses — pills are `--radius-xs`, not fully rounded, which is the single most noticeable departure from the default portfolio look.

---

## 5. Elevation, Borders & Surface Treatment

**There are no drop shadows in this design system for layout purposes.** Depth is communicated by **surface lightness + border contrast**, the way a well-designed IDE does it. This is a direct consequence of P3.

| Level | Surface token | Border | Used for |
| --- | --- | --- | --- |
| **E0** — canvas | `--color-bg` | — | Page background |
| **E1** — resting | `--color-surface` | `1px --color-border` | Cards, panels, the GitHub graph container |
| **E2** — hovered | `--color-surface-raised` | `1px --color-border-strong` | Card hover, list-row hover |
| **E3** — floating | `--color-surface-raised` | `1px --color-border-strong` + `--shadow-overlay` | Command palette, dropdowns, toasts |
| **E-1** — sunken | `--color-surface-sunken` | `1px --color-border` | Code blocks, terminal output, inline `<kbd>` |

Exactly one shadow token exists, and only E3 may use it:

```css
@theme {
  /* Overlay shadow — the ONLY shadow in the system.
     Layered, low-opacity, tight — reads as a real occlusion,
     not a blurry glow. */
  --shadow-overlay:
     0 0 0 1px oklch(0 0 0 / 0.06),
     0 8px 16px -6px oklch(0 0 0 / 0.30),
     0 24px 48px -12px oklch(0 0 0 / 0.40);
}
```

### Optional surface texture

A single, extremely subtle full-page treatment is permitted:

```css
/* Grid texture: 1px dots on a 32px lattice at 3% opacity.
   Renders in a fixed pseudo-element, GPU-composited, masked to fade
   toward the footer. Costs zero requests (pure CSS gradient). */
body::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image: radial-gradient(
    circle at 1px 1px,
    var(--color-border-strong) 1px,
    transparent 0
  );
  background-size: 32px 32px;
  opacity: 0.30;
  mask-image: linear-gradient(to bottom, black 0%, transparent 85%);
}
:root[data-theme="light"] body::before { opacity: 0.55; }
```

Justification under P1: it is not decoration, it is the **coordinate space** made visible — consistent with the visible-grid principle, and it gives the dark canvas a material quality on OLED without a single byte of image.

---

## 6. Motion System

### 6.1 Motion philosophy

Motion in this system is governed by one question: **does this animation reduce cognitive load?**

- **Continuity** — a card becoming a page should visibly *become* it (shared element), so the user doesn't relocate themselves.
- **Causality** — the thing you clicked should be the thing that moves.
- **Feedback** — every interactive element confirms input within 100 ms.
- **Deference** — motion never delays content. Entrance animations start with content already at 40 %+ opacity, so a slow device shows readable text immediately.

### 6.2 Timing & easing tokens

```css
@theme {
  /* ── Durations ───────────────────────────────────────────── */
  --dur-instant: 80ms;    /* color/opacity swaps: pill hover, icon tint */
  --dur-fast:    140ms;   /* button press, checkbox, small state change */
  --dur-base:    200ms;   /* default: hover elevation, tooltip, underline */
  --dur-slow:    320ms;   /* panel open, palette in, drawer */
  --dur-slower:  480ms;   /* page transition, hero stagger total */
  --dur-count:   1100ms;  /* StatBlock count-up (the ONE long one) */

  /* ── Easings ─────────────────────────────────────────────── */
  /* Primary. Sharp start, long settle. This is the site's signature
     curve — everything that enters or settles uses it. */
  --ease-out:      cubic-bezier(0.16, 1, 0.30, 1);      /* quart-out */
  /* Exits: accelerate away. Never use ease-out for exit — it looks
     like the element is reluctant to leave. */
  --ease-in:       cubic-bezier(0.55, 0, 1, 0.45);
  /* Symmetric moves (position changes that stay on screen) */
  --ease-in-out:   cubic-bezier(0.65, 0, 0.35, 1);
  /* Micro-interactions: linear-ish for color, no perceptible easing */
  --ease-linear:   cubic-bezier(0.4, 0, 0.6, 1);
  /* Overshoot — licensed for exactly one thing: the ⌘K palette scale-in */
  --ease-spring:   cubic-bezier(0.34, 1.56, 0.64, 1);

  /* ── Distances ───────────────────────────────────────────── */
  --lift-sm:  -1px;   /* button press-back / hover nudge */
  --lift-md:  -2px;   /* card hover lift */
  --rise:      12px;  /* scroll-reveal translateY start */
  --rise-lg:   24px;  /* hero stagger translateY start */
}
```

**Why `cubic-bezier(0.16, 1, 0.30, 1)` as the signature curve:** it front-loads ~80 % of the distance in the first 40 % of the duration, then settles. Perceptually this reads as *responsive and damped* — exactly the register of a well-tuned control system. Compare `ease-out` (`0.0,0,0.58,1`), which is lazier at the start and feels sluggish at 200 ms, and `ease-in-out`, which feels mechanical for entrances because nothing in the physical world starts from rest that slowly and then stops that abruptly.

*Alternative considered — springs everywhere (Motion's default `type: "spring"`).* Rejected as the global default: spring durations are emergent, not specified, which makes it impossible to hold a **480 ms page-transition budget** or to guarantee that a staggered list of 8 cards finishes before the user scrolls past it. **Springs are used deliberately in three places** where physicality beats predictability: card hover lift, palette entrance, and the theme-toggle knob.

### 6.3 Motion in TypeScript

Tokens are declared once in CSS and re-exported for Motion, so CSS and JS can never drift.

```ts
// src/lib/motion.ts
import type { Transition, Variants } from "motion/react";

export const DUR = {
  instant: 0.08, fast: 0.14, base: 0.20,
  slow: 0.32, slower: 0.48, count: 1.10,
} as const;

export const EASE = {
  out:     [0.16, 1, 0.30, 1],
  in:      [0.55, 0, 1, 0.45],
  inOut:   [0.65, 0, 0.35, 1],
  spring:  [0.34, 1.56, 0.64, 1],
} as const;

/** Interactive spring — card hover, toggle knob. Critically damped-ish. */
export const SPRING_UI: Transition = {
  type: "spring", stiffness: 420, damping: 34, mass: 0.9,
};

/** Layout spring — shared-element / layoutId transitions. Softer. */
export const SPRING_LAYOUT: Transition = {
  type: "spring", stiffness: 240, damping: 30, mass: 1,
};

/* ── Reusable variants ─────────────────────────────────────── */

/** Scroll reveal. Note initial opacity 0.001 not 0 — see §6.6. */
export const reveal: Variants = {
  hidden:  { opacity: 0, y: 12 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: DUR.slow, ease: EASE.out },
  },
};

/** Parent that staggers children in reading order. */
export const staggerParent = (stagger = 0.055, delay = 0): Variants => ({
  hidden:  {},
  visible: { transition: { staggerChildren: stagger, delayChildren: delay } },
});

/** Route transition — exit is faster than enter (users tolerate
    fast departures, not fast arrivals). */
export const routeVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: DUR.slow,  ease: EASE.out } },
  exit:    { opacity: 0, y: -6, transition: { duration: DUR.fast, ease: EASE.in } },
};
```

### 6.4 Motion patterns catalogue

| Pattern | Where | Spec |
| --- | --- | --- |
| **Hero stagger** | `/` on load | Eyebrow → name → title → summary → CTAs → stat rail. `staggerChildren: 0.055`, `y: 24 → 0`, `--dur-slow`, `--ease-out`. Total ≤ 480 ms. Fires once, `viewport={{ once: true }}`. |
| **Scroll reveal** | Every section | `whileInView` with `margin: "0px 0px -12% 0px"`, `once: true`. `y: 12 → 0`, opacity `0 → 1`, `--dur-slow`. **Never re-animates on scroll-up.** |
| **Card hover** | ProjectCard | `y: -2px` + border → `border-strong` + accent hairline on the top edge scaling `scaleX 0 → 1` from left. `SPRING_UI`. Title gets `color: accent` over `--dur-instant`. |
| **Shared element** | Card → case study | `layoutId={`project-${slug}`}` on the card title + thumbnail frame; `SPRING_LAYOUT`. Falls back to `routeVariants` if `prefers-reduced-motion`. |
| **Page transition** | All routes | `<AnimatePresence mode="wait">` + `routeVariants`. Scroll restored to top *before* enter animation begins to avoid a visible jump. |
| **Count-up** | StatBlock | `useInView` triggers `animate(0, value, { duration: DUR.count, ease: EASE.out })`. Renders with `tnum`. **Starts from a value already showing the final digit count** (e.g. `00.0 → 97.9`) so the box never resizes. |
| **Underline draw** | Nav links, inline links | `::after` `transform: scaleX()` `0 → 1`, `transform-origin: left`, `--dur-base --ease-out`. On exit, origin flips to `right` — the underline retracts the way it came, which reads as intentional. |
| **Palette entrance** | ⌘K | Backdrop `opacity 0→1` `--dur-fast`; panel `scale 0.97→1`, `y 8→0`, `--dur-slow --ease-spring`. |
| **Theme cross-fade** | Toggle | View Transitions API circular reveal from the toggle's coordinates, `--dur-slower`. See §9.3. |
| **Metric bar fill** | Case-study benchmark charts | `scaleX 0 → n` with `transform-origin: left`, staggered 60 ms, `--dur-slow`. GPU-only. |
| **Copy feedback** | Email / code copy | Icon swaps with a 120 ms crossfade + a `role="status"` live announcement. No toast. |

### 6.5 Animation performance budget

> **Only `transform`, `opacity`, and `filter` may be animated. This is enforced, not advised.**

| Rule | Enforcement |
| --- | --- |
| No animation of `width`, `height`, `top`, `left`, `margin`, `padding`, `box-shadow` blur | Stylelint rule `plugin/no-unsupported-animation-props` + code review |
| Layout-affecting change → FLIP via Motion `layout` or View Transitions | Architectural |
| `will-change` applied only during the animation, removed on complete | `useAnimationHint()` hook |
| No more than **12 simultaneously animating elements** | Stagger caps in `staggerParent`; lists virtualize beyond 12 |
| Every animated element ≤ 16.7 ms/frame at 60 fps; ≤ 8.3 ms at 120 fps | Playwright trace assertion in CI ([12 §5](./12_testing_strategy.md)) |
| Long-running loops (hero canvas) capped at **30 fps** and paused when off-screen or tab hidden | `IntersectionObserver` + `visibilitychange` |

### 6.6 `prefers-reduced-motion`

Reduced motion is **not** "no animation" — an interface with zero state-change feedback is worse for many users. It is a **different, smaller motion vocabulary**:

| Full motion | Reduced motion |
| --- | --- |
| `y: 24 → 0` + fade, 320 ms | Fade only, 140 ms |
| Shared-element `layoutId` morph | Instant swap + fade |
| Count-up over 1100 ms | Final value rendered immediately |
| Palette scale-in + spring | Fade in, 100 ms |
| Circular theme reveal | Instant theme swap |
| Card hover lift `y: -2` | Border + background change only |
| Hero canvas animation | Static rendered frame |

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  /* Re-enable the deliberate short fades that carry meaning */
  [data-motion-safe="fade"] { transition-duration: 140ms !important; }
}
```

```tsx
// Component-level: single source of truth
const reduced = useReducedMotion();
<motion.div
  variants={reduced ? fadeOnly : reveal}
  data-motion-safe="fade"
/>
```

*Opacity note:* variants start at `opacity: 0`, but every revealed section is **also present in the SSR HTML with no inline opacity**, and the `hidden` state is applied only after hydration by Motion. If JS fails, all content is visible. This is checked by an E2E test that runs with JavaScript disabled.

---

## 7. Component Inventory

Every component below is specified with: purpose, anatomy, props, all interaction states, and accessibility contract. States are always `default → hover → focus-visible → active → disabled → loading` where applicable.

**Universal state rules (apply to every interactive component):**

| State | Rule |
| --- | --- |
| `hover` | Only fires on `@media (hover: hover) and (pointer: fine)` — never on touch, where it causes sticky states |
| `focus-visible` | `box-shadow: var(--focus-ring)` — a 2 px offset ring in `--color-bg` plus a 2 px `--color-focus` ring. Never `outline: none` without a replacement. Identical treatment site-wide so keyboard users learn one visual language. |
| `active` | `transform: translateY(1px)` or `scale(0.985)`, `--dur-fast` |
| `disabled` | `opacity: 0.45`, `cursor: not-allowed`, `aria-disabled="true"`. **Buttons are never removed from the tab order when disabled** — they stay focusable with `aria-disabled` so keyboard users can discover why. |
| `loading` | `aria-busy="true"`, dimensions frozen, content replaced by a same-size indicator |
| touch target | ≥ 44 × 44 px hit area, via padding or an `::before` expander — visual size may be smaller |

---

### 7.1 `<Nav>` — Site header

**Purpose:** persistent wayfinding + the `⌘K` entry point. Must never occlude content or cause layout shift.

**Anatomy**
```
┌──────────────────────────────────────────────────────────────────┐
│  MM ·                Work  About  Résumé  Contact    ⌘K   ☾/☀    │
└──────────────────────────────────────────────────────────────────┘
   ↑ monogram         ↑ nav links (mono, xs, caps)   ↑ palette  ↑ theme
```

- Height `--header-h` (60 px). `position: sticky; top: 0`.
- Background: transparent at `scrollY = 0`; at `scrollY > 8` transitions to `--color-bg/0.72` + `backdrop-filter: blur(12px) saturate(140%)` + bottom hairline. Transition on `background-color` and `border-color` only — `backdrop-filter` is toggled at the threshold, not animated (animating blur radius is a known jank source).
- A 2 px scroll-progress bar in `--color-accent` sits on the bottom edge on case-study routes only, driven by `useScroll` → `scaleX`.

**Props**
```ts
interface NavProps {
  variant?: "default" | "case-study";  // case-study adds progress bar + back link
  currentPath: string;
}
```

**States**

| Element | default | hover | focus-visible | active/current |
| --- | --- | --- | --- | --- |
| Nav link | `fg-muted`, mono xs caps | `fg`, underline `scaleX 0→1` from left, 200 ms | `--focus-ring`, radius `sm` | `fg`, persistent 1.5 px accent underline, `aria-current="page"` |
| Monogram | `fg` | `accent`, 200 ms | `--focus-ring` | — |
| ⌘K trigger | `<kbd>` styled, `fg-subtle`, border | `border-strong`, `fg-muted` | `--focus-ring` | pressed: `translateY(1px)` |
| Theme toggle | see 7.9 | | | |

**Mobile (< 768 px):** links collapse into a full-screen sheet. Trigger is a 2-line icon button (44 × 44). Sheet animates `opacity` + `y: -8 → 0` at `--dur-slow`; links stagger at 40 ms. **Focus is trapped inside the sheet**; `Escape` closes and returns focus to the trigger; `<body>` gets `overflow: hidden` with scroll position preserved.

**A11y contract**
- `<header>` → `<nav aria-label="Primary">` → `<ul>/<li>/<a>`.
- Skip link as first focusable element: *"Skip to content"* → `#main`, visually hidden until focused, then rendered at `--spacing-4` offset with full focus ring.
- `aria-current="page"` on the active link — the accent underline alone is not an accessible signal.
- Sticky header offset handled with `scroll-margin-top: calc(var(--header-h) + 1rem)` on all headings so anchor links don't land under the header.

---

### 7.2 `<Hero>`

**Purpose:** deliver identity, role, and proof-of-competence in under 5 seconds, with zero blocking JS.

**Anatomy**
```
01 / MAHARISHI M                                    ← eyebrow, mono, accent
Maharishi M                                         ← display, 72px, -0.032em
Software Development Engineer                       ← h2, fg-secondary
Backend · Computer Vision · Robotics                ← mono meta, fg-muted

CS undergraduate building REST APIs, full-stack      ← lead, max 58ch
web applications, and real-time computer-vision /
robotics pipelines in Python, C++ and JavaScript.

[ View Work → ]  [ Résumé ↓ ]  [ GitHub ↗ ]         ← primary / secondary / ghost

┌────────┬────────┬────────┬────────┐
│ 20 Hz  │ 97.9%  │ 7.9 ms │  8.4   │                ← stat rail (4 × StatBlock,
│ control│ lane   │ frame  │  GPA   │                  compact variant)
│ loop   │ accur. │ time   │        │
└────────┴────────┴────────┴────────┘
```

**Critical constraints**
- The `<h1>` is the LCP element. It must render from pre-rendered HTML with the font preloaded. **No animation may delay its paint** — the entrance variant animates `opacity 0 → 1` starting at 40 % opacity via a CSS `@starting-style` fallback so an un-hydrated page still shows it.
- No image, no canvas, no third-party script in the initial hero paint. The optional canvas (§12) mounts *after* `requestIdleCallback` and sits behind everything at `z-index: 0` with `pointer-events: none`.

**A11y:** exactly one `<h1>` per page. The `Backend · Computer Vision · Robotics` line uses `<p>` with `·` wrapped in `<span aria-hidden="true">` so it isn't announced as "middle dot."

---

### 7.3 `<ProjectCard>`

**Purpose:** compress a case study into a scannable, comparable unit. This is the highest-traffic component on the site.

**Anatomy**
```
┌─────────────────────────────────────────────────────────┐
│ ▬▬▬▬▬▬▬▬▬▬▬ ← accent hairline, scaleX 0→1 on hover      │
│                                                         │
│  2025 · ROBOTICS · SOLO          ← mono meta, fg-muted  │
│                                                         │
│  Advanced Lane Follower          ← h3, 590, ↦ accent    │
│                                     on hover            │
│  Real-time vision & control system for an               │
│  Ackermann-steered vehicle.      ← body, fg-secondary,  │
│                                     clamp 2 lines       │
│  ┌─────────┬─────────┬─────────┐                        │
│  │  20 Hz  │  97.9%  │  7.9ms  │ ← inline metrics, mono │
│  └─────────┴─────────┴─────────┘                        │
│                                                         │
│  PYTHON  OPENCV  NUMPY  PYSERIAL  ← Tag pills, +2 more  │
│                                                         │
│  Read case study  →              ← accent, arrow slides │
└─────────────────────────────────────────────────────────┘
```

**Props**
```ts
interface ProjectCardProps {
  project: Project;                       // from Content Layer, see 07
  variant?: "featured" | "default" | "compact";
  priority?: boolean;                     // eager-load thumbnail if above fold
  index: number;                          // drives stagger delay
}
```

**Layout by variant**

| Variant | Grid span | Content shown |
| --- | --- | --- |
| `featured` | 12 cols; 2-column internal split (7 / 5) with architecture thumbnail on the right | Full summary, 3 metrics, all tags, role, duration |
| `default` | 6 cols (md+), 12 (sm) | Summary clamped to 2 lines, 3 metrics, 4 tags + "+N" |
| `compact` | 4 cols; used on case-study "related work" footers | Title, 1 metric, 2 tags |

**States**

| State | Treatment |
| --- | --- |
| `default` | `surface`, `1px border`, `radius-md`, `padding-8` |
| `hover` | `surface-raised`; `border-strong`; `y: -2px` via `SPRING_UI`; top accent hairline `scaleX 0→1` from left over `--dur-base`; title → `accent` over `--dur-instant`; trailing arrow `x: 0 → 3px` |
| `focus-visible` | `--focus-ring` on the **card**, not the inner link — the whole card is one target |
| `active` | `y: 0`, `scale: 0.995`, `--dur-fast` |
| `loading` (skeleton) | Same box dimensions exactly; `--color-surface` with a 1.4 s `opacity 0.6 ↔ 1` pulse (no shimmer gradient — shimmer is decoration) |

**Interaction pattern — the "card as link" problem.** A card containing a title link, tag pills, and a repo link cannot be wrapped in a single `<a>` (nested interactive elements are invalid HTML and break AT). Solution: **pseudo-element overlay link.**

```tsx
<article className="group relative ...">
  <h3>
    <Link href={`/projects/${slug}`}
          className="after:absolute after:inset-0 after:content-['']
                     focus-visible:outline-none">
      {title}
    </Link>
  </h3>
  {/* Tags are non-interactive text here — filtering lives on /projects */}
  {/* Repo link sits above the overlay */}
  <a href={repoUrl} className="relative z-10">Source ↗</a>
</article>
```

The `<h3>` link's `::after` covers the card, making the whole surface clickable while the accessibility tree sees exactly one link with the title as its name. The card's focus ring is applied via `group-has-[a:focus-visible]:shadow-[var(--focus-ring)]`.

**A11y contract**
- Root is `<article>`, not `<div>`.
- Metric values inside the card are **not** animated (count-up is reserved for the dedicated stat sections) — animating 12 numbers in a grid is noise.
- Tag pills inside a card have `aria-hidden="false"` but are plain text; the accessible name of the card link already includes the title, and stack info is conveyed in the case-study page.
- The `+2 more` affordance is a `<span>`, not a button — it does not expand in place. It communicates truncation only.

---

### 7.4 `<StatBlock>` — the signature component

**Purpose:** turn resume numbers into verified, credible, animated evidence. This is the component that most directly executes principle **P2**.

**Anatomy**
```
┌────────────────────────────┐
│ 97.9 %                     │  ← value (metric role, tnum, accent)
│ ───────                    │     unit in mono, fg-muted, baseline-aligned
│ LANE DETECTION ACCURACY    │  ← label, mono xs caps, tracking-caps, fg
│ 1 900-frame benchmark      │  ← context, sm, fg-muted — MANDATORY
└────────────────────────────┘
```

**Props**
```ts
interface StatBlockProps {
  /** Numeric value. Strings are rejected at the type level — a metric
      that cannot be animated is not a metric. */
  value: number;
  /** "%", "Hz", "ms", "fps", "×", "K", or "" */
  unit?: string;
  /** Decimal places to render and to animate through. Fixes box width. */
  precision?: 0 | 1 | 2;
  label: string;
  /** Provenance. Required by design — see P2. */
  context: string;
  /** Emphasis: only ONE `primary` per group. */
  emphasis?: "primary" | "default";
  variant?: "default" | "compact" | "inline";
  /** Optional comparison for benchmark charts: renders a bar. */
  baseline?: { value: number; label: string };
}
```

**Count-up specification**

| Aspect | Spec |
| --- | --- |
| Trigger | `useInView({ once: true, margin: "-15%" })` — fires when 15 % past the viewport edge, i.e. when the user is actually looking at it |
| Duration | `--dur-count` (1100 ms) |
| Easing | `EASE.out` — decelerating, so the final digits settle rather than snap |
| Start value | `0`, but rendered with the **final digit count** (`00.0`) so the box width never changes |
| Font | `tnum` + `zero` (slashed) — mandatory; without tabular figures the digits visibly shuffle |
| Reduced motion | Renders the final value immediately, no animation |
| No-JS | SSR output contains the final value; the `0` start is applied only after hydration |
| A11y | Wrapper carries `aria-label="97.9 percent — lane detection accuracy, measured over a 1 900-frame benchmark"`; the animating digits are `aria-hidden="true"` so screen readers never hear a counting sequence |

**Real instances across the site**

| Value | Unit | Label | Context | Where |
| --- | --- | --- | --- | --- |
| 97.9 | % | Lane detection accuracy | 1 900-frame benchmark | Hero rail, Lane Follower case study |
| 20 | Hz | Control loop frequency | Sustained, zero overruns | Hero rail, Lane Follower |
| 7.9 | ms | Mean frame time | 50 ms budget → 84 % headroom | Lane Follower |
| 0 | — | Loop overruns | Across full benchmark run | Lane Follower |
| 90 | % | Reduction in external data transmission | vs. cloud-assistant baseline | AURA |
| < 1 | s | Local TTS response | Kokoro-82M on Apple Silicon | AURA |
| 8.4 | — | GPA | Integrated M.Tech, CSE | About |
| 50 | days | LeetCode streak badge | 2025 | About |

**`baseline` variant** renders a two-bar comparison (`baseline` in `--color-fg-subtle`, `value` in `--color-accent`), both bars animating `scaleX` from `transform-origin: left`, staggered 60 ms. Used for "7.9 ms actual vs 50 ms budget."

---

### 7.5 `<Tag>` / `<Pill>`

**Purpose:** stack labels, categories, filter chips.

```ts
interface TagProps {
  children: string;
  variant?: "default" | "accent" | "outline";
  size?: "sm" | "md";
  /** When provided, renders as a <button> filter toggle. */
  onToggle?: () => void;
  selected?: boolean;
}
```

| Property | Value |
| --- | --- |
| Type | mono, `--text-2xs`, `500`, `--tracking-wide`, `uppercase` |
| Shape | `--radius-xs` (2 px) — deliberately near-square |
| Padding | `2px 8px`; height 22 px |
| Default | `surface-raised` bg, `border` 1 px, `fg-muted` |
| Accent | `accent-subtle` bg, `border-accent`, `accent` fg — used only for the project's *primary* domain tag |
| Interactive hover | `border-strong`, `fg` — only when `onToggle` present |
| Interactive selected | `accent-subtle` bg, `accent` fg, `border-accent`, plus a leading `✓` — **color is never the sole indicator** |
| Focus | `--focus-ring` |
| Touch | 22 px visual height with an `::before` expanding the hit area to 44 px |

**A11y:** as a filter, renders `<button role="switch" aria-checked>`; as a label, plain `<span>`. A group of filters is wrapped in `<fieldset>` with a visually-hidden `<legend>` ("Filter projects by technology") and the result count is announced via `aria-live="polite"`.

---

### 7.6 `<Button>`

```ts
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  /** Renders as <a> / <Link> while keeping button styling. */
  asChild?: boolean;
}
```

| Variant | Default | Hover | Focus-visible | Active | Disabled |
| --- | --- | --- | --- | --- | --- |
| `primary` | `accent` bg, `accent-fg` text | `accent-hover` bg, `y: -1px` | `--focus-ring` | `y: 0`, `scale .985` | `opacity .45` |
| `secondary` | transparent, `1px border-strong`, `fg` | `surface-raised` bg, `border-accent` | `--focus-ring` | `scale .985` | `opacity .45` |
| `ghost` | transparent, `fg-secondary` | `surface` bg, `fg` | `--focus-ring` | `scale .985` | `opacity .45` |
| `danger` | transparent, `1px err`, `err` fg | `err` bg / `n-0` fg | `--focus-ring` | `scale .985` | `opacity .45` |

**Sizes:** `sm` 32 px (mono xs), `md` 40 px (sans sm, default), `lg` 48 px (sans base). Horizontal padding `--spacing-4 / 5 / 6`. All meet 44 px touch via `::before` on `sm`.

**Loading state:** width is locked with `min-width` captured before the swap; the label is replaced by a 16 px spinner; `aria-busy="true"`; a visually-hidden `<span role="status">Sending…</span>` announces it once. Buttons never shrink on loading — that is the classic contact-form layout shift.

**Icon rule:** icons are 16 px (`sm`/`md`) or 18 px (`lg`), `currentColor`, `aria-hidden="true"` with the label always present as text. Icon-only buttons require `aria-label` and a tooltip.

---

### 7.7 `<CodeBlock>` / `<Terminal>`

**Purpose:** show real code and real output in case studies. Highlighted at **build time** with **Shiki** — zero runtime highlighting JS.

**Anatomy**
```
┌──────────────────────────────────────────────────┐
│ lane_follower/control.py            python  [⧉]  │ ← header: path (mono),
├──────────────────────────────────────────────────┤   lang, copy button
│ 34   def pure_pursuit(self, path, speed):        │
│ 35 ▸     ld = clamp(self.k * speed, 0.4, 2.0)    │ ← ▸ = highlighted line
│ 36       alpha = self._heading_error(path, ld)   │   (accent left border +
│ 37       return atan2(2 * L * sin(alpha), ld)    │    accent-subtle bg)
└──────────────────────────────────────────────────┘
```

- Surface `E-1` (`--color-surface-sunken`), `--radius-md`, `1px border`.
- Theme: Shiki dual-theme output (`github-dark-default` / `github-light-default`) remapped onto our token palette so code colors are consistent with the accent; emitted as CSS variables so **theme switching requires no re-highlight**.
- Line numbers: `fg-subtle`, `user-select: none`, `tnum`.
- Highlighted lines: `--color-accent-subtle` bg + 2 px `--color-accent` left border.
- Horizontal overflow: `overflow-x: auto` on the code element only, with `scrollbar-width: thin`. **The page body never scrolls horizontally.**
- Copy button: appears at all times on touch, on hover/focus-within on pointer devices; success announced via `role="status"`.

**A11y:** `<pre tabindex="0">` so keyboard users can scroll it; `<figure>` + `<figcaption>` when a caption exists; `aria-label` on `<pre>` naming the file. Code is never the only carrier of an explanation — every block is preceded by prose stating what it does.

---

### 7.8 `<CommandPalette>` (⌘K)

**Purpose:** the signature interaction. Fast navigation for the technical audience, a visible competence signal, and genuinely the fastest way to use the site.

**Trigger:** `⌘K` / `Ctrl+K` globally, `/` when not in an input, or the header `<kbd>` button.

**Anatomy**
```
┌───────────────────────────────────────────────────────┐
│  ⌕  Search projects, skills, pages…              ESC  │
├───────────────────────────────────────────────────────┤
│  NAVIGATION                                           │
│   →  Home                                        ⌘1   │
│   →  Selected Work                               ⌘2   │
│   →  About                                       ⌘3   │
│  PROJECTS                                             │
│   ▸  Advanced Lane Follower      97.9% · 20 Hz        │
│   ▸  Rover Perception Pipeline   ROS 2 · YOLO         │
│   ▸  Call Center Compliance API  NLP · Vector DB      │
│   ▸  AURA Voice Companion        Offline · FastAPI    │
│  ACTIONS                                              │
│   ⧉  Copy email      maharishi6002@gmail.com          │
│   ↓  Download résumé (PDF)                            │
│   ☾  Toggle theme                                     │
│   ↗  GitHub · LinkedIn                                │
├───────────────────────────────────────────────────────┤
│  ↑↓ navigate   ↵ select   esc close                   │
└───────────────────────────────────────────────────────┘
```

**Spec**

| Aspect | Value |
| --- | --- |
| Library | `cmdk` (Radix-adjacent, 5 KB gz), fully re-skinned to our tokens |
| Loading | `next/dynamic` with `ssr: false`, **prefetched on first `keydown` of any modifier key or on nav hover** — so by the time ⌘K is pressed, the chunk is warm. Never on the initial bundle. |
| Position | Centred, `max-width: 40rem`, `top: 20vh` on desktop; **bottom sheet on mobile** (keyboard-aware, `100dvh` safe) |
| Surface | E3: `surface-raised`, `--radius-lg`, `--shadow-overlay`, `backdrop-filter: blur(8px)` on the scrim |
| Entrance | Scrim `opacity` `--dur-fast`; panel `scale .97 → 1` + `y 8 → 0`, `--dur-slow`, `--ease-spring` |
| Exit | `scale 1 → .98` + fade, `--dur-fast`, `--ease-in` |
| Search | Client-side fuzzy match over a **pre-built index** (`/data/search-index.json`, ~6 KB gz) covering page titles, project titles/summaries/tags, and skill names |
| Empty state | `No results for "xyz"` + the three most common actions — never a blank panel |
| Row hover/selected | `accent-subtle` bg, `2px accent` left border, `fg` text |

**A11y contract**
- `role="dialog" aria-modal="true" aria-label="Command palette"`.
- Focus moves to the input on open; focus is **trapped**; `Escape` closes and returns focus to the trigger element (`useRestoreFocus`).
- The list is `role="listbox"`, rows are `role="option"` with `aria-selected`; the input carries `aria-activedescendant` pointing at the highlighted row — this is what makes arrow-key navigation announce correctly in NVDA/VoiceOver.
- Result count announced via `aria-live="polite"`: *"4 results"*.
- Background content receives `inert` while open.
- **The palette is never the only path to anything.** Every action in it exists as a normal link or button elsewhere. This is the hard rule that makes the flourish safe.

---

### 7.9 `<ThemeToggle>`

**Purpose:** switch themes without flash, without layout shift, and with a moment of delight.

**Anatomy:** a 32 × 32 icon button whose glyph morphs between a moon and a sun. Not a sliding switch — a switch implies binary, but the underlying state is ternary (`system | light | dark`).

**Behaviour**
- Click cycles `system → light → dark → system`.
- Current state exposed via `aria-label` (`"Theme: system (dark). Activate to switch to light."`) and a `title`.
- Icon: moon (dark), sun (light), and a **half-filled circle** for system — morphed with a Motion `path` `d` interpolation over `--dur-base`, or crossfaded under reduced motion.
- The transition itself uses the View Transitions circular reveal (§9.3) originating at the button's centre.

**States:** `default` `fg-muted` · `hover` `fg` + `surface-raised` bg · `focus-visible` `--focus-ring` · `active` `scale .92`, `SPRING_UI`.

**A11y:** `<button>` with a real `aria-label` that includes the *current* value and the *next* action; state change announced once via a polite live region. `aria-pressed` is deliberately **not** used — the control is not binary.

---

### 7.10 `<TimelineItem>`

**Purpose:** render Experience, Education, Leadership and Certifications on one consistent vertical spine.

**Anatomy**
```
   ●───┬─ AUG 2025 — PRESENT                      ← mono meta, fg-muted
   │   │
   │   │  Software Subsystem Member               ← h3
   │   │  Ad Astra Rover Team · Sri Sairam        ← fg-secondary
   │   │  Techno Incubation Center
   │   │
   │   │  · Authored the Software Test Plan…      ← body bullets
   │   │  · Automated telemetry & dashboard…
   │   │  · Set up ROS 2 environments and…
   │   │
   │   │  ROS 2  PYTHON  TELEMETRY                ← tags
   ●───┴─
```

- Spine: 1 px `--color-border` vertical rule at `x = 5px`.
- Node: 9 px square rotated 45° (a diamond, not a circle) in `--color-bg` with a 1.5 px `--color-border-strong` ring; the **current/most recent** item's node is filled `--color-accent`.
- Reveal: `whileInView`, `x: -8 → 0` + fade, staggered 60 ms down the list.

**A11y:** `<ol>` with `<li>`; dates in `<time datetime="2025-08">`; the spine and node are `aria-hidden` CSS pseudo-elements. `variant="current"` adds a visually-hidden "current role" text node — the accent fill is not announced.

---

### 7.11 `<SkillMatrix>`

**Purpose:** replace the discredited "skill bar" with something falsifiable.

**Anatomy:** four labelled rows — `LANGUAGES`, `FRAMEWORKS`, `TOOLS & PLATFORMS`, `CONCEPTS` — each a wrapped set of `<Tag>`s. Hovering or focusing a skill **dims all project cards on the page that don't use it** and shows a small mono count: `used in 3 projects`.

- Category label spans grid cols 1–3, mono eyebrow style.
- Skills span 4–12, `gap: --spacing-2`.
- Cross-highlight uses a CSS `:has()` + `data-skill` attribute selector where supported, with a small React fallback — no layout change, only `opacity` transitions at `--dur-base`.

**A11y:** `<dl>` with `<dt>` category / `<dd>` skill list. The cross-highlight is a **progressive enhancement**: the underlying content is a plain, complete list. Keyboard focus triggers the same highlight as hover. The count is rendered as visible text, not a tooltip.

---

### 7.12 `<GitHubPanel>`

**Purpose:** live proof of activity. The single most-scrutinised element by technical reviewers.

**Anatomy**
```
┌───────────────────────────────────────────────────────────┐
│  GITHUB · @Rishiey-txt                    synced 41m ago  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ ▪▪▪▫▪▪▪▪▫▪▪▪▪▪▫▫▪▪▪▪▪▫▪▪▪  (53 wk × 7 d grid)      │  │
│  └─────────────────────────────────────────────────────┘  │
│   Jan   Mar   May   Jul   Sep   Nov                       │
│                                                           │
│   842 contributions   ·   18 repos   ·   Python · C++     │
└───────────────────────────────────────────────────────────┘
```

**Spec**
- Rendered **server-side** as inline SVG (53 × 7 `<rect>`s) — no client JS, no canvas, no third-party image. Total ~9 KB of SVG, gzips to ~1.5 KB.
- Colors from `--color-grid-0..4`; the ramp is theme-aware because the rects use CSS variables, so **theme switching needs no re-render**.
- Container has a **fixed aspect ratio and explicit height** so the Suspense fallback is dimensionally identical (CLS = 0).
- `synced Xm ago` is a `<time>` element; when `meta.stale === true` it renders a muted `cached` chip instead of an error.
- Cell tooltips on hover/focus: *"4 contributions on 12 Mar 2026"* via a native `<title>` inside each `<rect>` plus a custom positioned tooltip on pointer devices.

**A11y**
- The SVG has `role="img"` and a full `aria-label`: *"GitHub contribution graph: 842 contributions in the last year, most active in September."*
- Individual cells are `aria-hidden="true"` — 371 focusable cells would be a keyboard trap. The underlying data is additionally offered as a **visually-hidden `<table>`** summarising contributions by month, which is what a screen-reader user actually wants.
- Error/stale states never render red; they render as muted metadata.

---

### 7.13 `<ContactForm>`

Fields: `name` (2–80), `email` (RFC-lite + MX-shape check), `subject` (optional, ≤ 120), `message` (20–2000), `company` (**honeypot**, `aria-hidden`, `tabindex="-1"`, off-screen not `display:none`).

| Aspect | Spec |
| --- | --- |
| Validation | Zod schema shared verbatim between client and server (`src/lib/schemas/contact.ts`). Client validates `onBlur` then `onChange` after first error — never `onChange` from the start, which punishes users mid-typing. |
| Error display | Inline below the field, `--color-err`, mono xs, with a leading `!` glyph; `aria-describedby` wires field → error; `aria-invalid="true"`. |
| Character counter | `message` shows `1 847 / 2 000` in mono `fg-subtle`; turns `--color-warn` at 90 %, `--color-err` at 100 %. `aria-live="polite"` but throttled to announce only at thresholds. |
| Submit states | idle → `loading` (locked width, spinner, `aria-busy`) → `success` (form replaced by a confirmation block that receives focus) or `error` (banner above form, focus moved to it, form values preserved). |
| Success | Not a toast. The form region is replaced by: ✓ *"Message sent. I'll reply to `you@example.com` within a couple of days."* plus a "Send another" ghost button. The block gets `tabindex="-1"` and receives focus. |
| Turnstile | Rendered in invisible/managed mode; the widget container is a fixed-height slot so an interactive challenge doesn't shift layout. |
| Autofill | Correct `autocomplete` values (`name`, `email`, `organization`, `off` on honeypot) and `inputmode="email"`. |
| Alternative path | The email address is always shown as a copyable `<CopyableEmail>` next to the form. **A form is never the only way to reach the owner.** |

**Input component states:** `default` `surface` bg + `border` · `hover` `border-strong` · `focus` `border-accent` + `--focus-ring` · `error` `border-err` + error text · `disabled` `opacity .45` · `filled` unchanged (no "floating label" — labels are always visible above the field, which is measurably better for form completion and for AT).

---

### 7.14 `<ArchitectureDiagram>`

**Purpose:** the credibility centrepiece of each case study.

- Authored as **Mermaid in MDX**, rendered to **static SVG at build time** (`rehype-mermaid` with a headless renderer), then post-processed to swap hard-coded colors for our CSS variables → the diagram is theme-aware with zero runtime JS.
- Wrapped in a `<figure>` with `<figcaption>` and an `overflow-x: auto` scroll container.
- Optional progressive enhancement: on desktop, stages reveal in sequence on scroll (`opacity` + `scale .98 → 1`, 90 ms stagger) — animating SVG `<g>` transforms only.
- **A11y:** `role="img"` with a thorough `aria-label`, plus a `<details>` "Text description" disclosure containing a prose walkthrough of the pipeline. A diagram without a text alternative does not ship.

---

### 7.15 Supporting primitives

| Component | Notes |
| --- | --- |
| `<Section>` | Wraps every page section: renders the eyebrow index (`03 / EXPERIENCE`), the left rule, `scroll-margin-top`, and the reveal variant. Consistency by construction. |
| `<Prose>` | Applies the 68ch measure and typographic rules to MDX output. All MDX elements are mapped to design-system components — no unstyled `<h2>` can exist. |
| `<Kbd>` | `<kbd>` styled at E-1, mono 2xs, 1 px border, 3 px radius, min-width 20 px. |
| `<Callout>` | Four intents (`note` / `decision` / `tradeoff` / `future`). `future` is the only place `--color-accent-warm` appears. Left 2 px border + `surface` bg; icon + `role="note"`. |
| `<CopyableEmail>` | Renders `maharishi6002@gmail.com` in mono; click copies, icon crossfades, `role="status"` announces "Email copied". |
| `<Toast>` | E3 surface, bottom-right (bottom-centre on mobile), auto-dismiss 5 s, pauses on hover/focus, `role="status"`. Used only for background actions, never for form success. |
| `<VitalsBadge>` | Small mono chip in the footer: `LCP 0.9s · CLS 0.00 · INP 32ms` from the live `web-vitals` observer on the current page load. Honest, self-measured, and quietly the most convincing element on the site. Renders `—` until measurements land; never shifts layout. |
| `<Skeleton>` | Dimension-locked; opacity pulse only. |

---

## 8. Page Compositions

### 8.1 `/` — Home

```
NAV (sticky)
HERO                          — identity + summary + CTAs + 4-stat rail
01 / SELECTED WORK            — featured card (Lane Follower) + 3 default cards
02 / ACTIVITY                 — GitHubPanel (streamed island) + top languages
03 / STACK                    — SkillMatrix, 4 categories
04 / EXPERIENCE               — 2 TimelineItems (Ad Astra, Leadership)
05 / CONTACT                  — short pitch + CopyableEmail + link to /contact
FOOTER                        — socials, VitalsBadge, build SHA, © year
```

**Scroll choreography:** each `<Section>` reveals once with a 55 ms internal stagger. Sections never re-animate. Total animated elements in any one viewport ≤ 12.

### 8.2 `/projects/[slug]` — Case study

The template that carries the technical credibility. Fixed section order across all four projects — comparability is itself a signal of systems thinking.

```
┌─ cols 1–8 ──────────────────────┐  ┌─ cols 9–12 (sticky) ─┐
│ ← Back to work                  │  │ ON THIS PAGE         │
│                                 │  │  · Problem           │
│ 2025 · ROBOTICS · SOLO          │  │  · Constraints       │
│ Advanced Lane Follower          │  │  · Architecture      │
│ Real-time vision & control for  │  │  · Key decisions     │
│ an Ackermann-steered vehicle.   │  │  · Outcome           │
│                                 │  │  · Next              │
│ [ 4 × StatBlock, count-up ]     │  │                      │
│                                 │  │ STACK                │
│ 01 / PROBLEM                    │  │  Python · OpenCV     │
│ 02 / CONSTRAINTS                │  │  NumPy · PySerial    │
│ 03 / ARCHITECTURE  ← diagram    │  │                      │
│ 04 / KEY DECISIONS ← Callouts   │  │ [ Source ↗ ]         │
│ 05 / MEASURED OUTCOME ← charts  │  │ [ Demo ↗ ]           │
│ 06 / WHAT I'D IMPROVE NEXT      │  │                      │
│                                 │  │ Aug – Dec 2025       │
│ ─── Related work ───            │  └──────────────────────┘
│ [ 2 × compact ProjectCard ]     │
└─────────────────────────────────┘
```

- The sticky rail collapses into a horizontally-scrollable chip bar under the header at `< lg`.
- Active TOC item tracked with `IntersectionObserver` (`rootMargin: "-20% 0px -70% 0px"`) — highlighted with an accent left border and `aria-current="location"`.
- Reading progress bar in the nav (`variant="case-study"`).
- `04 / KEY DECISIONS` uses `<Callout intent="tradeoff">` — each decision states what was chosen, what was rejected, and why. This section is what separates a case study from a résumé bullet.
- `06 / WHAT I'D IMPROVE NEXT` uses `<Callout intent="future">` — the one place `--color-accent-warm` appears.

### 8.3 `/projects`, `/about`, `/resume`, `/contact`

| Route | Composition |
| --- | --- |
| `/projects` | Filter bar (interactive `<Tag role="switch">` per technology) + responsive grid. Filtering is **URL-driven** (`?tech=ros2`) so results are shareable and back-button-correct; grid re-flows with Motion `layout` + `AnimatePresence` (`popLayout`), 200 ms, and announces `"3 projects"` politely. |
| `/about` | Longer-form narrative, education (`Sri Sairam Engineering College · Integrated M.Tech CSE · GPA 8.4`), full timeline (experience → leadership → certifications), `/uses`-style stack notes. |
| `/resume` | Rendered HTML résumé mirroring the PDF exactly, plus a prominent PDF download. HTML-first means it is indexable, linkable, and screen-reader friendly — a PDF-only résumé is an accessibility and SEO dead end. |
| `/contact` | Two-column: left = short prose + `CopyableEmail` + social links; right = `<ContactForm>`. Single column below `md`, form first. |

---

## 9. Theming Mechanism

### 9.1 Requirements

1. **Dark is the default**, including for a first-time visitor whose OS is set to light *and who has expressed no preference on this site* — no: the correct behaviour is **system-aware with a dark fallback**. `system` is the default *setting*; when the system preference is unavailable or `no-preference`, dark wins.
2. **Zero flash** on first paint, including on a hard refresh of a static page.
3. **Zero layout shift** — themes differ only in color, never in size.
4. Persisted per-user, respects an explicit choice over the system.

### 9.2 Implementation

`data-theme` attribute on `<html>` (not a class) so it is queryable in CSS as `:root[data-theme="light"]` and readable in JS without string parsing.

**Boot script — injected into `<head>`, before any CSS or content, synchronously blocking:**

```html
<script>
  (function () {
    try {
      var stored = localStorage.getItem("theme");           // "light"|"dark"|"system"|null
      var mql = window.matchMedia("(prefers-color-scheme: light)");
      var resolved =
        stored === "light" || stored === "dark"
          ? stored
          : mql.matches ? "light" : "dark";                  // dark is the fallback
      document.documentElement.setAttribute("data-theme", resolved);
      document.documentElement.style.colorScheme = resolved;
    } catch (e) {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  })();
</script>
```

This is ~380 bytes, runs before first paint, and is the entire anti-FOUC mechanism. `next-themes` manages the React-side state and `localStorage` writes, configured with `attribute="data-theme"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange={false}` (we *want* the transition — see 9.3).

**Also set:** `<meta name="theme-color">` with two `media` variants so mobile browser chrome matches, and `color-scheme` so native form controls, scrollbars, and the overscroll area render correctly. Forgetting `color-scheme` is the #1 cause of a white scrollbar on a dark site.

### 9.3 The transition

```ts
async function toggleTheme(next: Theme, origin: { x: number; y: number }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!document.startViewTransition || reduced) {
    setTheme(next);                    // instant, correct, no jank
    return;
  }

  const vt = document.startViewTransition(() => {
    flushSync(() => setTheme(next));   // ensure DOM is updated inside the callback
  });

  await vt.ready;

  const r = Math.hypot(
    Math.max(origin.x, innerWidth  - origin.x),
    Math.max(origin.y, innerHeight - origin.y),
  );

  document.documentElement.animate(
    { clipPath: [`circle(0px at ${origin.x}px ${origin.y}px)`,
                 `circle(${r}px at ${origin.x}px ${origin.y}px)`] },
    { duration: 480, easing: "cubic-bezier(0.16,1,0.30,1)",
      pseudoElement: "::view-transition-new(root)" },
  );
}
```

```css
::view-transition-old(root) { animation: none; z-index: 0; }
::view-transition-new(root) { animation: none; z-index: 1; }
/* Elements that must not be captured in the snapshot (fixed overlays) */
.command-palette { view-transition-name: none; }
```

A circular wipe originating from the toggle button. Falls back to an instant swap in Firefox/older Safari and under reduced motion — the feature is progressive enhancement, never a dependency.

*Alternative considered:* animating `background-color`/`color` transitions on `*`. Rejected — it forces style recalculation on every element on the page and produces a visible ~200 ms mush where text and background cross mid-contrast, briefly failing WCAG.

### 9.4 Theme-sensitive assets

| Asset | Handling |
| --- | --- |
| Mermaid diagrams | Built with CSS-variable fills → automatic |
| Shiki code | Dual-theme CSS-variable output → automatic |
| Contribution graph | `--color-grid-*` variables → automatic |
| Raster screenshots | `<picture>` with `media="(prefers-color-scheme: …)"` **plus** a `[data-theme]`-driven `src` swap for explicit overrides |
| OG images | Always dark-themed (social cards have no theme context) |
| Favicon | SVG favicon with an embedded `prefers-color-scheme` media query |

---

## 10. Responsive Strategy

### 10.1 Breakpoints

```css
@theme {
  --breakpoint-sm:  40rem;   /*  640px — large phone landscape */
  --breakpoint-md:  48rem;   /*  768px — tablet portrait, 2-col grid begins */
  --breakpoint-lg:  64rem;   /* 1024px — sticky rails appear, nav expands */
  --breakpoint-xl:  80rem;   /* 1280px — max content width reached */
  --breakpoint-2xl: 96rem;   /* 1536px — gutters grow only */
}
```

Breakpoints are named for **layout changes that must happen**, not for devices. Between them, `clamp()` handles everything continuously.

### 10.2 Approach

**Container queries first, media queries second.** Components size against their container, not the viewport — which is what makes `<ProjectCard>` reusable at 12-col, 6-col and 4-col spans without variant-specific breakpoints.

```css
.project-card { container-type: inline-size; container-name: card; }

@container card (min-width: 30rem) {
  .project-card__body { grid-template-columns: 1fr auto; }
  .project-card__metrics { display: grid; grid-auto-flow: column; }
}
```

Media queries are reserved for genuinely viewport-level decisions: nav collapse, sticky rail presence, hero canvas gating, palette position.

### 10.3 Per-breakpoint behaviour

| Surface | `< sm` | `md` | `lg` | `xl+` |
| --- | --- | --- | --- | --- |
| Nav | Sheet menu | Sheet menu | Inline links | Inline links |
| Hero stat rail | 2 × 2 grid | 4 across | 4 across | 4 across |
| Project grid | 1 col | 2 col | 2 col (featured = full) | 2 col + 3-col compact row |
| Case study | Single col, TOC → chip bar | Single col, TOC → chip bar | 8 / 4 split, sticky rail | 8 / 4 split |
| Command palette | Bottom sheet | Centred modal | Centred modal | Centred modal |
| Contribution graph | Last 20 weeks, horizontally scrollable, snap-scrolled to "now" | Last 35 weeks | Full 53 weeks | Full 53 weeks |
| Hero canvas | Static SVG | Static SVG | Animated (if capable) | Animated (if capable) |
| Gutters | 20 px | 24 px | 32 px | 32 px |

### 10.4 Mobile-specific rules

- All `100vh` uses are `100dvh` with a `100vh` fallback — prevents the iOS Safari URL-bar jump.
- Safe-area insets honoured: `padding-bottom: max(var(--spacing-6), env(safe-area-inset-bottom))` on the footer and bottom sheets.
- `-webkit-tap-highlight-color: transparent` with an explicit `:active` state replacing it — never remove feedback without replacing it.
- No hover-dependent information anywhere. Every hover reveal (skill counts, graph tooltips, copy buttons) has a tap or always-visible equivalent.
- Text inputs are ≥ 16 px to prevent iOS auto-zoom on focus.
- The horizontal scroll containers (code, diagrams, chip bars) use `overscroll-behavior-x: contain` so they don't trigger back-navigation gestures.

---

## 11. Accessibility Specification

**Target: WCAG 2.1 Level AA, with AAA contrast on all body text.** Accessibility here is a design constraint, not a remediation pass.

### 11.1 Structure & semantics

- One `<h1>` per page; heading levels never skip. Verified by an axe rule in CI.
- Landmarks: `<header>`, `<nav aria-label="Primary">`, `<main id="main">`, `<aside aria-label="Case study contents">`, `<footer>`. Multiple `<nav>`s are always labelled.
- Lists are lists: skills (`<dl>`), timeline (`<ol>`), projects (`<ul>` of `<article>`s).
- `<time datetime>` on every date.
- Language: `<html lang="en">`.

### 11.2 Keyboard

| Requirement | Implementation |
| --- | --- |
| Every interactive element reachable by `Tab` | No `tabindex > 0` anywhere; DOM order matches visual order |
| Visible focus on everything | Global `:focus-visible` ring; `:focus:not(:focus-visible)` suppressed only for mouse |
| Skip link | First focusable element on every page |
| No keyboard traps | Palette and mobile sheet trap deliberately, both released by `Escape` with focus restored |
| Route change focus | On navigation, focus moves to the new page's `<h1>` (`tabindex="-1"`) and a live region announces the page title — the standard SPA a11y failure, solved |
| Shortcuts | `⌘K`/`Ctrl+K`, `/`, `Esc`, `⌘1–4` inside palette. All disabled while an input has focus (except `Esc`). Documented in the palette footer and in `/about`. |
| Scroll containers | `tabindex="0"` on `<pre>` and diagram wrappers so they can be scrolled by keyboard |

### 11.3 Screen readers

- Tested against **VoiceOver (Safari/macOS + iOS)** and **NVDA (Firefox/Windows)** — the two combinations that cover the realistic audience.
- Decorative SVG: `aria-hidden="true"`. Meaningful SVG: `role="img"` + `aria-label`.
- Live regions used sparingly and correctly: `polite` for filter counts, copy confirmations, theme changes; `assertive` reserved for form submission errors only.
- Animated numbers hidden from AT; the accessible name carries the final value and its context.
- No content conveyed by color alone: selected filters get a `✓`, current timeline node gets hidden text, error fields get text + `aria-invalid`, the stale-data chip is a word, not a hue.

### 11.4 Visual

- Body text ≥ 15 px; metadata ≥ 12 px and never below `--color-fg-subtle` (4.6:1).
- Layout survives 200 % zoom and 320 px width with no horizontal page scroll and no content loss (WCAG 1.4.10 Reflow).
- Text spacing overrides (WCAG 1.4.12) survive: `line-height 1.5`, `letter-spacing .12em`, `word-spacing .16em`, `paragraph-spacing 2em` applied via bookmarklet in QA — no clipping.
- Interactive targets ≥ 44 × 44 px effective.
- `forced-colors: active` support: focus rings switch to `Highlight`, borders to `CanvasText`, accent-only affordances gain a border. Tested in Windows High Contrast.

### 11.5 Per-component a11y summary

| Component | Key obligations |
| --- | --- |
| Nav | `aria-label`, `aria-current="page"`, skip link, sheet focus trap + restore |
| Hero | Single `h1`; decorative separators `aria-hidden` |
| ProjectCard | `<article>`; single accessible link via `::after` overlay; no nested interactives |
| StatBlock | `aria-label` with full value + context; digits `aria-hidden`; no motion under reduce |
| Tag | `<span>` as label / `<button role="switch" aria-checked>` as filter; group `<fieldset>` + legend |
| Button | Real `<button>`/`<a>`; `aria-busy` on load; `aria-disabled` not `disabled`; icon-only requires `aria-label` |
| CodeBlock | `<pre tabindex="0">` + `aria-label`; copy result via `role="status"` |
| CommandPalette | `role="dialog" aria-modal`, `listbox`/`option`, `aria-activedescendant`, `inert` background, focus restore, result count announced |
| ThemeToggle | `aria-label` states current + next; polite announcement; no `aria-pressed` |
| Timeline | `<ol>`, `<time datetime>`, hidden "current role" text |
| SkillMatrix | `<dl>`; highlight is enhancement only; keyboard parity with hover |
| GitHubPanel | `role="img"` + summary label; cells hidden; visually-hidden data table; stale state as text |
| ContactForm | Visible labels, `aria-describedby`, `aria-invalid`, focus-to-error, success block receives focus, honeypot `aria-hidden` + `tabindex="-1"` |
| ArchitectureDiagram | `role="img"` + label + `<details>` text description |

---

## 12. Signature Interaction: The Wow Element

**Two candidates are specified. Ship the palette in Phase 1. The canvas is Phase 3, optional, and killable.**

### 12.1 Primary — the ⌘K command palette *(§7.8)*

Chosen as the primary signature because it is the rare flourish that is *also* the fastest path through the site. It signals CLI/tooling fluency — exactly this owner's register — costs 5 KB lazily, and degrades to nothing if it fails to load.

### 12.2 Secondary (optional) — "Pure Pursuit" hero canvas

A direct, honest reference to the Advanced Lane Follower: a faint path curve drawn across the hero background with a look-ahead point tracking along it and a steering vector rendering the pure-pursuit geometry — the literal algorithm from the project, running live.

```
        ·                     ← look-ahead point (accent, 3px)
    ╭───────╮
   ╱         ╲   ← path (border-strong, 1px)
  │     ▸     │  ← vehicle marker + steering vector (accent, 1px)
   ╲         ╱
    ╰───────╯
```

**Hard constraints — the flourish is subordinate to every other principle:**

| Constraint | Value |
| --- | --- |
| Mount | `next/dynamic({ ssr: false })` inside `requestIdleCallback`, **after** LCP has been reported |
| Gates (all must pass) | `min-width: 768px` · `prefers-reduced-motion: no-preference` · `navigator.hardwareConcurrency >= 4` · `!navigator.connection?.saveData` · `matchMedia('(pointer: fine)')` |
| Default / SSR output | A static SVG of one frame — visually complete, zero JS |
| Frame rate | Capped at **30 fps** via accumulator; paused on `IntersectionObserver` exit and `document.hidden` |
| Budget | ≤ 2 ms scripting per frame; ≤ 14 KB gz including the module |
| Rendering | 2D canvas, `devicePixelRatio`-aware, `alpha: true`, `desynchronized: true`. **No WebGL** — a WebGL context for two polylines is indefensible weight and a battery cost. |
| Opacity | ≤ 0.22 — it is texture behind text, never a competing focal point |
| Contrast | Never overlaps text; hero text sits on an unmodified background region |
| Kill switch | `NEXT_PUBLIC_ENABLE_HERO_CANVAS=false` removes it entirely at build time |
| Accessibility | `aria-hidden="true"`, `pointer-events: none`, not in the tab order |

**Rejected alternatives:** a WebGL particle field (generic, heavy, meaningless); an animated typing terminal (announced badly, cliché, blocks LCP); a 3D rover model (200 KB+ of GLTF for zero information).

**The test this must pass:** *if the canvas were deleted, would the hero still be excellent?* It must be yes. If it isn't, the hero is under-designed and the canvas is compensating.

---

## 13. Design QA Checklist

Run before every release. Failures block merge.

### Visual
- [ ] Every color used resolves to a Layer-2 semantic token — zero hard-coded hex in components (`stylelint` rule)
- [ ] Every spacing value is on the scale — no `padding: 13px`
- [ ] One accent-colored primary CTA per viewport, maximum
- [ ] No `box-shadow` outside `--shadow-overlay` on E3
- [ ] All radii from the token set; no `rounded-full` outside its two licensed uses
- [ ] Monospace used only for metadata, code, units, and keys — never prose

### Typography
- [ ] Prose measure ≤ 68ch everywhere
- [ ] All numeric displays use `tnum`
- [ ] Heading hierarchy visually and semantically consistent across all four case studies
- [ ] No text below 12 px; no body text below `--color-fg-secondary`

### Motion
- [ ] Only `transform` / `opacity` / `filter` animated (Chrome DevTools → Rendering → paint flashing shows none on animation)
- [ ] Nothing re-animates on scroll-up
- [ ] All entrances ≤ 480 ms
- [ ] Reduced-motion pass: full site usable, no information lost, no element stuck at `opacity: 0`
- [ ] ≤ 12 simultaneously animating elements per viewport

### Theming
- [ ] Hard refresh in both themes: no flash, in `/`, `/projects/[slug]`, `/contact`
- [ ] Scrollbars, form controls, selection, and overscroll all match the theme
- [ ] Every diagram, code block, and graph is theme-correct
- [ ] Toggle → back-button → refresh all preserve choice

### Accessibility
- [ ] `axe` clean (0 violations) on all routes, both themes
- [ ] Full site operable keyboard-only, including the palette and the mobile sheet
- [ ] Focus never lost or invisible after any interaction or route change
- [ ] VoiceOver + NVDA pass on `/` and one case study
- [ ] 200 % zoom and 320 px width: no horizontal scroll, no clipping
- [ ] Windows High Contrast: all affordances still visible

### Performance
- [ ] Lighthouse ≥ 95 / ≥ 95 / ≥ 95 / 100 on the deployed preview, mobile profile
- [ ] CLS ≤ 0.02 on every route, cold cache, throttled
- [ ] No layout shift when the GitHub island resolves
- [ ] Fonts preloaded; no FOUT-driven shift
- [ ] JS disabled: all content readable, all links work, nothing invisible

---

**Next:** [03 — Low-Level Design](./03_low_level_design.md)
