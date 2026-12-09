import type { Locator, Page, Response } from "@playwright/test";

export class ArdPage {
  readonly link: Locator;

  constructor(private readonly page: Page) {
    this.link = page.locator('head link[rel="ard"]');
  }

  async goto(path: string): Promise<Response | null> {
    return this.page.goto(path);
  }
}
