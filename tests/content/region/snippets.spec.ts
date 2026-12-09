import { test, expect } from "../../fixtures/index.js";
import { DEFAULT_REGION } from "../../support/regions.js";

test.use({ storageState: { cookies: [], origins: [] } });

test.use({ viewport: { width: 1440, height: 900 } });

const MARKED_PAGE = "/how-to/manage-konnect-workspaces/";
const TWO_HOST_PAGE = "/custom-plugins/konnect-hybrid-mode/";
const PLACEHOLDER_PAGE = "/gateway/entities/consumer/";

test.describe("the chosen region reaches the snippets", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto(MARKED_PAGE);
  });

  test("changing the region updates a marked label while the panel stays open", async ({
    configMenu,
    regions,
  }) => {
    await expect(regions.labels.first()).toHaveText(DEFAULT_REGION);
    await expect.poll(() => regions.labelSet()).toEqual(["us"]);

    await configMenu.openPanel();
    await configMenu.chooseRegion("eu");

    await expect.poll(() => regions.labelSet()).toEqual(["eu"]);
    await expect(configMenu.panel).toBeVisible();
  });

  test("the copied snippet names the chosen region and carries no markup", async ({
    configMenu,
    regions,
  }) => {
    await expect(regions.snippetHoldingHost.locator(".api-region").first()).toBeVisible();

    await configMenu.openPanel();
    await configMenu.chooseRegion("eu");

    await expect.poll(() => regions.hostCopyTargetText()).toContain("eu.api.konghq.com");
    await expect.poll(() => regions.hostCopyTargetText()).not.toContain("api-region");
    await expect.poll(() => regions.hostCopyTargetText()).not.toContain("<span");
  });

  test("a reload keeps the chosen region", async ({ configMenu, regions, page }) => {
    await configMenu.openPanel();
    await configMenu.chooseRegion("eu");

    await page.reload();

    await expect(regions.labels.first()).toHaveText("eu");
    await expect.poll(() => regions.labelSet()).toEqual(["eu"]);
  });

  test("a page loaded with eu already stored shows eu without interaction", async ({
    configMenu,
    policyExample,
    regions,
  }) => {
    await configMenu.storeRegionBeforeLoad("eu");
    await policyExample.goto(MARKED_PAGE);

    await expect(regions.labels.first()).toHaveText("eu");
    await expect.poll(() => regions.labelSet()).toEqual(["eu"]);
  });

  test("a stored region the site does not offer leaves every label at us", async ({
    configMenu,
    policyExample,
    regions,
  }) => {
    await configMenu.storeRegionBeforeLoad("xx");
    await policyExample.goto(MARKED_PAGE);

    await expect(regions.labels.first()).toHaveText(DEFAULT_REGION);
    await expect.poll(() => regions.labelSet()).toEqual(["us"]);
  });
});

test.describe("a snippet that holds two marked hosts", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto(TWO_HOST_PAGE);
  });

  test("shows the chosen region in both", async ({ configMenu, regions }) => {
    await expect.poll(() => regions.labelCount()).toBeGreaterThanOrEqual(2);

    await configMenu.openPanel();
    await configMenu.chooseRegion("au");

    await expect.poll(() => regions.labelCount()).toBeGreaterThanOrEqual(2);
    await expect.poll(() => regions.labelSet()).toEqual(["au"]);
  });
});

test.describe("a page whose snippet keeps the {region} placeholder", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto(PLACEHOLDER_PAGE);
  });

  test("keeps {region}.api.konghq.com literal after a choice", async ({ configMenu, regions }) => {
    await configMenu.openPanel();
    await configMenu.chooseRegion("sg");

    await expect.poll(() => regions.labelTexts()).not.toContain("{region}");
    await expect(regions.body).toContainText("{region}.api.konghq.com");
  });
});
