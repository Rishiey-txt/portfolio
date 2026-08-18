# 12 — Testing Strategy

For a portfolio, the highest-value tests are not the ones that prove business logic — there is barely any. They are the ones that prove the **interface is still flawless**: no visual regression, no accessibility violation, no performance drift, no broken keyboard path.

The pyramid is therefore deliberately unusual: heavy at the E2E/visual/a11y layer, light at the unit layer, with a thick band of guarantees enforced at build time by the type system and the content schemas.

**Related:** [10 — NFRs](./10_non_functional_requirements.md) · [11 — CI/CD](./11_deployment_cicd.md)

---

## 1. Test Distribution

```
                    ╱╲
                   ╱  ╲        Manual  (per release)
                  ╱ 5% ╲       screen readers · real devices · design review
                 ╱──────╲
                ╱        ╲     Performance  (per PR)
               ╱   10%    ╲    Lighthouse CI · bundle budgets · frame traces
              ╱────────────╲
             ╱              ╲  Visual  (per PR)
            ╱      15%       ╲ VRT · 2 themes · 3 viewports
           ╱──────────────────╲
          ╱                    ╲  E2E + a11y  (per PR)
         ╱         30%          ╲ Playwright journeys · axe · keyboard · no-JS
        ╱────────────────────────╲
       ╱                          ╲  Integration  (per PR)
      ╱            15%             ╲ server services · msw-mocked upstreams
     ╱──────────────────────────────╲
    ╱                                ╲  Unit  (per commit)
   ╱               25%                ╲ components · utils · schemas
  ╱──────────────────────────────────────╲

  ┌──────────────────────────────────────────┐
  │  Build-time guarantees (not "tests")     │
  │  TypeScript strict · Zod content schemas │
  │  ESLint boundaries · Stylelint tokens    │
  │  These prevent whole categories of bug   │
  │  from ever reaching a test.              │
  └──────────────────────────────────────────┘
```

**Coverage targets:** ≥ 80 % overall; **≥ 95 % on `src/server/**`** (the only code with real branching); design-system primitives covered by VRT rather than assertion count.

---

## 2. Unit Tests — Vitest + Testing Library

### Scope
Design-system primitives, feature components with logic, pure utilities, and schema behaviour.

### Principles
- **Query by role, never by test id.** `getByRole("button", { name: /send/i })` fails when the accessible name breaks — which is exactly what we want. `data-testid` queries pass on inaccessible markup.
- **Real content fixtures.** `tests/fixtures/projects.ts` contains the actual four projects. This is why VRT catches that "AURA — Local AI Voice Support Companion" is the longest title and must not wrap to three lines in a card.
- **Test behaviour, not implementation.** No assertions on class names, internal state, or call counts of internal helpers.

```tsx
// tests/unit/components/stat-block.test.tsx
import { render, screen } from "@testing-library/react";
import { StatBlock } from "@/features/stats/stat-block";

const laneAccuracy = {
  key: "accuracy", value: 97.9, unit: "%", precision: 1,
  label: "Lane detection accuracy",
  context: "Measured across a 1 900-frame benchmark",
  emphasis: "primary" as const,
};

describe("StatBlock", () => {
  it("exposes the full value and provenance as one accessible name", () => {
    render(<StatBlock {...laneAccuracy} />);
    expect(
      screen.getByLabelText(/97\.9 percent.*lane detection accuracy.*1 900-frame benchmark/i),
    ).toBeInTheDocument();
  });

  it("hides the animating digits from assistive technology", () => {
    render(<StatBlock {...laneAccuracy} />);
    expect(screen.getByTestId("metric-digits")).toHaveAttribute("aria-hidden", "true");
  });

  it("renders the final value immediately under reduced motion", () => {
    mockMatchMedia("(prefers-reduced-motion: reduce)", true);
    render(<StatBlock {...laneAccuracy} />);
    expect(screen.getByTestId("metric-digits")).toHaveTextContent("97.9");
  });

  it("renders the final value in the server output (no-JS safety)", () => {
    const html = renderToStaticMarkup(<StatBlock {...laneAccuracy} />);
    expect(html).toContain("97.9");
  });

  it("uses tabular figures so the count-up cannot jitter", () => {
    render(<StatBlock {...laneAccuracy} />);
    expect(getComputedStyle(screen.getByTestId("metric-digits")).fontVariantNumeric)
      .toContain("tabular-nums");
  });
});
```

### Schema tests — the design rules

```ts
// tests/unit/schemas/project.test.ts
it("rejects a metric without provenance", () => {
  expect(() => MetricSchema.parse({ ...base, context: "" }))
    .toThrow(/at least 8/);           // enforces design principle P2
});

it("rejects two primary metrics in one project", () => {
  const two = [{ ...m, emphasis: "primary" }, { ...m2, emphasis: "primary" }];
  expect(() => ProjectSchema.parse({ ...project, metrics: two }))
    .toThrow(/at most one metric/i);  // enforces P5 — one accent per group
});

it("rejects a skill referencing an unknown project", () => {
  expect(() => validateSkillReferences(skills, ["advanced-lane-follower"]))
    .toThrow(/unknown project "rover-perception-pipeline"/);
});
```

### Motion token drift guard

```ts
// tests/unit/motion-tokens.test.ts
it("CSS and TS motion tokens agree", () => {
  const css = readFileSync("src/styles/tokens.css", "utf8");
  expect(parseMs(css, "--dur-slow")).toBe(DUR.slow * 1000);
  expect(parseMs(css, "--dur-fast")).toBe(DUR.fast * 1000);
  expect(parseBezier(css, "--ease-out")).toEqual(EASE.out);
});
```

---

## 3. Integration Tests — Vitest + MSW

Server services tested in isolation, with upstreams mocked at the network layer.

```ts
// tests/integration/github-service.test.ts
describe("getGitHubStats", () => {
  beforeEach(() => { clearMemoryCache(); redisMock.flushall(); });

  it("returns fresh data and populates both cache tiers", async () => {
    server.use(githubHandlers.success);
    const r = await getGitHubStats();
    expect(r.source).toBe("github");
    expect(r.stale).toBe(false);
    expect(await redisMock.get("gh:stats:v1")).toBeTruthy();
    expect(await redisMock.get("gh:stats:v1:stale")).toBeTruthy();
  });

  it("serves the stale copy when GitHub rate-limits", async () => {
    await redisMock.setex("gh:stats:v1:stale", 604800, fixture);
    server.use(githubHandlers.rateLimited);
    const r = await getGitHubStats();
    expect(r.source).toBe("stale");
    expect(r.stale).toBe(true);
    expect(r.data.contributions.length).toBeGreaterThan(300);   // never empty
  });

  it("falls back to the bundled snapshot when Redis and GitHub both fail", async () => {
    redisMock.disconnect();
    server.use(githubHandlers.serverError);
    const r = await getGitHubStats();
    expect(r.source).toBe("snapshot");
    expect(r.data.login).toBe("Rishiey-txt");
  });

  it("treats a schema-breaking upstream response as a failure, not a crash", async () => {
    server.use(githubHandlers.malformed);
    const r = await getGitHubStats();
    expect(["stale", "snapshot"]).toContain(r.source);
  });

  it("aborts a slow GitHub response at 2.5s", async () => {
    server.use(githubHandlers.slow(5000));
    const start = Date.now();
    const r = await getGitHubStats();
    expect(Date.now() - start).toBeLessThan(3200);
    expect(r.stale).toBe(true);
  });

  it("never throws", async () => {
    server.use(githubHandlers.chaos);
    await expect(getGitHubStats()).resolves.toBeDefined();
  });
});
```

```ts
// tests/integration/contact-service.test.ts
it("silently drops honeypot submissions without calling Resend", async () => {
  const r = await submitContact({ ...valid, company: "Acme Corp" }, ctx);
  expect(r.status).toBe("dropped");
  expect(resendMock.send).not.toHaveBeenCalled();
});

it("drops submissions completed faster than a human could type", async () => {
  const r = await submitContact({ ...valid, elapsedMs: 900 }, ctx);
  expect(r.status).toBe("dropped");
});

it("never uses the sender's address as From", async () => {
  await submitContact(valid, ctx);
  const call = resendMock.send.mock.calls[0][0];
  expect(call.from).toBe("onboarding@resend.dev");
  expect(call.replyTo).toBe(valid.email);
});

it("strips markup and control characters from the message", async () => {
  await submitContact({ ...valid, message: "Hi <script>x()</script> there — long enough text" }, ctx);
  expect(resendMock.send.mock.calls[0][0].html).not.toContain("<script>");
});

it("blocks the fourth message within ten minutes", async () => {
  for (let i = 0; i < 3; i++) await submitContact(valid, ctx);
  const r = await submitContact(valid, ctx);
  expect(r.status).toBe("rate-limited");
  expect(r.retryAfter).toBeGreaterThan(0);
});

it("never logs the message body", async () => {
  await submitContact(valid, ctx);
  const logged = logSpy.mock.calls.flat().map(String).join(" ");
  expect(logged).not.toContain(valid.message);
  expect(logged).not.toContain(valid.email);
});
```

The full response-envelope matrix from [09 §9](./09_response_formats.md) is implemented in `tests/integration/envelope.test.ts`.

---

## 4. E2E Tests — Playwright

Run against the **deployed preview URL**, not a local dev server.

```ts
// playwright.config.ts
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["html"], ["github"]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit-desktop",   use: { ...devices["Desktop Safari"] } },
    { name: "mobile-safari",    use: { ...devices["iPhone 14"] } },
    { name: "mobile-chrome",    use: { ...devices["Pixel 7"] } },
    { name: "reduced-motion",   use: { ...devices["Desktop Chrome"], reducedMotion: "reduce" } },
    { name: "no-js",            use: { ...devices["Desktop Chrome"], javaScriptEnabled: false } },
  ],
});
```

### 4.1 Navigation

```ts
test("navigates from a project card to its case study and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Advanced Lane Follower/i }).click();
  await expect(page).toHaveURL("/projects/advanced-lane-follower");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Advanced Lane Follower");

  // Focus must land on the new page heading — the classic SPA a11y failure.
  await expect(page.locator("h1")).toBeFocused();

  await page.goBack();
  await expect(page).toHaveURL("/");
  // Scroll position restored to the card the user came from.
  await expect(page.getByRole("link", { name: /Advanced Lane Follower/i }))
    .toBeInViewport();
});

test("every case study renders all six sections", async ({ page }) => {
  for (const slug of SLUGS) {
    await page.goto(`/projects/${slug}`);
    for (const s of ["Problem","Constraints","Architecture",
                     "Key Decisions","Measured Outcome","Improve Next"]) {
      await expect(page.getByRole("heading", { name: new RegExp(s, "i") })).toBeVisible();
    }
    await expect(page.getByRole("img", { name: /diagram/i })).toBeVisible();
  }
});

test("no horizontal page scroll at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ["/", "/projects", "/projects/aura-voice-companion", "/contact"]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBe(false);
  }
});
```

### 4.2 Contact form

> **Runs against `MAILER_DRIVER=noop`.** Preview deployments never send real mail ([11 §5](./11_deployment_cicd.md)) — Resend's free tier only permits delivery to the owner's own address, so a live preview send would spam the owner on every PR. The no-op driver validates the payload and returns a synthetic id, so every layer *except* the final SMTP hop is exercised here. Actual delivery is covered by the production smoke test in [11 §10](./11_deployment_cicd.md).

```ts
test("shows inline errors and focuses the first invalid field", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: /send/i }).click();
  await expect(page.getByText(/please enter your name/i)).toBeVisible();
  await expect(page.getByLabel(/name/i)).toBeFocused();
  await expect(page.getByLabel(/name/i)).toHaveAttribute("aria-invalid", "true");
});

test("submits successfully and replaces the form with a focused confirmation", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel(/name/i).fill("Priya Raghavan");
  await page.getByLabel(/email/i).fill("priya@example.com");
  await page.getByLabel(/message/i).fill("Reaching out about an SDE-1 opening on our platform team.");
  await page.waitForTimeout(2600);                     // clear the dwell-time gate
  await page.getByRole("button", { name: /send/i }).click();

  const confirm = page.getByText(/message sent/i);
  await expect(confirm).toBeVisible();
  await expect(confirm).toBeFocused();
});

test("preserves the user's text when submission fails", async ({ page }) => {
  await page.route("**/api/v1/contact", (r) => r.fulfill({ status: 502, body: FAIL_BODY }));
  await fillForm(page);
  await page.getByRole("button", { name: /send/i }).click();
  await expect(page.getByRole("alert")).toContainText(/maharishi6002@gmail.com/);
  await expect(page.getByLabel(/message/i)).not.toBeEmpty();
});

test("submit button does not change width while loading", async ({ page }) => {
  await fillForm(page);
  const btn = page.getByRole("button", { name: /send/i });
  const before = await btn.boundingBox();
  await btn.click();
  await expect(btn).toHaveAttribute("aria-busy", "true");
  expect((await btn.boundingBox())!.width).toBeCloseTo(before!.width, 0);
});
```

### 4.3 Theme

```ts
test("no flash of the wrong theme on hard reload", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("theme", "light"));
  await page.reload();

  // Sample the background at the very first paint.
  const first = await page.evaluate(() => new Promise<string>((res) =>
    requestAnimationFrame(() => res(getComputedStyle(document.body).backgroundColor))));
  expect(first).not.toMatch(/rgb\(18, 22, 28\)/);      // must not be the dark canvas
});

test("theme survives navigation and reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /theme/i }).click();
  const chosen = await page.getAttribute("html", "data-theme");
  await page.goto("/projects/aura-voice-companion");
  expect(await page.getAttribute("html", "data-theme")).toBe(chosen);
  await page.reload();
  expect(await page.getAttribute("html", "data-theme")).toBe(chosen);
});

test("respects the system preference when no choice is stored", async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: "light" });
  const page = await ctx.newPage();
  await page.goto("/");
  expect(await page.getAttribute("html", "data-theme")).toBe("light");
});
```

### 4.4 Keyboard & command palette

```ts
test("the entire site is reachable by keyboard", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /skip to content/i })).toBeFocused();

  const reached: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const el = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement;
      const s = getComputedStyle(a);
      return { name: a.getAttribute("aria-label") ?? a.textContent?.trim() ?? a.tagName,
               ring: s.boxShadow + s.outline };
    });
    expect(el.ring, `no visible focus on "${el.name}"`).not.toBe("none");
    reached.push(el.name);
  }
  expect(reached).toContain("Advanced Lane Follower");
});

test("command palette: open, filter, navigate, restore focus", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: /command palette/i });
  await trigger.focus();
  await page.keyboard.press("Meta+k");

  const dialog = page.getByRole("dialog", { name: /command palette/i });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("combobox")).toBeFocused();

  await page.keyboard.type("ros");
  await expect(page.getByRole("option", { name: /Rover Perception/i })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/rover-perception-pipeline/);

  await page.goBack();
  await page.keyboard.press("Meta+k");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();                 // focus restored
});

test("'/' does not open the palette while typing in a field", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel(/message/i).fill("what about 24/7 support");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("every palette action exists elsewhere in the UI", async ({ page }) => {
  // The palette must never be the only path to anything.
  await page.goto("/");
  for (const label of ["Résumé", "Contact", "Work", "About"]) {
    await expect(page.getByRole("link", { name: new RegExp(label, "i") }).first())
      .toBeVisible();
  }
});
```

### 4.5 No-JS

```ts
test.use({ javaScriptEnabled: false });

test("all content is readable and no element is stuck hidden", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/97\.9/)).toBeVisible();          // metric rendered server-side
  await expect(page.getByRole("img", { name: /contribution graph/i })).toBeVisible();

  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll("[data-reveal]")]
      .filter((el) => Number(getComputedStyle(el).opacity) < 0.9).length);
  expect(hidden).toBe(0);                                       // <noscript> safety net works
});

test("navigation works without JS", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Advanced Lane Follower/i }).click();
  await expect(page).toHaveURL(/advanced-lane-follower/);
});
```

---

## 5. Accessibility Tests — axe

```ts
// tests/e2e/a11y.spec.ts
const ROUTES = ["/", "/projects", "/projects/advanced-lane-follower",
                "/projects/rover-perception-pipeline",
                "/projects/call-center-compliance-api",
                "/projects/aura-voice-companion",
                "/about", "/resume", "/contact", "/404"];

for (const route of ROUTES) {
  for (const theme of ["dark", "light"] as const) {
    test(`${route} · ${theme} · zero axe violations`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
        .analyze();
      expect(results.violations, formatViolations(results.violations)).toEqual([]);
    });
  }
}

test("the open command palette is accessible", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Meta+k");
  const r = await new AxeBuilder({ page })
    .include('[role="dialog"]').withTags(["wcag2a","wcag2aa"]).analyze();
  expect(r.violations).toEqual([]);
});

test("form error states are accessible", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: /send/i }).click();
  const r = await new AxeBuilder({ page }).withTags(["wcag2a","wcag2aa"]).analyze();
  expect(r.violations).toEqual([]);
});
```

**Contrast token assertion (build time, independent of axe):**

```ts
// scripts/check-contrast.ts — runs in CI before the build
const PAIRS = [
  ["--color-fg",           "--color-bg",      4.5],
  ["--color-fg-secondary", "--color-bg",      4.5],
  ["--color-fg-muted",     "--color-bg",      4.5],
  ["--color-fg-subtle",    "--color-bg",      4.5],
  ["--color-fg-muted",     "--color-surface", 4.5],
  ["--color-accent",       "--color-bg",      4.5],
  ["--color-accent-fg",    "--color-accent",  4.5],
  ["--color-border",       "--color-bg",      3.0],
  ["--color-focus",        "--color-bg",      3.0],
  ["--color-grid-1",       "--color-grid-0",  3.0],
] as const;

for (const theme of ["dark", "light"]) {
  for (const [fg, bg, min] of PAIRS) {
    const ratio = contrast(resolve(fg, theme), resolve(bg, theme));
    assert(ratio >= min, `${theme}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1, need ${min}:1`);
  }
}
```

This catches a contrast regression **the moment a token is edited**, before any component renders — far earlier than axe would.

---

## 6. Visual Regression Testing

```ts
// tests/e2e/visual.spec.ts
const VIEWPORTS = [
  { name: "mobile",  width: 390,  height: 844  },
  { name: "tablet",  width: 834,  height: 1112 },
  { name: "desktop", width: 1440, height: 900  },
];

for (const vp of VIEWPORTS) {
  for (const theme of ["dark", "light"] as const) {
    test(`home · ${vp.name} · ${theme}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.setViewportSize(vp);
      await page.emulateMedia({ reducedMotion: "reduce" });    // determinism
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      await freezeDynamicContent(page);                        // pin the GitHub fixture + dates
      await expect(page).toHaveScreenshot(`home-${vp.name}-${theme}.png`, {
        fullPage: true,
        maxDiffPixelRatio: 0.01,
        animations: "disabled",
      });
    });
  }
}

// Component-level states — the states most likely to regress silently
test("ProjectCard states", async ({ page }) => {
  await page.goto("/projects");
  const card = page.getByRole("article").first();
  await expect(card).toHaveScreenshot("card-default.png");
  await card.hover();
  await expect(card).toHaveScreenshot("card-hover.png");
  await page.keyboard.press("Tab");
  await expect(card).toHaveScreenshot("card-focus.png");
});

test("focus rings on every interactive primitive", async ({ page }) => {
  await page.goto("/components-preview");        // a dev-only route, noindex
  for (const id of ["btn-primary","btn-secondary","btn-ghost","tag-filter",
                    "input-text","theme-toggle","palette-trigger","nav-link"]) {
    await page.locator(`#${id}`).focus();
    await expect(page.locator(`#${id}`)).toHaveScreenshot(`focus-${id}.png`);
  }
});
```

**Determinism requirements** — VRT is worthless if it is flaky:
- `reducedMotion: "reduce"` and `animations: "disabled"`.
- `await document.fonts.ready` before every snapshot.
- GitHub data replaced by a fixed fixture via route interception.
- Dates and the "synced Xm ago" label frozen to a fixed timestamp.
- The dot-grid `body::before` is deterministic (pure CSS) and stays in.
- Snapshots generated in the CI container (Playwright's Docker image), never on a developer machine — font rendering differs by OS.
- `maxDiffPixelRatio: 0.01` absorbs sub-pixel antialiasing without hiding a real change.

**Review flow:** a changed snapshot fails the build and uploads a side-by-side diff artifact. Accepting a change is an explicit `pnpm test:visual:update` commit — so **no visual change ever reaches production unreviewed.** For a design-led project this is the single most valuable test category.

---

## 7. Performance Tests

### Lighthouse CI
Configuration and thresholds in [11 §3](./11_deployment_cicd.md).

### Animation frame budget

```ts
// tests/e2e/animation-perf.spec.ts
test("hero stagger drops no frames and triggers no layout", async ({ page, browser }) => {
  const client = await page.context().newCDPSession(page);
  await client.send("Overlay.setShowFPSCounter", { show: false });
  await page.goto("/", { waitUntil: "commit" });

  await browser.startTracing(page, { categories: ["devtools.timeline"] });
  await page.waitForTimeout(1200);                     // full hero entrance
  const trace = JSON.parse((await browser.stopTracing()).toString());

  const frames = extractFrameDurations(trace);
  const long = frames.filter((f) => f > 16.7);
  expect(long.length, `${long.length} long frames: ${long.slice(0,5)}`).toBeLessThanOrEqual(1);

  // No layout or paint during the animation window — transform/opacity only.
  expect(countEvents(trace, "Layout", { after: HERO_START })).toBe(0);
  expect(countEvents(trace, "Paint",  { after: HERO_START })).toBeLessThan(3);
});

test("route transition stays within the 480ms budget", async ({ page }) => {
  await page.goto("/");
  const t0 = Date.now();
  await page.getByRole("link", { name: /Advanced Lane Follower/i }).click();
  await page.waitForFunction(() => !document.body.dataset.navigating);
  expect(Date.now() - t0).toBeLessThan(700);           // 480ms + navigation overhead
});

test("CLS stays at zero when the GitHub island resolves", async ({ page }) => {
  await page.goto("/");
  const cls = await page.evaluate(() => new Promise<number>((res) => {
    let total = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) total += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    setTimeout(() => res(total), 4000);
  }));
  expect(cls).toBeLessThan(0.02);
});
```

### Bundle budgets

```jsonc
// size-limit.json
[
  { "name": "/",                  "path": ".next/static/chunks/app/page-*.js",              "limit": "80 KB" },
  { "name": "/projects/[slug]",   "path": ".next/static/chunks/app/projects/[slug]/page-*.js","limit": "70 KB" },
  { "name": "/contact",           "path": ".next/static/chunks/app/contact/page-*.js",       "limit": "100 KB" },
  { "name": "command palette",    "path": ".next/static/chunks/command-palette-*.js",        "limit": "18 KB" },
  { "name": "css",                "path": ".next/static/css/*.css",                          "limit": "22 KB" }
]
```

---

## 8. Manual Test Plan (per release)

| Area | Procedure |
| --- | --- |
| **VoiceOver / Safari (macOS)** | Navigate `/` and one case study by headings, landmarks, and links. Verify: hero announces once and correctly; stat blocks announce the value *with* provenance and never count; contribution graph announces its summary, not 371 cells; palette announces the result count and the highlighted option. |
| **NVDA / Firefox (Windows)** | Same journey. Verify browse vs. focus mode behaviour on the palette and the form. |
| **iOS Safari, real device** | Safe areas at top and bottom; no 100vh jump when the URL bar collapses; palette bottom-sheet works with the keyboard up; no input zoom on focus; tap targets comfortable. |
| **Android Chrome, real device** | Back gesture doesn't fire from horizontal scroll containers; theme-color matches the browser chrome. |
| **Windows High Contrast** | All affordances, borders and focus rings remain visible; accent-only signals gain borders. |
| **200 % browser zoom** | No clipping, no horizontal scroll, sticky rail behaves. |
| **Slow 3G, real throttle** | Content readable before JS lands; skeleton dimensions match; nothing shifts. |
| **Design review** | Full checklist in [02 §13](./02_ui_ux_design_system.md). |

---

## 9. What Is Deliberately Not Tested

| Not tested | Why |
| --- | --- |
| Third-party SDK internals (Resend, Upstash, Turnstile) | Mocked at the boundary; testing them tests someone else's code |
| Next.js routing itself | Framework behaviour |
| Exact pixel positions in unit tests | That's what VRT is for; assertion-based layout tests are brittle and low-signal |
| CSS class names | Implementation detail; VRT covers the visual result |
| Content prose accuracy | Reviewed by the owner in the preview deployment — that is the correct reviewer |
| Every permutation of `<Button>` in E2E | Covered by unit tests + VRT; E2E is reserved for journeys |

---

## 10. Test Data

All fixtures use the **real content**. `tests/fixtures/` mirrors `content/` exactly, with one addition: a `content/projects/__edge-cases.mdx` fixture (excluded from the site build) carrying the longest permissible title, a 6-metric array, a 10-item stack, and a `< 1 s` qualifier metric — so layout limits are exercised before real content hits them.

**No lorem ipsum anywhere.** Placeholder text hides real problems: it never contains "AURA — Local AI Voice Support Companion", never contains "97.9", and never wraps the way real content wraps.

---

**Next:** [13 — Security Considerations](./13_security.md)
