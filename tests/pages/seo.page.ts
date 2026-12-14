import type { Locator, Page, Response } from "@playwright/test";

export type JsonLd = {
  "@type"?: string;
  "@context"?: string;
  "@id"?: string;
  [key: string]: unknown;
};

export type JsonLdBlock = { text: string; data: JsonLd };

export class SeoPage {
  readonly robots: Locator;
  readonly canonical: Locator;
  private readonly jsonLdScripts: Locator;

  constructor(private readonly page: Page) {
    this.robots = page.locator('meta[name="robots"]');
    this.canonical = page.locator('link[rel="canonical"]');
    this.jsonLdScripts = page.locator('head script[type="application/ld+json"]');
  }

  async goto(path: string): Promise<Response | null> {
    return this.page.goto(path);
  }

  async jsonLdBlocks(): Promise<JsonLdBlock[]> {
    const texts = await this.jsonLdScripts.allTextContents();

    return texts.map((text) => ({ text, data: JSON.parse(text) as JsonLd }));
  }

  async jsonLdNodes(): Promise<JsonLd[]> {
    const blocks = await this.jsonLdBlocks();

    return blocks.flatMap((block) => (Array.isArray(block.data["@graph"]) ? (block.data["@graph"] as JsonLd[]) : [block.data]));
  }

  async jsonLdBlock(type: string): Promise<JsonLd> {
    const node = (await this.jsonLdNodes()).find((candidate) => candidate["@type"] === type);
    if (!node) throw new Error(`No ${type} JSON-LD node on ${this.page.url()}`);

    return node;
  }
}
