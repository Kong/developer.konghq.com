import { test, expect } from "../fixtures/index.js";
import { canonicalUrl } from "../support/canonical.js";
import { llmsPaths, sitemapPaths } from "../support/discovery.js";

const INDEXED = "follow,index";
const NOT_INDEXED = "nofollow,noindex";
const PREVIOUS_MAJOR_PATHS = ["/ai-gateway/v1/", "/mesh/v2/"];

const evergreenPages = [
  {
    name: "landing page",
    path: "/ai-gateway/",
    canonicalPath: "/ai-gateway/",
    title: "Kong AI Gateway | Kong Docs",
  },
  {
    name: "app page",
    path: "/ai-gateway/streaming",
    canonicalPath: "/ai-gateway/streaming/",
    title: "Streaming with AI Gateway - AI Gateway | Kong Docs",
  },
  {
    name: "how-to page",
    path: "/ai-gateway/get-started/",
    canonicalPath: "/ai-gateway/get-started/",
    title: "How to: Get started with AI Gateway | Kong Docs",
  },
  {
    name: "auto-generated page - latest",
    path: "/gateway/pdk/reference/",
    canonicalPath: "/gateway/pdk/reference/",
    title: "PDK - Kong Gateway | Kong Docs",
  },
  {
    name: "plugin reference - latest",
    path: "/plugins/acme/reference/",
    canonicalPath: "/plugins/acme/reference/",
    title: "ACME - Configuration Reference - Plugin | Kong Docs",
  },
];

const previousPages: {
  name: string;
  path: string;
  canonicalPath: string;
  title?: string;
  banner?: { product?: string };
}[] = [
  {
    name: "landing page",
    path: "/ai-gateway/v1/",
    canonicalPath: "/ai-gateway/",
    banner: { product: "AI Gateway" },
  },
  {
    name: "app page",
    path: "/ai-gateway/v1/streaming/",
    canonicalPath: "/ai-gateway/streaming/",
    banner: { product: "AI Gateway" },
  },
  {
    name: "how-to page",
    path: "/ai-gateway/v1/get-started/",
    canonicalPath: "/ai-gateway/get-started/",
    banner: { product: "AI Gateway" },
  },
  {
    name: "auto-generated page - previous",
    path: "/gateway/pdk/reference/3.13/",
    canonicalPath: "/gateway/pdk/reference/",
    title: "PDK - v3.13 - Kong Gateway | Kong Docs",
    banner: {},
  },
  {
    name: "plugin reference - previous",
    path: "/plugins/acme/reference/3.13/",
    canonicalPath: "/plugins/acme/reference/",
    title: "ACME - Configuration Reference - v3.13 - Plugin | Kong Docs",
  },
];

test.describe("SEO meta tags correctness", () => {
  test.describe("evergreen urls", () => {
    for (const { name, path, canonicalPath, title } of evergreenPages) {
      test.describe(`${name} - ${path}`, () => {
        test.beforeEach(async ({ seo }) => {
          await seo.goto(path);
        });

        test("is indexed and canonical to itself", async ({ seo }) => {
          await expect.soft(seo.robots).toHaveAttribute("content", INDEXED);
          await expect.soft(seo.canonical).toHaveAttribute("href", canonicalUrl(canonicalPath));
        });

        test("has the expected title", async ({ page }) => {
          await expect(page).toHaveTitle(title);
        });
      });
    }
  });

  test.describe("previous major version urls", () => {
    for (const { name, path, canonicalPath, title, banner } of previousPages) {
      test.describe(`${name} - ${path}`, () => {
        test.beforeEach(async ({ seo }) => {
          await seo.goto(path);
        });

        test("is not indexed and points its canonical at the latest page", async ({ seo }) => {
          await expect.soft(seo.robots).toHaveAttribute("content", NOT_INDEXED);
          await expect.soft(seo.canonical).toHaveAttribute("href", canonicalUrl(canonicalPath));
        });

        if (title) {
          test("has the expected title", async ({ page }) => {
            await expect(page).toHaveTitle(title);
          });
        }

        if (banner) {
          test("warns that the docs are for an older version", async ({ versions }) => {
            const subject = banner.product ? ` of ${banner.product}` : "";

            await expect(versions.oldDocBanner).toContainText(
              `You are browsing documentation for an older version${subject}. See the latest documentation here.`,
            );
            await expect(versions.oldDocBannerLink).toHaveAttribute("href", canonicalPath);
          });
        }
      });
    }
  });
});

test.describe("sitemap", () => {
  test("does not include previous major version pages", async ({ request }) => {
    const response = await request.get("/sitemap.xml");

    await expect(response).toBeOK();

    expect(previousMajorPaths(sitemapPaths(await response.text()))).toEqual([]);
  });
});

test.describe("llms.txt", () => {
  test("does not include previous major version pages", async ({ request }) => {
    const response = await request.get("/llms.txt");

    await expect(response).toBeOK();

    expect(previousMajorPaths(llmsPaths(await response.text()))).toEqual([]);
  });
});

function previousMajorPaths(paths: string[]): string[] {
  return paths.filter((path) => PREVIOUS_MAJOR_PATHS.some((root) => path.startsWith(root)));
}
