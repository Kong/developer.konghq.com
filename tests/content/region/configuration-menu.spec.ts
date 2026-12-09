import { test, expect } from "../../fixtures/index.js";
import { DEFAULT_REGION, readRegions } from "../../support/regions.js";

const regions = readRegions();

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("desktop configuration menu", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows the gear and hides the inline theme radios", async ({ configMenu }) => {
    await expect(configMenu.trigger).toBeVisible();
    await expect(configMenu.themeRadios).toHaveCount(0);
  });

  test("renders the gear to the right of the call-to-action buttons", async ({ configMenu }) => {
    await expect(configMenu.trigger).toBeVisible();

    await expect.poll(() => configMenu.mountIsRightOfCtas()).toBe(true);
  });

  test("opens on click and closes on an outside click", async ({ configMenu, page }) => {
    await expect(configMenu.panel).toBeHidden();

    await configMenu.openPanel();
    await expect(configMenu.regionSection).toBeVisible();
    await expect(configMenu.themeSection).toBeVisible();

    await page.mouse.click(5, 500);
    await expect(configMenu.panel).toBeHidden();
  });

  test("places the region row above a full-width divider and the theme row", async ({ configMenu }) => {
    await configMenu.openPanel();

    await expect(configMenu.regionSection).toBeVisible();
    await expect(configMenu.themeSection).toBeVisible();
    await expect(configMenu.divider).toBeVisible();

    await expect.poll(() => configMenu.regionRowSitsAboveDividerAndTheme()).toBe(true);
    await expect.poll(() => configMenu.dividerSpansThemeRow()).toBe(true);
  });

  test("exposes a labelled group and no menu items", async ({ configMenu }) => {
    await configMenu.openPanel();

    await expect(configMenu.panel).toHaveAttribute("aria-label", /.+/);
    await expect(configMenu.mount.locator('[role="menu"]')).toHaveCount(0);
    await expect(configMenu.mount.locator('[role="menuitem"]')).toHaveCount(0);
    await expect(configMenu.mount.locator('[role="menuitemradio"]')).toHaveCount(0);
    await expect(configMenu.mount.locator('[role="menuitemcheckbox"]')).toHaveCount(0);
  });

  test("reports the rendered theme through aria-checked on a radiogroup", async ({ configMenu }) => {
    await configMenu.openPanel();

    await expect(configMenu.themeSection).toHaveAttribute("role", "radiogroup");
    await expect(configMenu.themeRadio("Light theme")).toHaveAttribute("aria-checked", "true");
    await expect(configMenu.themeRadio("Dark theme")).toHaveAttribute("aria-checked", "false");
  });

  test("choosing dark applies it, keeps the panel open, and survives a reload", async ({
    configMenu,
    page,
  }) => {
    await configMenu.openPanel();

    await configMenu.themeRadio("Dark theme").click();

    await expect(configMenu.documentElement).toHaveClass(/\bdark\b/);
    await expect.poll(() => configMenu.storedTheme()).toBe("dark");
    await expect(configMenu.panel).toBeVisible();

    await page.reload();

    await expect(configMenu.documentElement).toHaveClass(/\bdark\b/);
    await expect.poll(() => configMenu.storedTheme()).toBe("dark");
  });

  test("choosing a region stores it, shows it, and keeps the panel open", async ({ configMenu }) => {
    await configMenu.openPanel();

    await expect(configMenu.regionTrigger).toContainText(DEFAULT_REGION);

    await configMenu.regionTrigger.click();
    await expect(configMenu.regionListbox).toBeVisible();
    await expect.poll(() => configMenu.regionOptions()).toHaveLength(regions.length);

    await configMenu.regionOption("eu").click();

    await expect.poll(() => configMenu.storedRegion()).toBe("eu");
    await expect(configMenu.regionTrigger).toContainText("eu");
    await expect(configMenu.regionListbox).toBeHidden();
    await expect(configMenu.panel).toBeVisible();
  });

  test("the region choice survives a reload", async ({ configMenu, page }) => {
    await configMenu.openPanel();
    await configMenu.chooseRegion("eu");

    await page.reload();

    await configMenu.openPanel();
    await expect(configMenu.regionTrigger).toContainText("eu");
  });

  test("Tab from the region control reaches the theme icons and keeps the panel open", async ({
    configMenu,
    page,
  }) => {
    await configMenu.openPanel();

    await page.keyboard.press("Tab");
    await expect(configMenu.regionTrigger).toBeFocused();
    await expect(configMenu.panel).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(configMenu.themeRadios.first()).toBeFocused();
    await expect(configMenu.panel).toBeVisible();
  });

  test("clicking a top nav item closes the panel", async ({ configMenu }) => {
    await configMenu.openPanel();

    await configMenu.supportNavItem.click();

    await expect(configMenu.panel).toBeHidden();
  });
});

test.describe("mobile configuration menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ configMenu, page }) => {
    await page.goto("/");
    await configMenu.openDrawer();
  });

  test("shows the inline theme row and no gear", async ({ configMenu }) => {
    await expect(configMenu.mobileThemeGroup).toBeVisible();
    await expect(configMenu.trigger).toBeHidden();
  });

  test("renders the menu before the call-to-action buttons", async ({ configMenu }) => {
    await expect.poll(() => configMenu.mountPrecedesCtas()).toBe(true);
  });

  test("the active theme carries the ring and the arrow keys move and apply the theme", async ({
    configMenu,
    page,
  }) => {
    const light = configMenu.themeRadio("Light theme");
    const dark = configMenu.themeRadio("Dark theme");

    await light.click();
    await expect(configMenu.documentElement).not.toHaveClass(/\bdark\b/);
    await expect(light).toHaveClass(/ring-links/);
    await expect(light).toHaveAttribute("aria-checked", "true");

    await page.keyboard.press("ArrowRight");
    await expect(dark).toBeFocused();
    await expect(configMenu.documentElement).toHaveClass(/\bdark\b/);
    await expect(dark).toHaveClass(/ring-links/);
    await expect(dark).toHaveAttribute("aria-checked", "true");
  });
});
