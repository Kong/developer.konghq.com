import type { Locator, Page, Response } from "@playwright/test";

export class VersionsPage {
  readonly body: Locator;
  readonly oldDocBanner: Locator;
  readonly oldDocBannerLink: Locator;

  constructor(private readonly page: Page) {
    this.body = page.locator("body");
    this.oldDocBanner = page.locator(".warning");
    this.oldDocBannerLink = this.oldDocBanner.locator("a");
  }

  async goto(path: string): Promise<Response | null> {
    return this.page.goto(path);
  }

  async html(): Promise<string> {
    return this.page.content();
  }
}
