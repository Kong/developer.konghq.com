import type { Locator, Page } from "@playwright/test";

export class HowToPage {
  readonly onPremContent: Locator;
  readonly prerequisites: Locator;
  readonly prerequisiteTitles: Locator;
  readonly cleanupSteps: Locator;
  readonly cleanupTitles: Locator;

  constructor(private readonly page: Page) {
    this.onPremContent = page.locator("[data-deployment-topology='on-prem']");
    this.prerequisites = page.locator(".prerequisites > .accordion-item");
    this.prerequisiteTitles = this.prerequisites.locator("h3");
    this.cleanupSteps = page.locator(".cleanup > .accordion-item");
    this.cleanupTitles = this.cleanupSteps.locator("h3");
  }

  async goto(path: string) {
    await this.page.goto(path);
  }
}
