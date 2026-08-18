# 11 — Deployment Architecture & CI/CD

Git-based, preview-per-PR, quality-gated. The pipeline's job is to make it **impossible to ship a regression in performance, accessibility, or visual design** — the three things this project is judged on.

**Related:** [10 — NFRs](./10_non_functional_requirements.md) · [12 — Testing](./12_testing_strategy.md) · [13 — Security](./13_security.md)

---

## 1. Environments

| Environment | Trigger | URL | Purpose |
| --- | --- | --- | --- |
| **Local** | `pnpm dev` | `localhost:3000` | Development. Turbopack + Velite watch. |
| **Preview** | Every push to a non-`main` branch / PR | `portfolio-<hash>-rishiey.vercel.app` | The gate. Every quality check runs against this deployed URL, never localhost. |
| **Production** | Merge to `main` | `maharishi.is-a.dev` | |

**`main` is protected:** no direct pushes, linear history (squash merges only), all status checks required, branches must be up to date before merging.

### 1.1 Domain setup — `maharishi.is-a.dev`

The production domain is a free permanent subdomain from the [is-a-dev registry](https://github.com/is-a-dev/register). No registrar, no renewal, no card, no expiry.

**Claim it:**

1. Fork `is-a-dev/register` and add `domains/maharishi.json`:

```jsonc
{
  "owner": { "username": "Rishiey-txt", "email": "maharishi6002@gmail.com" },
  "record": { "CNAME": "cname.vercel-dns.com" }
}
```

2. Open a PR. Merges typically land within a few days.
3. In Vercel → Project → Domains, add `maharishi.is-a.dev` and set it as **primary**. Vercel issues the Let's Encrypt certificate automatically once the CNAME resolves.

> Confirm the exact JSON schema against the registry's current README before opening the PR — the format has changed across versions, and a malformed file is the usual reason a PR stalls.

**Ship before the PR merges.** `portfolio.vercel.app` is live from the first deploy and is a perfectly good production URL. Both domains can serve simultaneously; once `maharishi.is-a.dev` is primary, Vercel 308-redirects the `.vercel.app` alias to it, which satisfies the single-canonical-URL requirement in [10 §4](./10_non_functional_requirements.md). `NEXT_PUBLIC_SITE_URL` must be updated in the same change, or canonicals and OG image URLs will point at the old host.

**If the PR is rejected** (the registry curates, and rejections happen): `maharishi.pages.dev` via Cloudflare Pages, or another free registry such as `is-cool.dev` or `thedev.id`. Note that moving to Cloudflare Pages costs PPR — see the escape-hatch analysis in [05 §7](./05_tech_stack.md).

---

## 2. Pipeline

```mermaid
graph TB
    A["git push (feature branch)"] --> B["Vercel: build preview"]
    A --> C["GH Actions: quality workflow"]

    subgraph C1["Parallel — fast feedback"]
        D["typecheck<br/>tsc --noEmit"]
        E["lint<br/>eslint + stylelint"]
        F["unit + integration<br/>vitest"]
        G["contrast tokens<br/>check-contrast.ts"]
        H["deps<br/>pnpm audit + knip"]
    end
    C --> C1

    B --> I{"Preview<br/>deployed?"}
    I -->|yes| J["E2E · Playwright<br/>vs preview URL"]
    I -->|yes| K["a11y · axe<br/>all routes × 2 themes"]
    I -->|yes| L["VRT<br/>Playwright snapshots"]
    I -->|yes| M["Lighthouse CI<br/>5 routes, mobile, 3 runs"]
    I -->|yes| N["bundle size<br/>size-limit"]

    C1 --> O{"All green?"}
    J --> O
    K --> O
    L --> O
    M --> O
    N --> O

    O -->|no| P["❌ Merge blocked<br/>PR comment with the failing artifact"]
    O -->|yes| Q["✅ Ready for review"]
    Q --> R["Squash-merge to main"]
    R --> S["Vercel production build"]
    S --> T{"Build + smoke ok?"}
    T -->|no| U["Deployment fails<br/>previous version stays live"]
    T -->|yes| V["Atomic promote<br/>→ global edge"]
    V --> W["Post-deploy smoke<br/>+ LHCI on production"]
    W --> X{"Healthy?"}
    X -->|no| Y["Auto-alert → manual rollback (≤60s)"]
    X -->|yes| Z["Done"]

    style P fill:#2d1214,stroke:#f85149,color:#e6edf3
    style U fill:#2d1214,stroke:#f85149,color:#e6edf3
    style Z fill:#0b2a2e,stroke:#22d3ee,color:#e6edf3
```

**Target wall-clock time for the full gate: ≤ 8 minutes.** Fast checks report in ~90 s so obvious failures surface immediately.

---

## 3. Quality Workflow

```yaml
# .github/workflows/ci.yml
name: CI
on:
  pull_request:
  push: { branches: [main] }

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

env:
  NODE_VERSION: "22"
  PNPM_VERSION: "9"

jobs:
  static:
    name: Static analysis
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: "${{ env.PNPM_VERSION }}" }
      - uses: actions/setup-node@v4
        with: { node-version: "${{ env.NODE_VERSION }}", cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm velite                       # content must validate first
      - run: pnpm typecheck
      - run: pnpm lint
      - run: pnpm check:contrast               # every token pair from 02 §2.5
      - run: pnpm knip                         # dead code / unused deps
      - run: pnpm audit --audit-level=high

  test:
    name: Unit & integration
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: "${{ env.PNPM_VERSION }}" }
      - uses: actions/setup-node@v4
        with: { node-version: "${{ env.NODE_VERSION }}", cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm velite
      - run: pnpm test -- --coverage
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: coverage, path: coverage/ }

  bundle:
    name: Bundle budget
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: "${{ env.PNPM_VERSION }}" }
      - uses: actions/setup-node@v4
        with: { node-version: "${{ env.NODE_VERSION }}", cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
        env:
          # Build-time placeholders — no real secrets needed for a static build
          NEXT_PUBLIC_SITE_URL: https://maharishi.is-a.dev
          GITHUB_TOKEN: ${{ secrets.GITHUB_READ_TOKEN }}
      - run: pnpm check:size
      - name: Assert no secrets in client bundle
        run: |
          if grep -rEl 're_[A-Za-z0-9]{20}|github_pat_[A-Za-z0-9_]{20}' .next/static/; then
            echo "::error::Secret-shaped string found in client bundle"; exit 1
          fi

  e2e:
    name: E2E · a11y · visual
    runs-on: ubuntu-latest
    needs: [static]
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: "${{ env.PNPM_VERSION }}" }
      - uses: actions/setup-node@v4
        with: { node-version: "${{ env.NODE_VERSION }}", cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec playwright install --with-deps chromium webkit

      - name: Await Vercel preview
        id: preview
        uses: patrickedqvist/wait-for-vercel-preview@v1.3.2
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          max_timeout: 600

      - run: pnpm test:e2e
        env: { BASE_URL: "${{ steps.preview.outputs.url }}" }

      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 14
```

### Lighthouse workflow

```yaml
# .github/workflows/lighthouse.yml
name: Lighthouse CI
on: { pull_request: {}, push: { branches: [main] } }

jobs:
  lhci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: patrickedqvist/wait-for-vercel-preview@v1.3.2
        id: preview
        with: { token: "${{ secrets.GITHUB_TOKEN }}", max_timeout: 600 }
      - uses: actions/setup-node@v4
        with: { node-version: "22" }
      - run: npm i -g @lhci/cli@0.14.x
      - run: lhci autorun
        env:
          LHCI_BUILD_CONTEXT__CURRENT_BRANCH: ${{ github.head_ref }}
          PREVIEW_URL: ${{ steps.preview.outputs.url }}
          LHCI_GITHUB_APP_TOKEN: ${{ secrets.LHCI_GITHUB_APP_TOKEN }}
```

```jsonc
// lighthouserc.json
{
  "ci": {
    "collect": {
      "url": [
        "${PREVIEW_URL}/",
        "${PREVIEW_URL}/projects",
        "${PREVIEW_URL}/projects/advanced-lane-follower",
        "${PREVIEW_URL}/about",
        "${PREVIEW_URL}/contact"
      ],
      "numberOfRuns": 3,
      "settings": {
        "preset": "desktop",
        "emulatedFormFactor": "mobile",
        "throttlingMethod": "simulate",
        "skipAudits": ["uses-http2"]
      }
    },
    "assert": {
      "assertions": {
        "categories:performance":    ["error", { "minScore": 0.95 }],
        "categories:accessibility":  ["error", { "minScore": 0.95 }],
        "categories:best-practices": ["error", { "minScore": 0.95 }],
        "categories:seo":            ["error", { "minScore": 1.00 }],

        "largest-contentful-paint":  ["error", { "maxNumericValue": 1800 }],
        "cumulative-layout-shift":   ["error", { "maxNumericValue": 0.03 }],
        "total-blocking-time":       ["error", { "maxNumericValue": 200 }],
        "first-contentful-paint":    ["error", { "maxNumericValue": 1500 }],
        "speed-index":               ["error", { "maxNumericValue": 2500 }],

        "unused-javascript":         ["warn",  { "maxNumericValue": 20480 }],
        "unminified-javascript":     "error",
        "uses-text-compression":     "error",
        "font-display":              "error",
        "third-party-summary":       ["warn",  { "maxNumericValue": 250 }],

        "color-contrast":            "error",
        "heading-order":             "error",
        "html-has-lang":             "error",
        "image-alt":                 "error",
        "link-name":                 "error",
        "meta-description":          "error",
        "document-title":            "error",
        "is-crawlable":              "error",
        "csp-xss":                   "warn"
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```

**Score trends are stored** via LHCI's temporary public storage so a PR comment shows the delta against `main` — a 3-point performance drop is visible even when it stays above the threshold.

---

## 4. Preview Deployments

Every PR gets an immutable URL. This is the single highest-leverage part of the workflow for a **design**-led project: the owner reviews the rendered case study, on a real phone, over a real network, before merge.

**Automated PR comment (posted by CI):**

```
📦 Preview  https://portfolio-a7f3d21-rishiey.vercel.app

🚦 Lighthouse (mobile, median of 3)
   Performance  99  (main: 99  →  0)
   Accessibility 100 (main: 100 →  0)
   Best Practices 100
   SEO          100
   LCP 1.31s · CLS 0.00 · TBT 40ms

📊 Bundle
   /                    62.4 KB  (+1.8 KB)  budget 80 KB  ✅
   /projects/[slug]     47.1 KB  (  0.0 KB) budget 70 KB  ✅

♿ axe — 0 violations across 5 routes × 2 themes
👁  Visual — 2 snapshots changed → review the diff artifact
🧪 Tests — 148 passed, 0 failed · coverage 87.4%
```

**Preview environment differences:**
- `X-Robots-Tag: noindex` on all preview deployments — a preview must never be indexed.
- Vitals sampling at 100 % (production: 25 %).
- Turnstile uses Cloudflare's always-pass test keys so E2E can exercise the contact flow.
- `MAILER_DRIVER=noop` — contact submissions are validated and logged, never delivered. No preview PR can spam the owner or burn free-tier quota.

---

## 5. Secrets & Environment Management

### Storage

| Scope | Where | Notes |
| --- | --- | --- |
| Local dev | `.env.local` (gitignored) | `.env.example` is committed with no values |
| Preview | Vercel env vars, scoped `Preview` | Test keys only |
| Production | Vercel env vars, scoped `Production`, **marked Sensitive** | Write-only after creation |
| CI | GitHub Actions secrets | Least-privilege tokens |

### Variables

| Variable | Preview | Production | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | the preview URL | `https://maharishi.is-a.dev` | Drives canonicals and OG absolute URLs — wrong here means duplicate-content penalties |
| `GITHUB_TOKEN` | read-only PAT | read-only PAT | Fine-grained, `public_repo:read` only, 90-day expiry |
| `MAILER_DRIVER` | `noop` | `resend` | **Preview never sends real mail** — see below |
| `RESEND_API_KEY` | unset | live key | Free tier, no verified domain |
| `CONTACT_TO_EMAIL` | unset | `maharishi6002@gmail.com` | Must equal the Resend account address |
| `CONTACT_FROM_EMAIL` | unset | `onboarding@resend.dev` | Resend shared sender; constant |
| `TURNSTILE_SECRET_KEY` | always-pass test key | live key | Cloudflare publishes test keys for CI |
| `UPSTASH_REDIS_*` | separate preview DB | prod DB | Preview traffic must not consume the prod free-tier quota |
| `RATE_LIMIT_SALT` | preview salt | prod salt | ≥ 32 random bytes |
| `NEXT_PUBLIC_*` | — | — | **Public by definition** — nothing sensitive, ever |

**Why preview uses a no-op mailer.** The original plan routed preview submissions to a separate test inbox. That is impossible on Resend's free tier, which only permits sending to the account owner's own address ([04 §10](./04_system_components_modules.md)) — so a preview send would either fail or spam the owner on every PR. Instead, `MAILER_DRIVER=noop` swaps in a `Mailer` implementation that validates the payload, logs a redacted summary, and returns a synthetic id. The E2E contact test in [12 §4.2](./12_testing_strategy.md) asserts against that driver, so the full flow — validation, honeypot, dwell gate, Turnstile, rate limit, envelope — is still exercised end to end without consuming quota. Production delivery is verified by the post-deploy smoke test instead.

### Rules

1. `src/server/platform/env.ts` Zod-validates every variable **at module load**. A missing `RESEND_API_KEY` fails the build, never the first visitor's submission.
2. Rotation: GitHub PAT every 90 days (calendar reminder); all others immediately on any suspected exposure.
3. CI greps the built client bundle for secret-shaped strings and fails the build on a match.
4. Secrets are never echoed in workflow logs; GitHub's masking is treated as a backstop, not a control.

---

## 6. Build Process

```
1. pnpm install --frozen-lockfile
2. velite build
   ├─ Zod-validate all content
   ├─ cross-check skills.usedIn against project slugs
   ├─ compile MDX (Shiki dual-theme · Mermaid → SVG · slugs · TOC · reading time)
   └─ emit .velite/{index.mjs,index.d.ts}
3. generate search-index.json
4. next build
   ├─ compile TS/TSX
   ├─ prerender / /projects /projects/* /about /resume /contact
   ├─ generate OG images for each route
   ├─ emit sitemap.xml · robots.txt · manifest
   └─ bundle + tree-shake + minify
5. size-limit assertions
6. upload to Vercel edge
```

**Cold build target: ≤ 90 s.** Vercel caches `node_modules` and `.next/cache` between builds; incremental builds land around 30 s.

---

## 7. GitHub Snapshot Cron

The fallback data for the contribution graph must not go stale, or a cache-miss visitor sees a graph from months ago.

```yaml
# .github/workflows/github-snapshot.yml
name: Refresh GitHub snapshot
on:
  schedule: [{ cron: "0 3 * * *" }]     # 03:00 UTC daily
  workflow_dispatch:

permissions:
  contents: write
  pull-requests: write

jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: "9" }
      - uses: actions/setup-node@v4
        with: { node-version: "22", cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm snapshot:github
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_READ_TOKEN }}
          GITHUB_LOGIN: Rishiey-txt
      - uses: peter-evans/create-pull-request@v7
        with:
          commit-message: "chore(data): refresh GitHub snapshot"
          title: "chore(data): refresh GitHub snapshot"
          body: "Automated daily refresh of `public/data/github-snapshot.json`."
          branch: chore/github-snapshot
          delete-branch: true
          labels: automated
```

A PR rather than a direct push, so the snapshot passes the same schema validation and quality gate as any other change. Auto-merge is enabled for this label once checks pass.

---

## 8. Caching & CDN

| Layer | Behaviour |
| --- | --- |
| Vercel Edge Network | Static HTML, assets and OG images cached at ~20 PoPs |
| Cache invalidation | Automatic and atomic on deploy — content-hashed asset URLs mean no purge is needed |
| ISR | Home page revalidates its GitHub island hourly; the static shell only changes on deploy |
| `stale-while-revalidate` | Applied to `/api/v1/github/stats` so a cache miss never blocks a render |
| Compression | Brotli, automatic |
| HTTP/3 + QUIC | Enabled by default |

---

## 9. Rollback

| Scenario | Action | Time |
| --- | --- | --- |
| Build fails | No deployment occurs; previous version stays live | 0 s (never went out) |
| Bad deploy detected | Vercel dashboard → previous deployment → **Promote to Production** | ≤ 60 s |
| Bad content merged | Revert the PR; auto-redeploy | ~3 min |
| Secret compromised | Rotate in the provider → update Vercel env → redeploy | ~10 min |
| Data-only issue (stale snapshot) | Trigger `workflow_dispatch` on the snapshot workflow | ~5 min |

**No database means no migration rollback, no data-loss scenario, and no partial-failure state.** Rollback is always a complete, instantaneous return to a known-good artifact. This is the single biggest operational benefit of the file-based content architecture.

---

## 10. Monitoring & Post-Deploy Verification

**Automated smoke test after each production deploy:**

```ts
// tests/smoke/production.spec.ts — runs against maharishi.is-a.dev post-deploy
test("production smoke", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Maharishi M");
  await expect(page.getByRole("img", { name: /contribution graph/i })).toBeVisible();

  const stats = await request.get("/api/v1/github/stats");
  expect(stats.ok()).toBeTruthy();
  expect((await stats.json()).data.contributions.length).toBeGreaterThan(300);

  for (const slug of ["advanced-lane-follower","rover-perception-pipeline",
                      "call-center-compliance-api","aura-voice-companion"]) {
    const res = await request.get(`/projects/${slug}`);
    expect(res.status()).toBe(200);
  }

  expect((await request.get("/sitemap.xml")).ok()).toBeTruthy();
  expect((await request.get("/resume/Maharishi_M_SDE1_Resume.pdf")).ok()).toBeTruthy();
});
```

**Ongoing:** UptimeRobot on `/` and `/api/v1/github/stats` every 5 minutes; Vercel Speed Insights weekly digest; Lighthouse CI on every `main` push to catch slow drift.

---

## 11. Release Process

1. Branch: `feat/…`, `fix/…`, `content/…`, `chore/…`
2. Commit with Conventional Commits (`feat(hero): add availability chip`)
3. Open a PR — the template requires: what changed, why, screenshots for any visual change, and a11y/perf impact
4. CI runs the full gate; the preview URL is reviewed on desktop **and a real phone**
5. Squash-merge to `main`
6. Automatic production deploy + smoke test
7. Tag `v1.x.0` for meaningful releases; `CHANGELOG.md` is generated from commits

**Content-only PRs** (adding a project, updating the résumé) follow the same path — the gate is cheap and catches broken frontmatter, dangling skill references, and unexpected layout changes before they reach a recruiter.

---

**Next:** [12 — Testing Strategy](./12_testing_strategy.md)
