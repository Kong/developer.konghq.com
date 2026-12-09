import { test, expect } from "../fixtures/index.js";
import { MANIFEST_PATH } from "../support/ard.js";
import { canonicalUrl } from "../support/canonical.js";

test.describe("manifest", () => {
  test("GET /.well-known/ard.json returns 200 with application/json", async ({ request }) => {
    const response = await request.get(MANIFEST_PATH);
    await expect(response).toBeOK();
    expect(response.headers()["content-type"]).toMatch(/^application\/json/);
  });

  test("the body parses as a JSON object", async ({ request }) => {
    const response = await request.get(MANIFEST_PATH);
    const body: unknown = JSON.parse(await response.text());
    expect(body).not.toBeNull();
    expect(typeof body).toBe("object");
    expect(Array.isArray(body)).toBe(false);
  });

  test("serves the documented specVersion and host", async ({ ardManifest }) => {
    expect(ardManifest.specVersion).toBe("1.0");
    expect(ardManifest.host).toEqual({
      displayName: "Kong Docs",
      identifier: canonicalUrl("/"),
      documentationUrl: canonicalUrl("/"),
    });
  });

  test("lists exactly the documented entries", async ({ ardManifest }) => {
    expect(ardManifest.entries).toEqual([
      {
        identifier: "urn:air:developer.konghq.com:docs:index",
        displayName: "Kong Docs documentation index",
        type: "text/plain",
        url: canonicalUrl("/llms.txt"),
        representativeQueries: [
          "Find the Kong Docs documentation",
          "List topics covered by Kong Docs",
        ],
      },
      {
        identifier: "urn:air:developer.konghq.com:docs:home",
        displayName: "Kong Docs overview",
        type: "text/markdown",
        url: canonicalUrl("/index.md"),
        representativeQueries: [
          "Get started with Kong Docs",
          "Read an overview of Kong Docs",
        ],
      },
      {
        identifier: "urn:air:developer.konghq.com:docs:skills",
        displayName: "Kong agent skills",
        type: "application/json",
        url: canonicalUrl("/.well-known/agent-skills/index.json"),
        representativeQueries: [
          "Browse and search Kong skills for AI-powered development workflows",
          "Install skills for working with Kong",
        ],
      },
    ]);
  });
});

const ENTRY_RESOURCES = [
  { pathname: "/llms.txt", type: "text/plain" },
  { pathname: "/index.md", type: "text/markdown" },
  { pathname: "/.well-known/agent-skills/index.json", type: "application/json" },
];

test.describe("entry resources", () => {
  for (const { pathname, type } of ENTRY_RESOURCES) {
    test(`GET ${pathname} serves ${type}`, async ({ apiContext }) => {
      const response = await apiContext.get(pathname);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain(type);
    });
  }
});

test.describe("page head", () => {
  for (const path of ["/", "/how-to/configure-datastore/"]) {
    test(`${path} has one rel="ard" link to ${MANIFEST_PATH}`, async ({ ard }) => {
      await ard.goto(path);
      await expect(ard.link).toHaveCount(1);
      await expect(ard.link).toHaveAttribute("href", MANIFEST_PATH);
    });
  }
});

test.describe("content listings", () => {
  test("sitemap.xml does not list the manifest", async ({ apiContext }) => {
    const response = await apiContext.get("/sitemap.xml");
    await expect(response).toBeOK();
    const locations = [...(await response.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map(
      (match) => match[1],
    );
    expect(locations.filter((location) => location.endsWith(MANIFEST_PATH))).toEqual([]);
  });

  test("llms.txt does not mention the manifest", async ({ apiContext }) => {
    const response = await apiContext.get("/llms.txt");
    await expect(response).toBeOK();
    const body = await response.text();
    expect(body).not.toContain(MANIFEST_PATH);
  });

  test("GET /.well-known/ard.json.md returns 404", async ({ apiContext }) => {
    const response = await apiContext.get(`${MANIFEST_PATH}.md`);
    expect(response.status()).toBe(404);
  });
});
