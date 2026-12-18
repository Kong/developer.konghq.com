import type { Locator, Page } from "@playwright/test";

export class HowToPage {
  readonly onPremContent: Locator;
  readonly prerequisites: Locator;
  readonly prerequisiteTitles: Locator;
  readonly cleanupSteps: Locator;
  readonly cleanupTitles: Locator;
  readonly operatorSetup: Locator;
  readonly prerequisiteBlocks: Locator;
  readonly onPremPrerequisiteBlocks: Locator;

  constructor(private readonly page: Page) {
    this.onPremContent = page.locator("[data-deployment-topology='on-prem']");
    this.prerequisites = page.locator(".prerequisites > .accordion-item");
    this.prerequisiteTitles = this.prerequisites.locator("h3");
    this.cleanupSteps = page.locator(".cleanup > .accordion-item");
    this.cleanupTitles = this.cleanupSteps.locator("h3");
    this.operatorSetup = page.locator(".prerequisites [data-test-setup='operator'].hidden");
    this.prerequisiteBlocks = page.locator("[data-test-prereq='block']");
    this.onPremPrerequisiteBlocks = this.onPremContent.locator("[data-test-prereq='block']");
  }

  async goto(path: string) {
    await this.page.goto(path);
  }
}
