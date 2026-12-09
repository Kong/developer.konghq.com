import type { Locator, Page, Response } from "@playwright/test";

export class VersionsPage {
  readonly body: Locator;
  readonly main: Locator;
  readonly oldDocBanner: Locator;
  readonly oldDocBannerLink: Locator;
  readonly releasesDropdown: Locator;
  readonly anyReleasesDropdown: Locator;
  readonly releasesDropdownOptions: Locator;
  readonly previousVersionsHeading: Locator;
  readonly previousVersionsLink: Locator;

  constructor(private readonly page: Page) {
    this.body = page.locator("body");
    this.main = page.locator("#main");
    this.oldDocBanner = page.locator(".warning");
    this.oldDocBannerLink = this.oldDocBanner.locator("a");
    this.releasesDropdown = page.locator("#releases-dropdown");
    this.anyReleasesDropdown = page.locator(".releases-dropdown");
    this.releasesDropdownOptions = this.releasesDropdown.locator("option");
    const infoBox = page.locator(".info-box");
    this.previousVersionsHeading = infoBox.getByText("Previous Versions of this page");
    this.previousVersionsLink = infoBox.getByRole("link", { name: "See Kong Mesh v2 version" });
  }

  async goto(path: string): Promise<Response | null> {
    return this.page.goto(path);
  }

  async releaseDropdownValues(): Promise<string[]> {
    return this.releasesDropdownOptions.evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  }

  async html(): Promise<string> {
    return this.main.innerHTML();
  }
}
