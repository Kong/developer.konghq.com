import type { Locator, Page } from "@playwright/test";

export class RegionMarkingComponent {
  readonly labels: Locator;
  readonly markedSnippets: Locator;
  readonly snippetHoldingExportLine: Locator;
  readonly snippetHoldingHost: Locator;
  readonly copyButtons: Locator;
  readonly body: Locator;

  constructor(private readonly page: Page) {
    this.labels = page.locator(".api-region");
    this.markedSnippets = page.locator("[data-code-snippet]").filter({ has: this.labels });
    this.snippetHoldingExportLine = page
      .locator("[data-code-snippet]")
      .filter({ hasText: "export KONNECT_REGION" })
      .filter({ has: this.labels })
      .first();
    this.snippetHoldingHost = page
      .locator("[data-code-snippet]")
      .filter({ hasText: "api.konghq.com" })
      .filter({ has: this.labels })
      .first();
    this.copyButtons = this.snippetHoldingHost.locator("clipboard-copy");
    this.body = page.locator("body");
  }

  async labelTexts(): Promise<string[]> {
    return this.labels.allTextContents();
  }

  async labelCount(): Promise<number> {
    return this.labels.count();
  }

  async labelSet(): Promise<string[]> {
    const texts = await this.labelTexts();

    return [...new Set(texts)].sort();
  }

  async parentTexts(): Promise<string[]> {
    return this.labels.evaluateAll((nodes) =>
      nodes.map((node) => node.parentElement?.textContent ?? ""),
    );
  }

  async lineTextFor(label: string): Promise<string> {
    const line = this.labels.filter({ hasText: new RegExp(`^${label}$`) }).first();

    return (await line.evaluate((node) => node.closest("span.line")?.textContent ?? "")) ?? "";
  }

  async copyTargetText(): Promise<string> {
    return this.copyTextOf(this.markedSnippets.first());
  }

  async hostCopyTargetText(): Promise<string> {
    return this.copyTextOf(this.snippetHoldingHost);
  }

  async exportLineCopyTargetText(): Promise<string> {
    return this.copyTextOf(this.snippetHoldingExportLine);
  }

  private async copyTextOf(snippet: Locator): Promise<string> {
    const copy = snippet.locator("clipboard-copy");
    const target = await copy.getAttribute("for");
    if (!target) return "";

    return (await snippet.locator(`[id="${target}"]`).textContent()) ?? "";
  }
}
