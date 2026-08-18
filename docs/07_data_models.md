# 07 — Data Models

Schemas for every entity, matching Maharishi M's real résumé fields. Authored as **Zod schemas** so a single definition provides build-time validation, TypeScript types, and runtime parsing of API payloads.

**Related:** [06 — Project Structure §7](./06_project_structure.md) · [04 — Content Layer](./04_system_components_modules.md)

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    PROFILE ||--o{ SOCIAL_LINK : "has"
    PROFILE ||--|| AVAILABILITY : "declares"
    PROFILE ||--o{ EDUCATION : "holds"
    PROFILE ||--o{ EXPERIENCE : "holds"
    PROFILE ||--o{ LEADERSHIP : "holds"
    PROFILE ||--o{ CERTIFICATION : "holds"

    SKILL_CATEGORY ||--|{ SKILL : "contains"
    SKILL }o--o{ PROJECT : "evidenced-by (usedIn)"

    PROJECT ||--|{ METRIC : "reports"
    PROJECT ||--o{ PROJECT_LINK : "exposes"
    PROJECT ||--o| DIAGRAM : "illustrated-by"
    PROJECT ||--|{ TOC_ENTRY : "generates"
    PROJECT }o--|| DOMAIN : "classified-as"

    METRIC ||--o| BASELINE : "compared-against"

    EXPERIENCE ||--o{ HIGHLIGHT : "lists"
    EXPERIENCE }o--o{ SKILL : "applies"

    SITE_CONFIG ||--|{ NAV_ITEM : "defines"
    SITE_CONFIG ||--|| SEO_DEFAULTS : "defines"
    SITE_CONFIG ||--|| FEATURE_FLAGS : "defines"

    CONTACT_MESSAGE }o--|| PROFILE : "addressed-to"
    GITHUB_STATS ||--|{ CONTRIBUTION_DAY : "aggregates"
    GITHUB_STATS ||--o{ REPOSITORY : "summarises"

    PROFILE {
        string name PK
        string title
        string_array specialties
        string tagline
        string summary
        string location
        string email
        string resumeUrl
    }
    PROJECT {
        string slug PK
        string title
        string tagline
        string summary
        enum   domain
        string role
        date   periodStart
        date   periodEnd
        bool   featured
        int    order
        string_array stack
        string body
        int    readingTime
    }
    METRIC {
        string key PK
        number value
        string unit
        int    precision
        string label
        string context
        enum   emphasis
    }
    SKILL {
        string name PK
        enum   level
        string_array usedIn FK
    }
    EXPERIENCE {
        string id PK
        string role
        string organization
        string team
        date   startDate
        date   endDate
        bool   current
        string_array highlights
    }
    EDUCATION {
        string id PK
        string institution
        string degree
        string field
        number gpa
        date   startDate
        date   expectedEnd
        string_array activities
    }
    CERTIFICATION {
        string id PK
        string name
        string issuer
        int    year
        enum   kind
    }
    LEADERSHIP {
        string id PK
        string role
        string event
        string scope
        date   date
    }
    CONTACT_MESSAGE {
        string name
        string email
        string subject
        string message
        int    elapsedMs
        string token
    }
    GITHUB_STATS {
        string login PK
        int    totalContributions
        int    publicRepos
        date   generatedAt
    }
```

> **Note on `CONTACT_MESSAGE`:** it is a **transport DTO, not a persisted entity.** Nothing is stored — the message is validated, sanitized, emailed, and discarded. Modelling it formally still matters: it defines the API contract and the client/server shared validation.

---

## 2. Shared Primitives

```ts
// src/lib/schemas/primitives.ts
import { z } from "zod";

export const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "kebab-case required");
export const ISODate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
export const HttpUrl = z.string().url().startsWith("https://");

export const Period = z
  .object({ start: ISODate, end: ISODate.optional() })
  .refine((p) => !p.end || p.end >= p.start, "end must not precede start")
  .transform((p) => ({ ...p, current: p.end === undefined }));

export const SkillLevel = z.enum(["foundational", "intermediate", "advanced"]);
export const Domain = z.enum([
  "robotics", "computer-vision", "backend", "ai-ml", "full-stack",
]);
```

---

## 3. Profile

```ts
// src/lib/schemas/content.ts
export const SocialLinkSchema = z.object({
  platform: z.enum(["github", "linkedin", "email", "x", "leetcode"]),
  handle: z.string().min(1),
  url: z.string().url(),
  label: z.string().optional(),          // accessible name override
});

export const AvailabilitySchema = z.object({
  status: z.enum(["seeking", "open", "unavailable"]),
  note: z.string().max(80),              // rendered as a mono chip in the hero
});

export const ProfileSchema = z.object({
  name: z.string(),
  title: z.string(),
  /** Rendered as "Backend · Computer Vision · Robotics" */
  specialties: z.array(z.string()).min(1).max(4),
  tagline: z.string().max(240),          // hero lead
  summary: z.string().max(400),          // /about opener + meta description source
  location: z.string(),
  email: z.string().email(),
  resumeUrl: z.string(),
  socials: z.array(SocialLinkSchema).min(1),
  availability: AvailabilitySchema.optional(),
});

export type Profile = z.infer<typeof ProfileSchema>;
```

**Real instance** — see [06 §7](./06_project_structure.md).

---

## 4. Project & Metric

The most important model on the site. `Metric` is designed so that **`<StatBlock>` cannot render an unsourced number** ([02 §7.4](./02_ui_ux_design_system.md), principle P2).

```ts
export const BaselineSchema = z.object({
  value: z.number(),
  label: z.string().max(24),             // e.g. "Budget", "Cloud baseline"
});

export const MetricSchema = z.object({
  /** Stable id — referenced by <StatGroup metrics={["accuracy", …]} /> in MDX. */
  key: Slug,
  /** Must be numeric so it can animate and so it can be compared. */
  value: z.number(),
  /** "%", "Hz", "ms", "fps", "s", "×", "" */
  unit: z.string().max(6).default(""),
  /** Decimal places — fixes the rendered box width during count-up. */
  precision: z.number().int().min(0).max(2).default(1),
  label: z.string().max(48),
  /** Provenance. REQUIRED — this is the design principle encoded as a schema. */
  context: z.string().min(8).max(120),
  emphasis: z.enum(["primary", "default"]).default("default"),
  baseline: BaselineSchema.optional(),
  /** Optional: prefix the value, e.g. "<" for "< 1 s". */
  qualifier: z.enum(["", "<", ">", "~"]).default(""),
});

export const ProjectLinksSchema = z.object({
  repo: HttpUrl.optional(),
  demo: HttpUrl.optional(),
  writeup: HttpUrl.optional(),
  video: HttpUrl.optional(),
}).default({});

export const ProjectSchema = z.object({
  slug: Slug,
  title: z.string().max(64),
  tagline: z.string().max(120),
  summary: z.string().max(320),
  domain: Domain,
  role: z.string().max(80),
  period: Period,
  featured: z.boolean().default(false),
  order: z.number().int().positive(),
  /** Display order matters — most distinctive technology first. */
  stack: z.array(z.string()).min(1).max(10),
  metrics: z.array(MetricSchema).min(1).max(6)
    .refine(
      (m) => m.filter((x) => x.emphasis === "primary").length <= 1,
      "At most one metric may be marked primary (design rule: one accent per group)",
    )
    .refine(
      (m) => new Set(m.map((x) => x.key)).size === m.length,
      "Metric keys must be unique within a project",
    ),
  links: ProjectLinksSchema,
  /** Name of a Mermaid source in the MDX body, rendered to SVG at build. */
  diagram: Slug.optional(),
  cover: z.object({
    src: z.string(), width: z.number(), height: z.number(),
    blurDataURL: z.string(), alt: z.string().min(10),   // alt is mandatory
  }).optional(),
  /* ── Derived at build ── */
  body: z.string(),                       // compiled MDX
  toc: z.array(z.object({
    title: z.string(), url: z.string(), depth: z.number(),
  })),
  readingTime: z.number(),
  permalink: z.string(),
});

export type Project = z.infer<typeof ProjectSchema>;
export type Metric = z.infer<typeof MetricSchema>;
```

### The real metric set

| Project | key | value | unit | label | context |
| --- | --- | --- | --- | --- | --- |
| Advanced Lane Follower | `accuracy` | 97.9 | % | Lane detection accuracy | Measured across a 1 900-frame benchmark |
| | `loop-rate` | 20 | Hz | Control loop frequency | Sustained with zero overruns |
| | `frame-time` | 7.9 | ms | Mean frame processing time | Against a 50 ms budget — 84 % headroom |
| | `overruns` | 0 | — | Loop overruns | Across the full benchmark run |
| Rover Perception Pipeline | `drift` | 0 | — | Coordinate frame drift | Eliminated via ArUco + 3D depth sync |
| | `stack` | 2 | — | ROS 2 nav-stack integration | Detection and tracking nodes on Humble |
| AURA | `privacy` | 90 | % | Reduction in external data transmission | Versus a cloud-assistant baseline |
| | `tts-latency` | 1 | s | Local TTS response | Kokoro-82M on Apple Silicon *(qualifier `<`)* |
| Call Center Compliance API | `languages` | 2 | — | Mixed-language classification | Tanglish and Hinglish call audio |

> Only metrics the owner can substantiate appear. Where a number is genuinely unavailable, the case study states the qualitative outcome in prose rather than inventing a figure — which is itself a credibility signal.

---

## 5. Skills

```ts
export const SkillSchema = z.object({
  name: z.string(),
  level: SkillLevel.optional(),
  /** Project slugs where this skill was actually applied.
      Validated against the projects collection at build time. */
  usedIn: z.array(Slug).default([]),
  /** Optional external evidence, e.g. a LeetCode profile. */
  evidence: HttpUrl.optional(),
});

export const SkillCategorySchema = z.object({
  id: z.enum(["languages", "frameworks", "tools", "concepts"]),
  label: z.string(),
  order: z.number().int(),
  items: z.array(SkillSchema).min(1),
});

export type SkillCategory = z.infer<typeof SkillCategorySchema>;
```

**Cross-reference integrity check (runs in `velite.config.ts`):**

```ts
const validSlugs = new Set(projects.map((p) => p.slug));
for (const cat of skills)
  for (const skill of cat.items)
    for (const slug of skill.usedIn)
      if (!validSlugs.has(slug))
        throw new Error(
          `skills.ts → "${cat.label}" → "${skill.name}": usedIn references unknown project "${slug}"`,
        );
```

Renaming a project slug without updating `skills.ts` fails the build with the exact location. This is what makes the skill→project cross-highlight trustworthy rather than decorative.

---

## 6. Experience, Education, Leadership, Certification

All four render through the same `<TimelineItem>` and therefore share a compatible shape.

```ts
export const ExperienceSchema = z.object({
  id: Slug,
  role: z.string(),
  organization: z.string(),
  team: z.string().optional(),
  location: z.string().optional(),
  period: Period,
  /** Achievement-oriented, quantified where possible. */
  highlights: z.array(z.string().max(200)).min(1).max(6),
  skills: z.array(z.string()).default([]),
  order: z.number().int(),
});

export const EducationSchema = z.object({
  id: Slug,
  institution: z.string(),
  degree: z.string(),
  field: z.string(),
  gpa: z.number().min(0).max(10).optional(),
  gpaScale: z.number().default(10),
  period: Period,
  location: z.string().optional(),
  activities: z.array(z.string()).default([]),
});

export const CertificationSchema = z.object({
  id: Slug,
  name: z.string(),
  issuer: z.string(),
  year: z.number().int().min(2000).max(2100),
  kind: z.enum(["certification", "badge", "training", "award"]),
  credentialUrl: HttpUrl.optional(),
  description: z.string().max(160).optional(),
});

export const LeadershipSchema = z.object({
  id: Slug,
  role: z.string(),
  event: z.string(),
  scope: z.enum(["national", "state", "institutional", "team"]),
  date: ISODate,
  description: z.string().max(200).optional(),
});
```

### Real instances

```ts
// content/experience.ts
export const experience = [{
  id: "ad-astra-rover-team",
  role: "Software Subsystem Member",
  organization: "Sri Sairam Techno Incubation Center",
  team: "Ad Astra Rover Team",
  location: "Chennai, India",
  period: { start: "2025-08-01" },              // current — no end date
  highlights: [
    "Authored the Software Test Plan covering the rover's perception, navigation and telemetry subsystems.",
    "Automated telemetry collection and dashboard reporting, replacing manual test-run logging.",
    "Set up and documented reproducible ROS 2 Humble environments for the software subsystem.",
    "Produced technical documentation used for internal review and competition submission.",
  ],
  skills: ["ROS 2 (Humble)", "Python", "Docker", "Git"],
  order: 1,
}] as const;

// content/education.ts
export const education = [{
  id: "sri-sairam-engineering-college",
  institution: "Sri Sairam Engineering College",
  degree: "Integrated M.Tech",
  field: "Computer Science and Engineering",
  gpa: 8.4,
  gpaScale: 10,
  period: { start: "2024-08-01", end: "2029-05-31" },
  location: "Chennai, India",
  activities: ["Software Subsystem Member, Ad Astra Rover Team"],
}] as const;

// content/certifications.ts
export const certifications = [
  { id: "leetcode-50-days-2025", name: "LeetCode 50 Days Badge", issuer: "LeetCode",
    year: 2025, kind: "badge",
    description: "50 consecutive days of problem solving — data structures and algorithms." },
  { id: "crewai-multi-agent", name: "CrewAI Certification", issuer: "CrewAI",
    year: 2025, kind: "certification",
    description: "Multi-agent system design and orchestration." },
  { id: "internshala-web-dev", name: "Web Development Certified Training",
    issuer: "Internshala", year: 2025, kind: "training",
    description: "HTML/CSS, Bootstrap, PHP, JavaScript, React and DBMS." },
] as const;

// content/leadership.ts
export const leadership = [{
  id: "national-cp-contest-2026",
  role: "Team Leader",
  event: "National-Level Competitive Programming Contest",
  scope: "national",
  date: "2026-05-01",
  description: "Led the team through problem allocation, strategy and submission review.",
}] as const;
```

---

## 7. Site Configuration

```ts
export const SiteConfigSchema = z.object({
  url: z.string().url(),
  name: z.string(),
  shortName: z.string().max(16),
  description: z.string().max(160),          // meta description — length enforced
  locale: z.string().default("en_IN"),
  themeColor: z.object({ dark: z.string(), light: z.string() }),
  nav: z.array(z.object({
    label: z.string(),
    href: z.string(),
    external: z.boolean().default(false),
  })),
  seo: z.object({
    titleTemplate: z.string(),               // "%s · Maharishi M"
    defaultOgImage: z.string(),
    keywords: z.array(z.string()).max(12),
    twitterHandle: z.string().optional(),
  }),
  features: z.object({
    commandPalette: z.boolean().default(true),
    heroCanvas: z.boolean().default(false),
    vitalsBadge: z.boolean().default(true),
    blog: z.boolean().default(false),        // reserved — see 14
  }),
});
```

```ts
// content/site.ts
export const site = {
  url: "https://maharishi.is-a.dev",
  name: "Maharishi M — Software Development Engineer",
  shortName: "Maharishi M",
  description:
    "Backend, computer vision and robotics engineer. REST APIs, real-time CV pipelines, " +
    "and ROS 2 systems in Python, C++ and JavaScript.",
  locale: "en_IN",
  themeColor: { dark: "#12161c", light: "#fbfcfd" },
  nav: [
    { label: "Work", href: "/projects" },
    { label: "About", href: "/about" },
    { label: "Résumé", href: "/resume" },
    { label: "Contact", href: "/contact" },
  ],
  seo: {
    titleTemplate: "%s · Maharishi M",
    defaultOgImage: "/og/default",
    keywords: ["Maharishi M","SDE-1","backend engineer","computer vision","ROS 2",
               "FastAPI","Python","OpenCV","robotics","portfolio"],
  },
  features: { commandPalette: true, heroCanvas: false, vitalsBadge: true, blog: false },
} as const satisfies SiteConfig;
```

---

## 8. ContactMessage (transport DTO)

```ts
// src/lib/schemas/contact.ts — imported verbatim by client AND server
export const ContactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160),
  subject: z.string().trim().max(120).optional().or(z.literal("")),
  message: z.string().trim()
    .min(20, "A little more detail helps — 20 characters minimum")
    .max(2000, "Please keep it under 2 000 characters"),

  /* Anti-abuse — never rendered to a human */
  company: z.literal("").optional(),        // honeypot: must stay empty
  elapsedMs: z.number().int().nonnegative(),// dwell time; server requires ≥ 2500
  token: z.string().min(10),                // Cloudflare Turnstile
});

export type ContactInput = z.infer<typeof ContactSchema>;

/** What actually gets emailed, post-sanitization. */
export const SanitizedMessageSchema = ContactSchema.pick({
  name: true, email: true, subject: true, message: true,
}).extend({
  receivedAt: z.string().datetime(),
  userAgentFamily: z.string().optional(),   // "Chrome 131 / macOS" — no full UA string
});
```

**Retention:** none. The message exists in memory for the duration of one function invocation, is handed to Resend, and is discarded. No database row, no log line containing the body, no analytics event containing content.

---

## 9. GitHub Stats

```ts
// src/lib/schemas/github.ts
export const ContributionDaySchema = z.object({
  date: ISODate,
  count: z.number().int().min(0),
  level: z.number().int().min(0).max(4),     // maps to --color-grid-0..4
});

export const RepositorySchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  url: z.string().url(),
  stars: z.number().int().min(0),
  forks: z.number().int().min(0),
  pushedAt: z.string().datetime(),
  primaryLanguage: z.object({ name: z.string(), color: z.string() }).nullable(),
  topics: z.array(z.string()).default([]),
});

export const GitHubStatsSchema = z.object({
  login: z.string(),
  totalContributions: z.number().int().min(0),
  totalCommits: z.number().int().min(0),
  totalPullRequests: z.number().int().min(0),
  publicRepos: z.number().int().min(0),
  /** 53 weeks × 7 days, oldest first. Flattened for compact transport. */
  contributions: z.array(ContributionDaySchema).min(300).max(380),
  topRepositories: z.array(RepositorySchema).max(12),
  languages: z.array(z.object({
    name: z.string(), percentage: z.number().min(0).max(100), color: z.string(),
  })).max(6),
  generatedAt: z.string().datetime(),
});

export type GitHubStats = z.infer<typeof GitHubStatsSchema>;
```

Every upstream response is parsed through this schema before entering the domain — GitHub changing a field produces a logged parse error and a stale serve, never a broken page ([03 §3.5](./03_low_level_design.md)).

---

## 10. Web Vitals

```ts
export const VitalSchema = z.object({
  name: z.enum(["LCP", "CLS", "INP", "FCP", "TTFB"]),
  value: z.number().nonnegative(),
  rating: z.enum(["good", "needs-improvement", "poor"]),
  path: z.string().max(120),
  id: z.string().max(64),
  attribution: z.object({
    element: z.string().max(120).optional(),   // CSS selector of the LCP/CLS culprit
    url: z.string().max(200).optional(),
  }).optional(),
});
```

No user identifiers, no session id, no IP. Path only.

---

## 11. Design-Enforcing Constraints Summary

The schemas are not merely descriptive — several encode design rules so violations are impossible rather than merely discouraged:

| Constraint | Encoded as | Design rule it protects |
| --- | --- | --- |
| `Metric.context` required, ≥ 8 chars | `z.string().min(8)` | **P2** — no unsourced number |
| ≤ 1 `emphasis: "primary"` per project | `.refine()` | **P5** — one accent per group |
| `Metric.value` is a `number` | type | Count-up animation must be possible |
| `Metric.precision` fixed per metric | `z.number().int().max(2)` | Box width cannot change mid-animation → CLS 0 |
| `Project.title` ≤ 64 chars | `.max(64)` | Card titles must not wrap to 3 lines |
| `SiteConfig.description` ≤ 160 | `.max(160)` | Meta description truncation |
| `cover.alt` ≥ 10 chars | `.min(10)` | No lazy `alt="image"` |
| `Skill.usedIn` slugs must resolve | build-time cross-check | Skill matrix cannot show a dangling link |
| `specialties` ≤ 4 | `.max(4)` | The hero's `·`-joined line must fit one line at 375 px |
| `Availability.note` ≤ 80 | `.max(80)` | Hero chip must not wrap |

---

**Next:** [08 — API Design](./08_api_design.md)
