import { test, expect } from "../fixtures/index.js";
import { canonicalUrl } from "../support/canonical.js";
import { latestMajorDropdownOptions, latestV2Version, latestVersion, v2ReleaseNames } from "../support/mesh-releases.js";

test.describe("Mesh version endpoints", () => {
  test.describe("/mesh/v2/latest_version/", () => {
    test("returns the highest v2 version in the product file", async ({ request }) => {
      const response = await request.get("/mesh/v2/latest_version/");

      expect((await response.text()).trim()).toBe(latestV2Version);
    });

    test("returns plain text, not HTML", async ({ request }) => {
      const response = await request.get("/mesh/v2/latest_version/");
      const body = (await response.text()).trim();

      expect.soft(body).not.toContain("<div");
      expect.soft(body).not.toContain("<html");
    });
  });

  test.describe("/mesh/latest_version/", () => {
    test("returns the version flagged latest in the product file", async ({ request }) => {
      const response = await request.get("/mesh/latest_version/");

      expect((await response.text()).trim()).toBe(latestVersion);
    });

    test("returns plain text, not HTML", async ({ request }) => {
      const response = await request.get("/mesh/latest_version/");
      const body = (await response.text()).trim();

      expect.soft(body).not.toContain("<div");
      expect.soft(body).not.toContain("<html");
    });
  });

  test.skip("version endpoints send text/plain and CORS headers", async () => {
    // Local netlify dev applies app/_headers to the 301 redirect for the no-trailing-slash
    // form of these URLs, not to the final 200 response, so the headers cannot be verified here.
  });
});

test.describe("Mesh v2 pages show the v2 patch version, not the current major", () => {
  const urls = [
    "/mesh/v2/deploy-multi-zone-global-control-plane-universal-docker/",
    "/mesh/v2/federate/",
    "/mesh/v2/get-started/universal/install/",
    "/mesh/v2/get-started/universal/control-plane/",
    "/mesh/v2/get-started/universal/zero-trust-security/",
    "/mesh/v2/migration-to-the-new-policies/",
    "/mesh/v2/provenance-verification-binaries/",
    "/mesh/v2/provenance-verification-images/",
    "/mesh/v2/signed-images/",
  ];

  for (const url of urls) {
    test(`${url} shows the v2 patch`, async ({ versions }) => {
      await versions.goto(url);
      // Prerequisites live in collapsed accordions that innerText skips, so check the rendered HTML.
      const html = await versions.html();

      expect.soft(html).toContain(latestV2Version);
      expect.soft(html).not.toContain(latestVersion);
    });
  }
});

test.describe("Mesh v2 pages with Docker image tags", () => {
  test("/mesh/v2/deploy-multi-zone-global-control-plane-universal-docker/ renders kong/kuma-cp with the v2 patch tag", async ({
    versions,
  }) => {
    await versions.goto("/mesh/v2/deploy-multi-zone-global-control-plane-universal-docker/");

    // Syntax highlighting can split code across spans, so assert against the rendered visible text.
    await expect.soft(versions.body).toContainText(`kong/kuma-cp:${latestV2Version}`, { useInnerText: true });
    await expect
      .soft(versions.body)
      .not.toContainText(`kong/kuma-cp:${latestVersion}`, { useInnerText: true });
  });
});

test.describe("Mesh v2 pages without min_version pulling the shared kumactl prereq", () => {
  const urls = [
    "/mesh/v2/federate-zone-control-plane-to-konnect/",
    "/mesh/v2/migrate-self-managed-zone-to-konnect/",
  ];

  for (const url of urls) {
    test(`${url} shows the v2 patch`, async ({ versions }) => {
      await versions.goto(url);
      const html = await versions.html();

      expect.soft(html).toContain(latestV2Version);
      expect.soft(html).not.toContain(latestVersion);
    });
  }
});

test.describe("Mesh v2 pages point installer.sh at the v2 installer", () => {
  const urls = [
    "/mesh/v2/deploy-multi-zone-global-control-plane-universal-docker/",
    "/mesh/v2/federate/",
    "/mesh/v2/get-started/universal/install/",
    "/mesh/v2/migration-to-the-new-policies/",
    "/mesh/v2/federate-zone-control-plane-to-konnect/",
    "/mesh/v2/migrate-self-managed-zone-to-konnect/",
  ];

  for (const url of urls) {
    test(`${url} installer.sh URL is scoped to /mesh/v2/`, async ({ versions }) => {
      await versions.goto(url);
      const html = await versions.html();

      expect.soft(html).toContain("installer.sh");
      expect.soft(html).toContain("/mesh/v2/installer.sh");
      expect.soft(html).not.toContain("developer.konghq.com/mesh/installer.sh");
    });
  }
});

test.describe("Mesh v2 policy example pages show older version banner", () => {
  const path = "/mesh/v2/policies/meshtls/examples/set-specific-tls-version/";
  const latestPath = "/mesh/policies/meshtls/examples/set-tls-version-and-ciphers/";

  test(`${path} shows older version banner with link to latest`, async ({ versions }) => {
    await versions.goto(path);

    await expect(versions.oldDocBanner).toContainText(
      "You are browsing documentation for an older version of Kong Mesh",
    );
    await expect(versions.oldDocBanner).toContainText("See the latest documentation");
    await expect(versions.oldDocBannerLink).toHaveAttribute("href", latestPath);
  });

  test(`${path} has canonical URL pointing to latest version`, async ({ seo }) => {
    await seo.goto(path);

    await expect(seo.canonical).toHaveAttribute("href", canonicalUrl(latestPath));
  });
});

test.describe("Evergreen mesh pages keep the current major", () => {
  test("/mesh/sbom/ shows the current-major patch, not v2", async ({ versions }) => {
    await versions.goto("/mesh/sbom/");
    const html = await versions.html();

    expect.soft(html).toContain(latestVersion);
    expect.soft(html).not.toContain(latestV2Version);
  });
});

test.describe("Mesh v2 policy reference pages canonicalize to the latest policy overview", () => {
  const urls = [
    "/mesh/v2/policies/meshaccesslog/reference/",
    ...v2ReleaseNames.map((release) => `/mesh/v2/policies/meshaccesslog/reference/${release}/`),
  ];

  for (const url of urls) {
    test(`${url} canonical points to /mesh/policies/meshaccesslog/reference/`, async ({ seo }) => {
      const response = await seo.goto(url);

      expect.soft(response?.status()).toBe(200);
      await expect
        .soft(seo.canonical)
        .toHaveAttribute("href", canonicalUrl("/mesh/policies/meshaccesslog/reference/"));
    });
  }
});

test.describe("Evergreen mesh policy reference pages link to previous versions", () => {
  const path = "/mesh/policies/meshaccesslog/reference/";

  test.beforeEach(async ({ versions }) => {
    await versions.goto(path);
  });

  test("selects the page itself in the version dropdown", async ({ versions }) => {
    await expect(versions.releasesDropdown).toHaveValue(path);
  });

  test("lists every release of the latest major in the version dropdown", async ({ versions }) => {
    const options = latestMajorDropdownOptions(path);

    await expect(versions.releasesDropdownOptions).toHaveText(options.map((option) => option.text));
    for (const [index, option] of options.entries()) {
      await expect(versions.releasesDropdownOptions.nth(index)).toHaveAttribute("value", option.value);
    }
  });

  test("lists the v2 version in the previous versions info box", async ({ versions }) => {
    await expect(versions.previousVersionsHeading).toBeVisible();
    await expect(versions.previousVersionsLink).toHaveAttribute(
      "href",
      "/mesh/v2/policies/meshaccesslog/reference/",
    );
  });
});
