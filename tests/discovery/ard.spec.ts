import { test, expect } from "../fixtures/index.js";
import { MANIFEST_PATH } from "../support/ard.js";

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
