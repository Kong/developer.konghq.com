import { test, expect } from "../fixtures/index.js";
import { MANIFEST_PATH, type ArdEntry, type ArdManifest } from "../support/ard.js";

function absoluteUrl(value: string): URL {
  const url = new URL(value);
  expect(["http:", "https:"]).toContain(url.protocol);
  return url;
}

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

  test("specVersion is a string, host is an object, entries is an array", async ({
    ardManifest,
  }) => {
    expect(typeof ardManifest.specVersion).toBe("string");
    expect(typeof ardManifest.host).toBe("object");
    expect(ardManifest.host).not.toBeNull();
    expect(Array.isArray(ardManifest.entries)).toBe(true);
  });

  test("host carries non-empty displayName, absolute identifier and documentationUrl", async ({
    ardManifest,
  }) => {
    const { displayName, identifier, documentationUrl } = ardManifest.host;
    expect(displayName.length).toBeGreaterThan(0);
    expect(identifier.length).toBeGreaterThan(0);
    expect(documentationUrl.length).toBeGreaterThan(0);
    absoluteUrl(identifier);
    absoluteUrl(documentationUrl);
  });
});

const IDENTIFIER_RULE = /^urn:air:developer\.konghq\.com:docs:[a-z0-9-]+$/;

const RESOURCES = [
  { pathname: "/llms.txt", type: "text/plain" },
  { pathname: "/index.md", type: "text/markdown" },
  { pathname: "/.well-known/agent-skills/index.json", type: "application/json" },
];

function entryAt(manifest: ArdManifest, pathname: string): ArdEntry {
  const entry = manifest.entries.find((candidate) => new URL(candidate.url).pathname === pathname);
  if (!entry) throw new Error(`no entry has the pathname ${pathname}`);
  return entry;
}

function nonEmptyString(value: unknown): boolean {
  return typeof value === "string" && value.length > 0;
}

test.describe("entries", () => {
  test("entries has exactly three items", async ({ ardManifest }) => {
    expect(ardManifest.entries).toHaveLength(3);
  });

  test("entry pathnames are /llms.txt, /index.md, /.well-known/agent-skills/index.json", async ({
    ardManifest,
  }) => {
    expect(ardManifest.entries.map((entry) => new URL(entry.url).pathname).sort()).toEqual(
      RESOURCES.map((resource) => resource.pathname).sort(),
    );
  });

  test("identifiers match urn:air:developer.konghq.com:docs:<name> and are unique", async ({
    ardManifest,
  }) => {
    const identifiers = ardManifest.entries.map((entry) => entry.identifier);
    expect(identifiers).toHaveLength(3);
    for (const identifier of identifiers) {
      expect(identifier).toMatch(IDENTIFIER_RULE);
    }
    expect(new Set(identifiers).size).toBe(identifiers.length);
  });

  test("the type of each entry matches its resource", async ({ ardManifest }) => {
    for (const resource of RESOURCES) {
      expect(entryAt(ardManifest, resource.pathname).type, resource.pathname).toBe(resource.type);
    }
  });

  test("entry URLs are absolute and share the host origin", async ({ ardManifest }) => {
    const origin = absoluteUrl(ardManifest.host.identifier).origin;
    expect(ardManifest.entries).toHaveLength(3);
    for (const entry of ardManifest.entries) {
      expect(absoluteUrl(entry.url).origin, entry.identifier).toBe(origin);
    }
  });
});

test.describe("each entry", () => {
  for (const resource of RESOURCES) {
    test.describe(resource.pathname, () => {
      test("carries the ARD fields and no data", async ({ ardManifest }) => {
        const entry = entryAt(ardManifest, resource.pathname);
        for (const field of ["identifier", "displayName", "type", "url"] as const) {
          expect(nonEmptyString(entry[field]), field).toBe(true);
        }
        expect(Array.isArray(entry.representativeQueries)).toBe(true);
        expect(entry.representativeQueries.length).toBeGreaterThanOrEqual(2);
        expect(entry.representativeQueries.length).toBeLessThanOrEqual(5);
        expect(entry.representativeQueries.every(nonEmptyString)).toBe(true);
        expect(entry).not.toHaveProperty("data");
      });

      test("resolves on the build under test", async ({ apiContext, ardManifest }) => {
        const response = await apiContext.get(new URL(entryAt(ardManifest, resource.pathname).url).pathname);
        expect(response.status()).toBe(200);
      });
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
