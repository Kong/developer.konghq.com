import { test, expect } from "../fixtures/index.js";
import { canonicalUrl } from "../support/canonical.js";
import { PRODUCTS } from "./structured-data/data.js";

const CONTENT_TYPES = ["TechArticle", "APIReference"];
const ORGANIZATION_ID = "https://konghq.com/#organization";
const WEBSITE_ID = "https://developer.konghq.com/#website";

const pages = [
  { name: "homepage", path: "/", types: ["Organization", "WebSite"] },
  { name: "landing page", path: "/deck/", types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"] },
  { name: "Gateway product page", path: "/gateway/", types: ["Organization", "WebSite", "WebPage", "SoftwareApplication"] },
  { name: "Konnect product page", path: "/konnect/", types: ["Organization", "WebSite", "WebPage", "SoftwareApplication"] },
  { name: "AI Gateway product page", path: "/ai-gateway/", types: ["Organization", "WebSite", "WebPage", "SoftwareApplication"] },
  { name: "Insomnia product page", path: "/insomnia/", types: ["Organization", "WebSite", "WebPage", "SoftwareApplication"] },
  {
    name: "page under a product page",
    path: "/gateway/install/",
    types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"],
  },
  { name: "how-to", path: "/ai-gateway/get-started/", types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"] },
  { name: "reference", path: "/ai-cost-management/budgets/", types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"] },
  { name: "plugin", path: "/plugins/rate-limiting/", types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"] },
  {
    name: "plugin example",
    path: "/plugins/rate-limiting/examples/rate-limit-with-local-policy/",
    types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"],
  },
  { name: "api", path: "/api/konnect/ai-builder/v1/", types: ["Organization", "WebSite", "BreadcrumbList", "APIReference"] },
  { name: "policy", path: "/gateway/fips-140-2-support/", types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"] },
  {
    name: "support",
    path: "/support/error-configuration-does-not-fit-in-kong-cache/",
    types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"],
  },
  { name: "cookbook", path: "/cookbooks/basic-llm-routing/", types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"] },
  { name: "skill", path: "/skills/deck-gateway/", types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"] },
  {
    name: "page without a description",
    path: "/how-to/configure-datastore/",
    types: ["Organization", "WebSite", "BreadcrumbList", "TechArticle"],
  },
  { name: "page without a content type", path: "/api/", types: ["Organization", "WebSite"] },
  { name: "index page without a content type", path: "/cookbooks/", types: ["Organization", "WebSite"] },
  { name: "noindex page", path: "/ai-gateway/v1/get-started/", types: ["Organization", "WebSite", "BreadcrumbList"] },
];

test.describe("JSON-LD structured data", () => {
  for (const { name, path, types } of pages) {
    test.describe(`${name} - ${path}`, () => {
      test.beforeEach(async ({ seo }) => {
        await seo.goto(path);
      });

      test("publishes the expected block types", async ({ seo }) => {
        const nodes = await seo.jsonLdNodes();

        expect(nodes.map((node) => node["@type"]).sort()).toEqual([...types].sort());
      });

      test("publishes well-formed blocks", async ({ seo }) => {
        const blocks = await seo.jsonLdBlocks();

        expect.soft(new Set(blocks.map((block) => block.data["@context"]))).toEqual(
          new Set(["https://schema.org"]),
        );
        expect.soft(blocks.filter((block) => block.text.includes("{{"))).toEqual([]);

        for (const block of blocks.filter((candidate) => CONTENT_TYPES.includes(candidate.data["@type"] ?? ""))) {
          expect.soft(block.data).not.toHaveProperty("image");
          expect.soft(block.data.inLanguage).toBe("en");
          expect.soft(block.data.publisher).toEqual({ "@id": ORGANIZATION_ID });
          expect.soft(block.data.isPartOf).toEqual({ "@id": WEBSITE_ID });
        }
      });

      test("references resolve on the page", async ({ seo }) => {
        const nodes = await seo.jsonLdNodes();
        const nodeIds = nodes.map((node) => node["@id"]).filter(Boolean);
        const referencedIds = nodes.flatMap((node) =>
          Object.values(node)
            .filter((value): value is { "@id": string } => typeof value === "object" && value !== null && Object.keys(value).join() === "@id")
            .map((reference) => reference["@id"]),
        );

        expect(nodes.filter((node) => node["@type"] === "Organization")).toHaveLength(1);
        expect(nodeIds).toEqual(expect.arrayContaining([ORGANIZATION_ID, WEBSITE_ID]));
        for (const id of referencedIds) expect.soft(nodeIds).toContain(id);
      });
    });
  }

  test.describe("product pages", () => {
    for (const { path, webPage, software } of PRODUCTS) {
      test(`${path} publishes the product nodes`, async ({ seo }) => {
        await seo.goto(path);

        await expect.poll(() => seo.jsonLdBlock("WebPage")).toEqual(webPage);
        await expect.poll(() => seo.jsonLdBlock("SoftwareApplication")).toEqual(software);
      });
    }

    test("/gateway/install/ publishes no product nodes", async ({ seo }) => {
      await seo.goto("/gateway/install/");
      const types = (await seo.jsonLdNodes()).map((node) => node["@type"]);

      expect(types).not.toContain("WebPage");
      expect(types).not.toContain("SoftwareApplication");
    });
  });

  test.describe("homepage", () => {
    test.beforeEach(async ({ seo }) => {
      await seo.goto("/");
    });

    test("WebSite block describes the site", async ({ seo }) => {
      const webSite = await seo.jsonLdBlock("WebSite");

      expect(webSite["@id"]).toBe("https://developer.konghq.com/#website");
      expect(webSite.name).toBe("Kong Developer");
      expect(webSite.url).toBe("https://developer.konghq.com/");
      expect(webSite).not.toHaveProperty("description");
      expect(webSite).not.toHaveProperty("image");
    });
  });

  test.describe("how-to page", () => {
    test.beforeEach(async ({ seo }) => {
      await seo.goto("/ai-gateway/get-started/");
    });

    test("content block publishes the page canonical URL", async ({ seo }) => {
      const article = await seo.jsonLdBlock("TechArticle");

      expect(article.url).toBe(canonicalUrl("/ai-gateway/get-started/"));
    });
  });

  test.describe("support article", () => {
    test.beforeEach(async ({ seo }) => {
      await seo.goto("/support/error-configuration-does-not-fit-in-kong-cache/");
    });

    test("keeps the quotes in its title", async ({ seo }) => {
      const article = await seo.jsonLdBlock("TechArticle");

      expect(article.headline).toBe(
        'HTTP 413 "Configuration does not fit in LMDB database" error when posting a declarative configuration in DB-less mode',
      );
    });
  });

  test.describe("page without a description", () => {
    test.beforeEach(async ({ seo }) => {
      await seo.goto("/how-to/configure-datastore/");
    });

    test("publishes no description key", async ({ seo }) => {
      const article = await seo.jsonLdBlock("TechArticle");

      expect(article).not.toHaveProperty("description");
    });

    test("keeps the product name in its headline", async ({ seo }) => {
      const article = await seo.jsonLdBlock("TechArticle");

      expect(article.headline).toContain("Kong Gateway");
    });
  });

  test.describe("noindex page", () => {
    test.beforeEach(async ({ seo }) => {
      await seo.goto("/ai-gateway/v1/get-started/");
    });

    test("publishes no content block", async ({ seo }) => {
      const blocks = await seo.jsonLdBlocks();

      expect(blocks.filter((block) => CONTENT_TYPES.includes(block.data["@type"] ?? ""))).toEqual([]);
    });
  });
});
