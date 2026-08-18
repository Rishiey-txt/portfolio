# 03 — Low-Level Design (LLD)

Detailed mechanics for every non-trivial flow. Each section states the contract, the happy path, the failure modes, and the UI consequence — because in this project a backend failure mode is a **design** problem first.

**Related:** [01 — HLD](./01_high_level_architecture.md) · [08 — API Design](./08_api_design.md) · [02 — Design System](./02_ui_ux_design_system.md)

---

## 1. Rendering Strategy per Route

### 1.1 Route table

| Route | Segment config | Data source | Client JS shipped | Notes |
| --- | --- | --- | --- | --- |
| `/` | `dynamic = "force-static"`, `experimental_ppr = true`, `revalidate = 3600` | Velite content (build) + GitHub island (RSC fetch) | Nav, ThemeToggle, StatBlock count-up, reveal variants, lazy palette | LCP element is static HTML |
| `/projects` | `force-static` | Velite | + filter state, `AnimatePresence` layout | Filter state in URL |
| `/projects/[slug]` | `force-static` + `generateStaticParams` + `dynamicParams = false` | Velite MDX | Minimal: TOC observer, count-up, copy buttons | Shiki + Mermaid pre-rendered |
| `/about` | `force-static` | Velite | Reveal, skill-matrix highlight | |
| `/resume` | `force-static` | Velite | Almost none | Print stylesheet included |
| `/contact` | `force-static` shell | — | Form island + Turnstile | |
| `/og/[...slug]` | `runtime = "edge"` | Velite (inlined at build into the route module) | n/a | `ImageResponse` |
| `/api/v1/github/stats` | `runtime = "nodejs"`, `dynamic = "force-dynamic"` | GitHub GraphQL | n/a | |
| `/api/v1/contact` | `runtime = "nodejs"`, `dynamic = "force-dynamic"` | — | n/a | |
| `/api/v1/vitals` | `runtime = "edge"` | — | n/a | |
| `sitemap.xml`, `robots.txt`, `rss.xml` | static | Velite | n/a | |

### 1.2 Server/Client component boundary

The rule: **a component becomes a Client Component only when it needs an event handler, a browser API, or `useState`/`useEffect` — and the `"use client"` boundary is pushed as deep as possible.**

```
app/page.tsx                      [server]
├── <Nav />                       [server shell]
│   ├── <NavLinks />              [server]  — plain <Link>s
│   ├── <PaletteTrigger />        [client]  — keydown listener, ~1 KB
│   └── <ThemeToggle />           [client]  — ~2 KB
├── <Hero />                      [server]
│   ├── <RevealGroup>             [client]  — thin motion wrapper, children stay RSC
│   │   └── {children}            [server]  — h1, p, CTAs render on the server
│   └── <StatRail />              [server]
│       └── <StatBlock />         [client]  — only the animating <span> is client
├── <SelectedWork />              [server]  — reads Velite directly
│   └── <ProjectCard />           [server]  — CSS-only hover; motion via CSS, not JS
├── <Suspense fallback={<GitHubPanelSkeleton />}>
│   └── <GitHubPanel />           [server]  — async RSC, streams
├── <SkillMatrix />               [server]  — :has() cross-highlight, no JS
└── <Footer />                    [server]
    └── <VitalsBadge />           [client]  — web-vitals observer, deferred
```

**Key technique — the motion wrapper pattern.** `<RevealGroup>` is a Client Component that accepts `children` as a prop. Children passed from a Server Component are serialized RSC output, *not* re-rendered on the client. This gives us Motion's declarative API on top of server-rendered markup, and the hero's `<h1>` never becomes client JS.

```tsx
// src/components/motion/reveal-group.tsx
"use client";
import { motion, useReducedMotion } from "motion/react";
import { reveal, staggerParent, fadeOnly } from "@/lib/motion";

export function RevealGroup({
  children, stagger = 0.055, as: As = "div",
}: { children: React.ReactNode; stagger?: number; as?: React.ElementType }) {
  const reduced = useReducedMotion();
  const MotionAs = motion.create(As);
  return (
    <MotionAs
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      variants={staggerParent(reduced ? 0.02 : stagger)}
    >
      {children}
    </MotionAs>
  );
}
```

**`ProjectCard` deliberately uses zero JS.** Its hover lift, accent hairline, and arrow slide are CSS transitions on `transform`/`opacity` driven by `:hover`/`:focus-within`. Motion is used only where CSS cannot express the interaction (shared-element morph on navigation, which mounts on the destination route).

### 1.3 Page-transition machinery

```tsx
// src/app/template.tsx  — re-mounts on every route change
"use client";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { routeVariants } from "@/lib/motion";

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={pathname}
        id="main"
        variants={routeVariants}
        initial="initial" animate="animate" exit="exit"
        onAnimationStart={(d) => { if (d === "exit") document.body.dataset.navigating = "1"; }}
        onAnimationComplete={(d) => {
          if (d === "animate") {
            delete document.body.dataset.navigating;
            focusPageHeading();          // a11y: move focus to <h1 tabindex="-1">
            announceRoute(document.title);
          }
        }}
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}
```

**Scroll restoration order (this ordering matters and is a common bug):**
1. `exit` animation runs (140 ms).
2. New route commits; `window.scrollTo({ top: 0, behavior: "instant" })` fires **before** the enter animation's first frame — otherwise the user sees the new page slide in and then jump.
3. `enter` animation runs (320 ms).
4. Focus moves to `<h1>`; `role="status"` region announces the new page title.

For back/forward navigation, `history.scrollRestoration = "manual"` and the previous scroll offset is restored in step 2 instead of `0`.

**Total perceived transition: 460 ms.** Budgeted against `--dur-slower`.

---

## 2. Content Pipeline (build time)

```mermaid
flowchart LR
    A["content/projects/*.mdx<br/>content/*.ts"] --> B["Velite<br/>velite.config.ts"]
    B --> C{"Zod validation"}
    C -->|fail| D["Build error<br/>path + field + reason"]
    C -->|pass| E["MDX → JS<br/>remark/rehype chain"]
    E --> F["rehype-slug<br/>rehype-autolink-headings"]
    F --> G["rehype-pretty-code<br/>Shiki dual-theme"]
    G --> H["rehype-mermaid<br/>→ static SVG"]
    H --> I["Post-process<br/>hex → CSS vars"]
    I --> J[".velite/index.mjs<br/>+ .velite/index.d.ts"]
    J --> K["Imported by RSCs<br/>fully typed"]
    J --> L["search-index.json<br/>for ⌘K"]
    J --> M["sitemap · rss · OG params"]

    style D fill:#2d1214,stroke:#f85149,color:#e6edf3
```

**Velite schema (abridged; full models in [07](./07_data_models.md)):**

```ts
// velite.config.ts
import { defineCollection, defineConfig, s } from "velite";

const metric = s.object({
  key:       s.string(),
  value:     s.number(),
  unit:      s.string().default(""),
  precision: s.number().int().min(0).max(2).default(1),
  label:     s.string().max(48),
  context:   s.string().min(8).max(120),   // ← P2 enforced by the schema
  emphasis:  s.enum(["primary", "default"]).default("default"),
  baseline:  s.object({ value: s.number(), label: s.string() }).optional(),
});

const projects = defineCollection({
  name: "Project",
  pattern: "projects/**/*.mdx",
  schema: s
    .object({
      slug:        s.slug("projects"),
      title:       s.string().max(64),
      tagline:     s.string().max(120),
      summary:     s.string().max(280),
      domain:      s.enum(["robotics", "computer-vision", "backend", "ai-ml", "full-stack"]),
      role:        s.string(),
      period:      s.object({ start: s.isodate(), end: s.isodate().optional() }),
      featured:    s.boolean().default(false),
      order:       s.number().int(),
      stack:       s.array(s.string()).min(1),
      metrics:     s.array(metric).min(1).max(6),
      links:       s.object({ repo: s.string().url().optional(),
                              demo: s.string().url().optional() }).default({}),
      diagram:     s.string().optional(),
      body:        s.mdx(),
      toc:         s.toc(),
      readingTime: s.number().optional(),
    })
    .transform((d) => ({ ...d, permalink: `/projects/${d.slug}` })),
});

export default defineConfig({
  root: "content",
  collections: { projects /* , plus profile, skills, experience, … */ },
  mdx: { rehypePlugins: [/* … */] },
});
```

**Failure behaviour is deliberate:** a project whose `metrics[].context` is under 8 characters fails the build with a file path and field name. The design principle (*every number carries provenance*) is enforced by the type system, not by discipline.

---

## 3. GitHub Stats Flow

### 3.1 Contract

```
GET /api/v1/github/stats
→ 200 { data: GitHubStats, meta: { source, generatedAt, stale, ttl } }
```

See [08 §3](./08_api_design.md) for the full payload shape.

### 3.2 Cache topology

| Tier | Store | TTL | Purpose |
| --- | --- | --- | --- |
| T0 | Lambda module-scope `Map` | 60 s | Absorbs bursts within one warm instance; zero network |
| T1 | Upstash Redis `gh:stats:v1` | 3600 s | Cross-instance freshness |
| T1s | Upstash Redis `gh:stats:v1:stale` | 7 d | Last-known-good, served when GitHub fails |
| T2 | `public/data/github-snapshot.json` | rebuilt daily by CI | Cold-start floor; ships with the deployment |
| CDN | `s-maxage=3600, stale-while-revalidate=86400` | — | Edge absorbs nearly all traffic |

Effective origin call rate: **≤ 24 GitHub requests/day** against a 5 000/hr authenticated budget.

### 3.3 Implementation

```ts
// src/server/github/service.ts
import "server-only";
import { Redis } from "@upstash/redis";
import { GitHubStatsSchema, type GitHubStats } from "@/lib/schemas/github";
import snapshot from "@/../public/data/github-snapshot.json";

const KEY = "gh:stats:v1";
const STALE_KEY = `${KEY}:stale`;
const TTL = 3600;
const STALE_TTL = 60 * 60 * 24 * 7;
const TIMEOUT_MS = 2500;

const redis = Redis.fromEnv();
let mem: { at: number; data: GitHubStats } | null = null;

export type StatsResult = {
  data: GitHubStats;
  source: "memory" | "redis" | "github" | "stale" | "snapshot";
  stale: boolean;
};

export async function getGitHubStats(): Promise<StatsResult> {
  // T0
  if (mem && Date.now() - mem.at < 60_000) {
    return { data: mem.data, source: "memory", stale: false };
  }

  // T1
  try {
    const cached = await redis.get<GitHubStats>(KEY);
    if (cached) {
      mem = { at: Date.now(), data: cached };
      return { data: cached, source: "redis", stale: false };
    }
  } catch (err) {
    logWarn("github.redis_read_failed", err);   // Redis down must not break the page
  }

  // Origin
  try {
    const fresh = await fetchFromGitHub();
    mem = { at: Date.now(), data: fresh };
    void redis.setex(KEY, TTL, fresh).catch(() => {});
    void redis.setex(STALE_KEY, STALE_TTL, fresh).catch(() => {});
    return { data: fresh, source: "github", stale: false };
  } catch (err) {
    logError("github.fetch_failed", err);
  }

  // T1s
  try {
    const stale = await redis.get<GitHubStats>(STALE_KEY);
    if (stale) return { data: stale, source: "stale", stale: true };
  } catch { /* fall through */ }

  // T2 — always succeeds
  return {
    data: GitHubStatsSchema.parse(snapshot),
    source: "snapshot",
    stale: true,
  };
}
```

### 3.4 GraphQL query

One request fetches everything — REST would need 3+ calls (user, repos, and the contribution calendar isn't in REST at all).

```graphql
query PortfolioStats($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    name
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount contributionLevel }
        }
      }
      totalCommitContributions
      totalPullRequestContributions
      restrictedContributionsCount
    }
    repositories(
      first: 12
      privacy: PUBLIC
      isFork: false
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        description
        url
        stargazerCount
        forkCount
        pushedAt
        primaryLanguage { name color }
        repositoryTopics(first: 6) { nodes { topic { name } } }
      }
    }
  }
}
```

```ts
async function fetchFromGitHub(): Promise<GitHubStats> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      signal: ac.signal,
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "maharishi-portfolio/1.0",
      },
      body: JSON.stringify({ query: QUERY, variables: {
        login: "Rishiey-txt",
        from: new Date(Date.now() - 365 * 864e5).toISOString(),
        to: new Date().toISOString(),
      }}),
      cache: "no-store",
    });

    if (res.status === 401) throw new GitHubError("AUTH", "Token invalid or expired");
    if (res.status === 403 || res.status === 429) {
      throw new GitHubError("RATE_LIMIT", res.headers.get("x-ratelimit-reset") ?? "");
    }
    if (!res.ok) throw new GitHubError("UPSTREAM", `HTTP ${res.status}`);

    const json = await res.json();
    if (json.errors?.length) throw new GitHubError("GRAPHQL", json.errors[0].message);

    return GitHubStatsSchema.parse(normalize(json.data.user));  // never trust upstream shape
  } finally {
    clearTimeout(t);
  }
}
```

### 3.5 Error taxonomy → UI consequence

| Failure | Server behaviour | What the visitor sees |
| --- | --- | --- |
| Redis unreachable | Log warn, skip cache, hit GitHub | Nothing — identical UI, slightly slower first render |
| GitHub 403 rate-limited | Serve `stale` | Full graph + a muted mono `cached` chip and `synced 3h ago` |
| GitHub 401 (token revoked/expired) | Serve `stale` → `snapshot`; **alert** | Full graph from snapshot, `cached` chip |
| GitHub 5xx / timeout > 2.5 s | Serve `stale` → `snapshot` | Full graph, `cached` chip |
| Response fails Zod | Treat as upstream failure; log the parse error | Full graph from stale/snapshot |
| Everything fails | Impossible — snapshot is a build artifact bundled in the deployment | — |

> **Design rule:** the GitHub panel has **no error state and no empty state.** Both are design failures. The only variation is a small, honest staleness label.

### 3.6 Contribution grid rendering

Server-rendered SVG, `<rect>` per day, `fill` from `--color-grid-{level}`:

```tsx
<svg role="img" viewBox={`0 0 ${W} ${H}`} className="w-full"
     aria-label={`GitHub contribution graph: ${total} contributions in the last year.`}>
  {weeks.map((week, wi) =>
    week.days.map((day, di) => (
      <rect key={day.date}
            x={wi * 14} y={di * 14} width={11} height={11} rx={2}
            fill={`var(--color-grid-${day.level})`}
            aria-hidden="true">
        <title>{`${day.count} contributions on ${fmt(day.date)}`}</title>
      </rect>
    )),
  )}
</svg>
<VisuallyHidden>
  <table><caption>Contributions by month</caption>{/* … */}</table>
</VisuallyHidden>
```

The container reserves height via `aspect-ratio` so `<GitHubPanelSkeleton />` is dimensionally identical → **CLS contribution 0.000.**

---

## 4. Contact Form Flow

### 4.1 End-to-end sequence

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant F as ContactForm (client)
    participant T as Turnstile
    participant A as POST /api/v1/contact
    participant KV as Upstash rate limiter
    participant R as Resend
    participant M as maharishi6002@gmail.com

    U->>F: focuses first field
    F->>F: record mountedAt → dwell timer starts
    U->>F: types; Zod validates onBlur
    U->>F: submit
    F->>F: client-side Zod parse
    alt invalid
        F-->>U: inline errors, focus first invalid field
    else valid
        F->>T: execute() → token
        T-->>F: cf-turnstile-response
        F->>A: POST { ...fields, token, elapsedMs }
        A->>A: Zod parse (server = source of truth)
        A->>A: honeypot check + elapsedMs >= 2500
        alt bot signal
            A-->>F: 202 { data: { accepted: true } }   %% silent drop
        else human
            A->>T: siteverify(token, remoteip)
            T-->>A: { success }
            alt token invalid
                A-->>F: 400 TURNSTILE_FAILED
            else
                A->>KV: limit(sha256(ip + salt))
                alt over limit
                    KV-->>A: blocked
                    A-->>F: 429 + Retry-After
                else
                    A->>A: sanitize + normalize
                    A->>R: emails.send(...)
                    R-->>A: { id }
                    A-->>F: 200 { data: { id, receivedAt } }
                    R->>M: delivered, reply-to = sender
                end
            end
        end
    end
    F-->>U: success block replaces form, receives focus
```

### 4.2 Shared schema

```ts
// src/lib/schemas/contact.ts — imported by BOTH client and route handler
import { z } from "zod";

export const ContactSchema = z.object({
  name:    z.string().trim().min(2, "Please enter your name").max(80),
  email:   z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
  subject: z.string().trim().max(120).optional().or(z.literal("")),
  message: z.string().trim()
             .min(20, "A little more detail helps — 20 characters minimum")
             .max(2000, "Please keep it under 2 000 characters"),
  // anti-bot
  company:   z.literal("").optional(),      // honeypot: must be empty
  elapsedMs: z.number().int().nonnegative(),
  token:     z.string().min(10),            // Turnstile
});

export type ContactInput = z.infer<typeof ContactSchema>;
```

Single-source validation means the client error copy and the server error copy are literally the same strings — no drift, no "it passed on the client and failed on the server."

### 4.3 Rate limiting

```ts
// src/server/rate-limit.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

/** Per-IP: 3 messages / 10 minutes, sliding window. */
export const perIp = new Ratelimit({
  redis, analytics: true, prefix: "rl:contact:ip",
  limiter: Ratelimit.slidingWindow(3, "10 m"),
});

/** Global circuit breaker: 20 / day across all senders.
    Protects the Resend free-tier quota from a distributed flood. */
export const global = new Ratelimit({
  redis, prefix: "rl:contact:global",
  limiter: Ratelimit.fixedWindow(20, "1 d"),
});
```

IPs are **hashed before use as a key**: `sha256(ip + RATE_LIMIT_SALT).slice(0, 32)`. Raw IPs are never stored or logged — this keeps the endpoint out of GDPR-relevant personal-data storage while preserving the limiting property.

If Redis is unreachable, the limiter **fails closed** for the global limit and **fails open** for the per-IP limit, with a warn log. Rationale: a Redis outage shouldn't block a legitimate recruiter, but it also shouldn't uncap total spend.

### 4.4 Sanitization

```ts
function sanitize(input: ContactInput) {
  const strip = (s: string) =>
    s.replace(/<[^>]*>/g, "")                    // no markup reaches the email
     .replace(/[ --]/g, "")  // control chars
     .replace(/(\r\n|\r|\n){3,}/g, "\n\n")       // collapse spam padding
     .trim();

  return {
    name:    strip(input.name).slice(0, 80),
    email:   input.email,                         // already Zod-validated + lowercased
    subject: strip(input.subject ?? "").slice(0, 120) || "New portfolio message",
    message: strip(input.message).slice(0, 2000),
  };
}
```

**Header-injection defence:** `name` and `subject` are additionally checked for `\r`/`\n` (already stripped) before being interpolated into the email subject. The `From` address is **always** a verified domain sender (`onboarding@resend.dev`) — the visitor's address goes in `reply_to` only. Setting a user-supplied `From` is what gets a domain's sending reputation destroyed.

### 4.5 Client submission state machine

```
        ┌───────┐  submit + valid   ┌──────────┐
        │ idle  │──────────────────▶│ verifying│  (Turnstile execute)
        └───┬───┘                   └────┬─────┘
            │ submit + invalid           │ token
            ▼                            ▼
        ┌────────┐                  ┌──────────┐
        │ invalid│                  │submitting│  (button locked width, aria-busy)
        └────────┘                  └────┬─────┘
                              200 │      │ 4xx/5xx
                                  ▼      ▼
                            ┌────────┐ ┌───────┐
                            │success │ │ error │  (banner focused; values preserved)
                            └────────┘ └───┬───┘
                                           │ retry
                                           └──▶ idle
```

`submitting` has a **minimum visible duration of 400 ms**. A sub-100 ms response causes a flash that reads as "nothing happened"; holding the state briefly makes the interaction legible. This is a deliberate design decision, documented so nobody "optimizes" it away.

Network failure (`fetch` rejects) is handled distinctly from an HTTP error: *"Couldn't reach the server. Your message is still here — check your connection and try again."* — and the form values are never cleared on any failure path.

---

## 5. Theme-Switch Flow

```mermaid
stateDiagram-v2
    [*] --> Boot
    Boot --> Resolve: inline <head> script
    Resolve --> Dark: stored="dark" OR (no store AND system≠light)
    Resolve --> Light: stored="light" OR (no store AND system=light)

    Dark --> Transitioning: user activates toggle
    Light --> Transitioning: user activates toggle

    Transitioning --> CheckVT: startViewTransition available?
    CheckVT --> CircularReveal: yes AND motion allowed
    CheckVT --> InstantSwap: no OR prefers-reduced-motion

    CircularReveal --> Committed: 480ms
    InstantSwap --> Committed: 0ms

    Committed --> Persist: localStorage.setItem("theme", next)
    Persist --> Announce: role=status "Light theme"
    Announce --> Dark: next=dark
    Announce --> Light: next=light

    note right of Boot
      ~380B blocking script.
      Runs before first paint.
      Sets data-theme + color-scheme.
      This is the entire anti-FOUC mechanism.
    end note
```

**Ordering guarantees:**
1. The boot script runs **before** the stylesheet is applied to any painted pixel, so `:root[data-theme]` is already correct at first style resolution.
2. `flushSync` inside the `startViewTransition` callback is mandatory — React 19's async rendering would otherwise commit the DOM change *after* the transition snapshot, producing a no-op animation.
3. `localStorage` writes happen **after** commit, off the critical path.
4. System-preference changes are observed with `matchMedia(...).addEventListener("change")` and applied **only when `stored === "system"`.**

**Cross-tab sync:** a `storage` event listener applies the change in other open tabs without a reload.

---

## 6. Command Palette Flow

### 6.1 Loading strategy

```ts
// src/components/palette/palette-trigger.tsx
"use client";
const Palette = dynamic(() => import("./command-palette"), { ssr: false });

export function PaletteTrigger() {
  const [open, setOpen] = useState(false);
  const [primed, setPrimed] = useState(false);   // has the chunk been prefetched?

  useEffect(() => {
    const prime = () => setPrimed(true);
    // Prefetch on the FIRST modifier keydown or on nav hover — the chunk is
    // warm before the user completes ⌘K.
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) prime();
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) ||
          (e.key === "/" && !isEditable(e.target))) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerover", prime, { once: true });
    return () => { window.removeEventListener("keydown", onKey);
                   window.removeEventListener("pointerover", prime); };
  }, []);

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Open command palette"
              aria-keyshortcuts="Meta+K Control+K">
        <Kbd>⌘</Kbd><Kbd>K</Kbd>
      </button>
      {(primed || open) && <Palette open={open} onOpenChange={setOpen} />}
    </>
  );
}
```

Net effect: **0 KB on initial load**, and by the time a user presses ⌘K the module is almost always already parsed.

### 6.2 Search index

Generated at build from Velite output:

```jsonc
// public/data/search-index.json  (~6 KB, ~1.8 KB gz)
[
  { "id": "p:advanced-lane-follower", "type": "project",
    "title": "Advanced Lane Follower",
    "subtitle": "97.9% accuracy · 20 Hz control loop",
    "keywords": ["opencv","numpy","pyserial","pure pursuit","ackermann","robotics","python"],
    "href": "/projects/advanced-lane-follower" },
  { "id": "p:aura", "type": "project",
    "title": "AURA — Local AI Voice Support Companion",
    "subtitle": "Offline · FastAPI · Ollama · Kokoro-82M",
    "keywords": ["ollama","fastapi","nextjs","tts","privacy","apple silicon","llm"],
    "href": "/projects/aura-voice-companion" },
  { "id": "a:copy-email", "type": "action",
    "title": "Copy email", "subtitle": "maharishi6002@gmail.com" }
  // …pages, skills, actions
]
```

Matching: `cmdk`'s built-in command scoring, extended with a custom `filter` that also scores against `keywords` and `subtitle`. Typing `ros` surfaces the Rover Perception Pipeline; typing `97` surfaces the Lane Follower via its subtitle.

### 6.3 Keyboard contract

| Key | Behaviour |
| --- | --- |
| `⌘K` / `Ctrl+K` | Toggle open (works from any route, including inside inputs) |
| `/` | Open — **suppressed** when focus is in an `input`, `textarea`, or `contenteditable` |
| `↑` `↓` | Move selection; wraps at ends; scrolls the active row into view |
| `Home` / `End` | Jump to first/last result |
| `Enter` | Activate; navigation closes then routes, actions run then close |
| `Esc` | Close; focus returns to the trigger |
| `Tab` | Trapped inside the dialog |

### 6.4 Focus lifecycle

```
open  → store document.activeElement
      → set `inert` on #__next siblings
      → move focus to the search input
      → trap Tab within the dialog

close → remove `inert`
      → restore focus to the stored element (if still in the DOM,
        else fall back to the palette trigger)
      → if the action navigated, focus moves to the new page <h1> instead
```

---

## 7. Scroll-Reveal & Intersection Machinery

A single shared `IntersectionObserver` per threshold configuration, not one per element — 40 sections × 1 observer each is a measurable main-thread cost.

```ts
// src/lib/use-reveal.ts
const registry = new Map<string, IntersectionObserver>();

function getObserver(margin: string) {
  let io = registry.get(margin);
  if (!io) {
    io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          (e.target as HTMLElement).dataset.revealed = "1";
          io!.unobserve(e.target);           // once-only; never re-animate
        }
      }),
      { rootMargin: margin, threshold: 0.01 },
    );
    registry.set(margin, io);
  }
  return io;
}
```

The `data-revealed` attribute drives a pure-CSS transition for simple reveals, keeping Motion out of the bundle for most sections:

```css
[data-reveal] { opacity: 0; transform: translateY(12px);
                transition: opacity var(--dur-slow) var(--ease-out),
                            transform var(--dur-slow) var(--ease-out); }
[data-reveal][data-revealed] { opacity: 1; transform: none; }

/* No-JS and reduced-motion safety nets */
@media (prefers-reduced-motion: reduce) { [data-reveal] { opacity: 1; transform: none; } }
```

```html
<!-- If JS never runs, nothing stays hidden. -->
<noscript><style>[data-reveal]{opacity:1;transform:none}</style></noscript>
```

**Case-study TOC** uses a second observer with `rootMargin: "-20% 0px -70% 0px"` — a 10 % band in the upper-middle of the viewport, so the "current section" changes when a heading reaches a natural reading position rather than when it touches the top edge.

---

## 8. Web Vitals Flow

```ts
// src/components/analytics/vitals-reporter.tsx
"use client";
import { onCLS, onINP, onLCP, onFCP, onTTFB } from "web-vitals/attribution";

export function VitalsReporter() {
  useEffect(() => {
    const send = (m: Metric) => {
      // 1. Local: feed the footer badge
      window.dispatchEvent(new CustomEvent("vitals", { detail: m }));
      // 2. Remote: beacon, never blocking, sampled at 25% in production
      if (Math.random() > 0.25) return;
      const body = JSON.stringify({
        name: m.name, value: Math.round(m.value), rating: m.rating,
        path: location.pathname, id: m.id,
        attribution: pickAttribution(m),
      });
      navigator.sendBeacon?.("/api/v1/vitals", body) ??
        fetch("/api/v1/vitals", { body, method: "POST", keepalive: true });
    };
    onLCP(send); onCLS(send); onINP(send); onFCP(send); onTTFB(send);
  }, []);
  return null;
}
```

`<VitalsBadge>` listens for the `vitals` event and renders `LCP 0.9s · CLS 0.00 · INP 32ms` in the footer. It renders `—` placeholders at fixed width from the first paint, so resolving metrics never shift layout. The badge shows **this page load's real measurements** — not a cached Lighthouse score — which is both more honest and more impressive.

---

## 9. Error Boundaries & Fallbacks

| Scope | File | Behaviour |
| --- | --- | --- |
| Route segment | `app/**/error.tsx` | Client boundary; renders a designed error state (not a stack trace) with a "Try again" `reset()` button and a link home. Logged with the digest. |
| Global | `app/global-error.tsx` | Replaces the root layout; minimal inline-styled fallback (cannot rely on the design system loading) |
| Not found | `app/not-found.tsx` | Designed 404 with the ⌘K prompt and links to all four projects — a 404 is a navigation opportunity |
| Island failure | `<ErrorBoundary>` around `<GitHubPanel>` | Falls back to the snapshot-rendered graph; never an error UI |
| Form failure | In-component | Inline banner, values preserved |
| Hydration mismatch | Prevented structurally | No `Date.now()`, `Math.random()`, or locale-dependent formatting in render; dates formatted with a fixed `Intl` locale and timezone |

---

**Next:** [04 — System Components & Modules](./04_system_components_modules.md)
