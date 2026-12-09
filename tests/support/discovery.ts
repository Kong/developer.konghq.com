export function sitemapPaths(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => pathOf(loc));
}

export function llmsPaths(markdown: string): string[] {
  return [...markdown.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map(([, url]) => pathOf(url));
}

function pathOf(url: string): string {
  return new URL(url).pathname.replace(/\.md$/, "");
}
