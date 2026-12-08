import type { Locator, Page } from "@playwright/test";

export class VersionsPage {
  readonly oldDocBanner: Locator;
  readonly oldDocBannerLink: Locator;

  constructor(private readonly page: Page) {
    this.oldDocBanner = page.locator(".warning");
    this.oldDocBannerLink = this.oldDocBanner.locator("a");
  }

  async goto(path: string) {
    await this.page.goto(path);
  }
}
