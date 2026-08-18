# maharishi.is-a.dev

Personal engineering portfolio for **Maharishi M** — computer vision, robotics, and backend.

Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4. No database, no CMS,
no component library — every component is custom, and all content lives in typed modules.

## Develop

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

| Command | Does |
| --- | --- |
| `pnpm dev` | Dev server with Turbopack |
| `pnpm build` | Production build — **stop the dev server first**, they share `.next` |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint |
| `pnpm verify` | typecheck + lint + build |

## Structure

```
content/          Typed content modules — the only folder edited regularly
  profile.ts        name, tagline, about copy, socials
  projects.ts       all four projects + their case-study sections
  skills.ts         stack, grouped by category, with icon keys
  experience.ts     timeline entries
  site.ts           nav, SEO defaults
src/
  app/              Routes. / and /projects/[slug]
  components/
    ui/             Presentational primitives (Icon)
    features/       Page sections (header, cards, stack, timeline, contact)
    motion/         Client islands: scroll effects, pure-pursuit hero canvas
  lib/
    icons.ts        Brand icon resolver — server only, imports simple-icons
    glyphs.ts       Generic glyphs — no heavy imports, safe for client components
    motion.ts       TS mirror of the CSS motion tokens
  styles/
    tokens.css      @theme primitives
    themes.css      Semantic colours: light default, dark remap
    globals.css     Everything else
public/           Derived assets (avatar, résumé PDF)
assets/source/    Originals — full-size headshot, source résumé (gitignored)
docs/             Technical specification, 14 documents (gitignored)
```

## Adding a project

Append to `content/projects.ts`. Give it a `sections` array and it gets a case-study page,
a static route, a table of contents and a link from the home card — no component changes.
`metrics` adds stat tiles; the optional `budget` field adds a measured-against-budget bar.

Contributor notes and the decisions behind the design system are in [CLAUDE.md](./CLAUDE.md).
