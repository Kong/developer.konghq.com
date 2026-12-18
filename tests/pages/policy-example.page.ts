import type { Page, Response } from "@playwright/test";

export class PolicyExamplePage {
  constructor(private readonly page: Page) {}

  async goto(path: string): Promise<Response | null> {
    return this.page.goto(path);
  }
}
