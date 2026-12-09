import type { Locator, Page } from "@playwright/test";

export type Box = { left: number; right: number; top: number; bottom: number; width: number };

export class ConfigurationMenuComponent {
  readonly mount: Locator;
  readonly trigger: Locator;
  readonly panel: Locator;
  readonly regionSection: Locator;
  readonly regionTrigger: Locator;
  readonly regionListbox: Locator;
  readonly themeSection: Locator;
  readonly themeRadios: Locator;
  readonly mobileThemeGroup: Locator;
  readonly divider: Locator;
  readonly ctaButtons: Locator;
  readonly supportNavItem: Locator;
  readonly documentElement: Locator;
  private readonly drawerOpener: Locator;

  constructor(private readonly page: Page) {
    this.mount = page.locator('[data-testid="configuration-menu-mount"]');
    this.trigger = this.mount.locator('[data-testid="configuration-menu-trigger"]');
    this.panel = this.mount.locator('[role="group"]');
    this.regionSection = this.mount.locator('[data-testid="region-section"]:visible');
    this.regionTrigger = this.regionSection.locator('[data-testid="region-trigger"]');
    this.regionListbox = this.regionSection.locator('[role="listbox"]');
    this.themeSection = this.mount.locator('[data-testid="theme-section"]');
    this.themeRadios = this.mount.locator('[role="radio"]:visible');
    this.mobileThemeGroup = this.mount.locator('[data-testid="theme-section-mobile"]');
    this.divider = this.mount.locator('[data-testid="menu-divider"]:visible');
    this.ctaButtons = page.locator("#header-cta-buttons");
    this.supportNavItem = page.locator('.navbar-item__trigger:has-text("Support")').first();
    this.documentElement = page.locator("html");
    this.drawerOpener = page.locator("#top-nav-open");
  }

  async openPanel(): Promise<void> {
    await this.trigger.click();
    await this.panel.waitFor({ state: "visible" });
  }

  async openDrawer(): Promise<void> {
    await this.drawerOpener.click();
  }

  async chooseRegion(code: string): Promise<void> {
    await this.regionTrigger.click();
    await this.regionOption(code).click();
  }

  regionOption(code: string): Locator {
    return this.regionListbox.locator('[role="option"]', { hasText: code });
  }

  themeRadio(name: string): Locator {
    return this.mount.locator(`[role="radio"][aria-label="${name}"]:visible`);
  }

  async regionOptions(): Promise<string[]> {
    return this.regionListbox.locator('[role="option"]').allTextContents();
  }

  async storedRegion(): Promise<string | null> {
    return this.page.evaluate(() => localStorage.getItem("preferredRegion"));
  }

  async storedTheme(): Promise<string | null> {
    return this.page.evaluate(() => localStorage.getItem("mode"));
  }

  async storeRegionBeforeLoad(code: string): Promise<void> {
    await this.page.addInitScript((value) => localStorage.setItem("preferredRegion", value), code);
  }

  async mountIsRightOfCtas(): Promise<boolean> {
    const mount = await this.box(this.mount);
    const ctas = await this.box(this.ctaButtons);

    return mount.left >= ctas.right - 1;
  }

  async regionRowSitsAboveDividerAndTheme(): Promise<boolean> {
    const region = await this.box(this.regionSection);
    const divider = await this.box(this.divider);
    const theme = await this.box(this.themeSection);

    return region.bottom <= divider.top && divider.bottom <= theme.top;
  }

  async dividerSpansThemeRow(): Promise<boolean> {
    const divider = await this.box(this.divider);
    const theme = await this.box(this.themeSection);

    return divider.width >= theme.width - 1;
  }

  async mountPrecedesCtas(): Promise<boolean> {
    return this.page.evaluate(() => {
      const mount = document.querySelector(".configuration-menu-mount");
      const ctas = document.getElementById("header-cta-buttons");
      if (!mount || !ctas) return false;

      return (mount.compareDocumentPosition(ctas) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    });
  }

  private async box(locator: Locator): Promise<Box> {
    const box = await locator.boundingBox();
    if (!box) throw new Error("Element has no layout box");

    return {
      left: box.x,
      right: box.x + box.width,
      top: box.y,
      bottom: box.y + box.height,
      width: box.width,
    };
  }
}
