import type { Locator, Page, Response } from "@playwright/test";

export type TabSlug = "kubernetes" | "universal";

// The legacy and MeshService variants are the 2nd and 3rd children of a tab panel, mirroring
// the selectors in app/_assets/javascripts/mesh_service_switcher.js.
const LEGACY_BLOCK = ".meshservice ~ .custom-code-block:nth-child(2)";
const MESHSERVICE_BLOCK = ".meshservice ~ .custom-code-block:nth-child(3)";

export class TabPanel {
  readonly meshServiceToggle: Locator;
  readonly meshServiceCheckbox: Locator;
  readonly legacyBlock: Locator;
  readonly meshServiceBlock: Locator;
  readonly legacyCode: Locator;
  readonly meshServiceCode: Locator;
  readonly codeBlocks: Locator;
  readonly singleCode: Locator;
  readonly copyButton: Locator;

  constructor(page: Page, slug: TabSlug) {
    const panel = page.locator(`.navtab-content[data-panel="${slug}"]`);

    this.meshServiceToggle = panel.locator(".meshservice");
    this.meshServiceCheckbox = this.meshServiceToggle.locator('input[type="checkbox"]');
    this.legacyBlock = panel.locator(LEGACY_BLOCK);
    this.meshServiceBlock = panel.locator(MESHSERVICE_BLOCK);
    this.legacyCode = this.legacyBlock.locator("code");
    this.meshServiceCode = this.meshServiceBlock.locator("code");
    this.codeBlocks = panel.locator(".custom-code-block");
    this.singleCode = this.codeBlocks.locator("code");
    this.copyButton = panel.locator("clipboard-copy");
  }
}

export class SnippetPage {
  readonly kubernetes: TabPanel;
  readonly universal: TabPanel;

  constructor(private readonly page: Page) {
    this.kubernetes = new TabPanel(page, "kubernetes");
    this.universal = new TabPanel(page, "universal");
  }

  async goto(path: string): Promise<Response | null> {
    return this.page.goto(path);
  }

  async selectTab(slug: TabSlug): Promise<TabPanel> {
    await this.page.locator(`.tablist button[data-slug="${slug}"]`).click();

    return this[slug];
  }

  async clipboardText(): Promise<string> {
    return this.page.evaluate(() => navigator.clipboard.readText());
  }
}
