---
name: playwright-tests
description: >
  Write, change, or review Playwright specs in tests/ on developer.konghq.com: the
  TypeScript suite of page-level checks against a running dev server or preview (meta tags,
  version dropdowns, snippet output, how-to structure, llms.txt and agent skills discovery).
  Use this whenever the user asks to add, fix, convert, or review a Playwright test, a page
  object, or a fixture under tests/, or asks where a new browser test goes. Not for RSpec
  (spec/), Vitest, or the tools/automated-tests how-to pipeline.
---

# Playwright tests in `tests/`

`tests/` is its own package with its own `package.json`, `tsconfig.json`, and ESLint config. Run everything from inside it. Do not add a root-level Playwright config.

The machine-checkable rules live in `tests/eslint.config.js` and `tsc`. This skill holds the judgment rules that a linter cannot check.

## Run it

The specs hit a running site. Start `make run` (dev server on `http://localhost:8888`, Jekyll on `:4000`), or point `BASE_URL` at a preview.

```bash
cd tests
npx playwright test <path>     # one file or folder
npm run typecheck
node node_modules/eslint/bin/eslint.js .
```

Run lint and typecheck before you report a spec as done. Never report a spec as passing without running it.

## Layout

```
tests/
  fixtures/index.ts    exports test and expect, and every fixture
  fixtures/signed-in.ts   seeded auth storage, overridable control plane items
  pages/*.page.ts      one page object per kind of page, shared by every area
  support/*.ts         plain functions and data, they never take `page`
  <area>/*.spec.ts     specs, grouped by what the test checks
  <area>/<subject>/data.ts   large data that one spec owns
  policies/<product>/<page-type>.spec.ts   one spec per policy page type
```

Group by what the test checks, not by product: `seo/`, `versions/`, `content/`, `how-tos/`, `discovery/`. The one exception is `policies/`, which has a folder per product (see Policy pages). Add a new `<area>/` only when no existing one fits. A page object used by two areas stays one file in `pages/`. A spec never imports a page object through another area's folder; it gets page objects from fixtures.

### Policy pages

Policy pages live under `policies/<product>/`, with one spec per page type:

```
policies/
  mesh/
    examples.spec.ts
    examples/data.ts
    overview.spec.ts
    reference.spec.ts
  event-gateway/
    examples.spec.ts
  gateway/
  ai-gateway/
```

- `<product>` is `mesh`, `event-gateway`, `gateway`, or `ai-gateway`. Every product follows this layout, even when it has only one spec today.
- The spec name is the page type: `overview.spec.ts`, `examples.spec.ts`, `reference.spec.ts`. Do not put several page types in one spec, and do not name a spec after a single policy.
- Data that one of these specs owns goes in `policies/<product>/<page-type>/data.ts`, next to the spec.
- A new product gets its own folder here, not a new top-level area.

## Rules

1. **Import `test` and `expect` only from `fixtures/index.ts`.** ESLint bans the direct import. Type imports from `@playwright/test` are allowed.
2. **A spec holds no locators.** Every locator lives in a page object. To check something new, add a locator to the page object. ESLint bans `page.locator` in `*.spec.ts`. A non-spec helper such as `versions/reference/cases.ts` follows the same rule, even though ESLint does not check it.
3. **Pick a selector in this order:** `getByRole`, `getByLabel`, `getByText`, `getByTestId`, then a class or id. Class selectors are allowed inside a page object, and existing ones move over unchanged. Do not change app markup to make a test easier.
4. **Never select by position or by chained utility classes.** No `nth-child` chains, no `.flex.absolute.right-3`. Select by what the element is, with a `data-testid`, a `data-tool`, a role, or one stable structural class.
5. **Web-first assertions only.** Use `await expect(locator).toHaveText(...)`. Do not write `expect(await ...)`. ESLint bans it.
6. **Read values with `expect.poll`.** For anything you read with `page.evaluate`, `textContent()`, or a page object method that returns data, use `await expect.poll(() => ...).toBe(...)`. A one-shot read races the render.
7. **Exact text uses `expect.poll(() => locator.textContent())`.** `toHaveText` collapses whitespace, so it does not prove byte equality. Use `toHaveText` for prose, headings, and labels.
8. **`expect.soft` for several independent checks in one test.** Keep one behavior per test. Do not use `expect.soft` for checks that depend on each other.
9. **Await every promise.** ESLint's `no-floating-promises` catches `expect(response).toBeOK()` without `await`.
10. **A spec body starts at the user action.** `goto` and shared setup go in a fixture or in `beforeEach`.
11. **Set the viewport with a project or `test.use({ viewport })`.** Do not call `setViewportSize` in a test.
12. **Do not read app templates in a test.** Assert on the rendered page.

## Style, storage, and geometry (named exceptions)

- **Class assertions stay.** `toHaveClass(/\bdark\b/)` is allowed. This is the only end-to-end suite, so the CSS is part of the contract. The rule against class selectors constrains locators, not assertions.
- **`localStorage` reads stay.** Wrap them in `expect.poll` so they retry.
- **Order checks use `toMatchAriaSnapshot`.** It reports DOM order.
- **Visual order and painted width use a polled geometry method** in the page object, for example a `getBoundingClientRect` read wrapped in `expect.poll`. The ARIA tree cannot see CSS reordering (`lg:order-last`) or an `aria-hidden` divider. Do not add screenshot baselines unless a visual regression has actually happened.
- **Comments explain why a check exists, never what the code does.** For example, a note that a selector mirrors `mesh_service_switcher.js`. Otherwise add no comments.

## Data

- **Never hardcode a version list that the site generates.** Read it from `app/_data/products/*.yml` with `support/releases.ts` (`readReleases`, `releasePaths`, `dropdownPaths`, `compareVersions`). The latest release is the base page in a dropdown, and the other releases follow, newest first.
- **Mesh values** come from `support/mesh-releases.ts`: `latestVersion` (the release flagged `latest`), `latestV2Version`, and `v2ReleaseNames`.
- **Canonical URLs** use `canonicalUrl(path)` from `support/canonical.ts`. The origin is `http://localhost:4000` on purpose: `jekyll-dev.yml` sets `links.web` to it, and the canonical tag renders that value. The dev proxy on 8888 is not the canonical origin.
- **Large inline data** (YAML snippets, expected payloads) goes in `<area>/<subject>/data.ts`, as template literals. Do not move it to `.yaml` files read from disk: a file read adds a trailing newline, and the tests compare exact bytes. Do not make it a fixture. A fixture is for values fetched at run time or setup that needs teardown.
- **Many pages with one shape** become a table of cases and one test body, not copied tests. Put the real expected values in the table rows, not in a derived fixture. See `versions/reference/` and `policies/mesh/examples.spec.ts`.
- **Page-level data that depends on the dev server's content** (a release list, an example slug) is the first thing to go stale. Before you call a failing test a product bug, curl the page and compare. In this suite, stale tests were more common than app bugs.

## Recipe: add a spec

1. Pick the area folder. Create it only if nothing fits.
2. Find a page object in `pages/`. Add a locator or method to it. If the area needs a new one, create `pages/<name>.page.ts`, register a fixture for it in `fixtures/index.ts`, and add the type to `Fixtures`.
3. Write `<area>/<name>.spec.ts`. Import from `../fixtures/index.js`. Use the fixture, not `page`.
4. Run the spec, then typecheck and lint.
5. Check the failure message of at least one assertion. A test that cannot fail proves nothing: break the expected value once and confirm it fails.

## Do not
- Do not reach for a screenshot to assert something a role or text locator can state.
