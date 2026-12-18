---
name: playwright-tests
description: >
  Write, change, or review Playwright specs in tests/ on developer.konghq.com: the
  TypeScript suite of browser checks against a running dev server or preview (meta tags,
  version dropdowns, snippet output, how-to structure, the region menu, llms.txt and agent
  skills discovery).
  Use this whenever the user asks to add, fix, convert, or review a Playwright test, a page
  object, a component object, or a fixture under tests/, or asks where a new browser test
  goes. Not for RSpec (spec/), Vitest, or the tools/automated-tests how-to pipeline.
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
  pages/*.page.ts      whole pages, each owns its own goto
  components/*.component.ts   widgets and shared regions of a page, no goto
  support/*.ts         plain functions and data, they never take `page`
  <area>/*.spec.ts     specs, grouped by what the test checks
  policies/<product>/<page-type>.spec.ts   one spec per policy page type
```

Group by what the test checks, not by product: `seo/`, `versions/`, `content/`, `how-tos/`, `discovery/`. The one exception is `policies/`, which has a folder per product (see Policy pages). Add a new `<area>/` only when no existing one fits. An object used by two areas stays one file. A spec never imports an object through another area's folder; it gets them from fixtures.

### Pages and components

Playwright calls these "page objects", and its definition is loose: a page object represents a part of the application. This suite splits that idea in two, because the difference decides where `goto` lives.

- **`pages/` is for something you navigate to.** A page object answers "what page is this and how do I get there", so it owns `goto(path)`. `tests/pages/policy-example.page.ts` is a good example: it holds `goto` and nothing else, and every policy example spec navigates through it.
- **`components/` is for something that appears on a page you already navigated to.** A component object never has `goto`. `snippets.component.ts` models the tabbed code blocks, `configuration-menu.component.ts` models the header settings menu (every page shows it), and `region-marking.component.ts` models the `.api-region` labels inside snippets.
- **Navigate with a page, read with a component.** A spec's `beforeEach` navigates with a page object, then the test uses component objects. If no page object fits the target, add one, or call `page.goto` in the `beforeEach`.

A component that needs a page to be on screen is not a page. If you find yourself writing `configMenu.goto(...)`, the object is in the wrong folder.

A page or component object returns data and locators, and holds no assertions. `expect` is banned outside fixtures, so assertion helpers belong in the spec.

### Policy pages

Policy pages live under `policies/<product>/`, with one spec per page type:

```
policies/
  mesh/
    examples.spec.ts
    overview.spec.ts
    reference.spec.ts
  event-gateway/
    examples.spec.ts
  gateway/
    examples.spec.ts
  ai-gateway/
    examples.spec.ts
```

- `<product>` is `mesh`, `event-gateway`, `gateway`, or `ai-gateway`. Every product follows this layout, even when it has only one spec today.
- The spec name is the page type: `overview.spec.ts`, `examples.spec.ts`, `reference.spec.ts`. Do not put several page types in one spec, and do not name a spec after a single policy.
- A policy spec asserts each rendered command itself: one test per snippet the panel shows, with the expected command inline in the test. Keep the expected commands inline even when they are long, such as the Kuma config snippets in `policies/mesh/examples.spec.ts`. A policy spec has no `data.ts`.
- A new product gets its own folder here, not a new top-level area.

## Rules

1. **Import `test` and `expect` only from `fixtures/index.ts`.** ESLint bans the direct import. Type imports from `@playwright/test` are allowed.
2. **A spec holds no locators.** Every locator lives in a page or component object. To check something new, add a locator to the object. ESLint bans `page.locator` in `*.spec.ts`. A non-spec helper such as `versions/reference/cases.ts` follows the same rule, even though ESLint does not check it.
3. **Pick a selector in this order:** `getByRole`, `getByLabel`, `getByText`, `getByTestId`, then a class or id. Class selectors are allowed inside a page or component object, and existing ones move over unchanged. Do not change app markup to make a test easier, except to add a `data-testid` when a widget has no stable selector at all.
4. **Never select by position or by chained utility classes.** No `nth-child` chains, no `.flex.absolute.right-3`. Select by what the element is, with a `data-testid`, a `data-tool`, a role, or one stable structural class.
5. **Web-first assertions only.** Use `await expect(locator).toHaveText(...)`. Do not write `expect(await ...)`. ESLint bans it.
6. **Read values with `expect.poll`.** For anything you read with `page.evaluate`, `textContent()`, or a page or component object method that returns data, use `await expect.poll(() => ...).toBe(...)`. A one-shot read races the render.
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
- **Visual order and painted width use a polled geometry method** in the page or component object, for example a `getBoundingClientRect` read wrapped in `expect.poll`. The ARIA tree cannot see CSS reordering (`lg:order-last`) or an `aria-hidden` divider. Do not add screenshot baselines unless a visual regression has actually happened.
- **Comments explain why a check exists, never what the code does.** For example, a note that a selector mirrors `mesh_service_switcher.js`. Otherwise add no comments.

## Data

- **Never hardcode a version list that the site generates.** Read it from `app/_data/products/*.yml` with `support/releases.ts` (`readReleases`, `releasePaths`, `dropdownPaths`, `compareVersions`). The latest release is the base page in a dropdown, and the other releases follow, newest first.
- **Mesh values** come from `support/mesh-releases.ts`: `latestVersion` (the release flagged `latest`), `latestV2Version`, and `v2ReleaseNames`.
- **Canonical URLs** use `canonicalUrl(path)` from `support/canonical.ts`. The origin is `http://localhost:4000` on purpose: `jekyll-dev.yml` sets `links.web` to it, and the canonical tag renders that value. The dev proxy on 8888 is not the canonical origin.
- **Keep the test state in the spec.** URLs, expected commands, variable names, and the rest of the values a test compares go inline in the spec. A reader must see what a test expects next to the test, not in a second file. Write an expected command, however long, as a template literal inline in the test. Do not put it in a `data.ts`, and do not read it from a `.yaml` file: a file read adds a trailing newline, and the tests compare exact bytes. Do not make it a fixture. A fixture is for values fetched at run time or setup that needs teardown.
- **A spec has no `data.ts`.** Every expected value lives in the spec that checks it, even when the spec is long. Delete a spec's `data.ts` when you change that spec, and move its values inline.
- **Many pages with one shape** become a table of cases and one test body, not copied tests. Put the real expected values in the table rows, inline in the spec. See `versions/reference/`.
- **Page-level data that depends on the dev server's content** (a release list, an example slug) is the first thing to go stale. Before you call a failing test a product bug, curl the page and compare. In this suite, stale tests were more common than app bugs.

## Recipe: add a spec

1. Pick the area folder. Create it only if nothing fits.
2. Find the page object for the page under test in `pages/`. If it does not exist, create `pages/<name>.page.ts` with just the `goto`, register a fixture in `fixtures/index.ts`, and add the type to `Fixtures`.
3. Find the component objects for the widgets the test reads, in `components/`. Add a locator or method to one. Create `components/<name>.component.ts` only when no existing one models that widget, and register it in the same place. A component never gets a `goto`.
4. Write `<area>/<name>.spec.ts`. Import from `../fixtures/index.js`. Navigate with the page object in `beforeEach`, then read with the component objects.
5. Run the spec, then typecheck and lint.
6. Check the failure message of at least one assertion. A test that cannot fail proves nothing: break the expected value once and confirm it fails.

## Do not
- Do not reach for a screenshot to assert something a role or text locator can state.
