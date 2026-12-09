import { test, expect } from "../../fixtures/index.js";

test.use({ storageState: { cookies: [], origins: [] } });

test.use({ viewport: { width: 1440, height: 900 } });

const PREREQUISITES_PAGE = "/how-to/create-centrally-managed-consumer/";
const EXPORT_LINE = "export KONNECT_REGION='us'";

test.describe("/how-to/create-centrally-managed-consumer/ export line", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto(PREREQUISITES_PAGE);
  });

  test("marks the region inside the export line", async ({ regions }) => {
    await expect(regions.snippetHoldingExportLine.locator(".api-region").first()).toBeVisible();

    await expect.poll(() => regions.lineTextFor("us")).toBe(EXPORT_LINE);
  });

  test("follows the region chosen in the menu", async ({ regions, configMenu }) => {
    await expect(regions.labels.first()).toHaveText("us");

    await configMenu.openPanel();
    await configMenu.chooseRegion("eu");

    await expect(regions.labels.first()).toHaveText("eu");
    await expect.poll(() => regions.lineTextFor("eu")).toBe("export KONNECT_REGION='eu'");
  });

  test("copies the export line with the chosen region and no markup", async ({ regions, configMenu }) => {
    await configMenu.openPanel();
    await configMenu.chooseRegion("eu");

    await expect.poll(() => regions.exportLineCopyTargetText()).toContain("export KONNECT_REGION='eu'");
    await expect.poll(() => regions.exportLineCopyTargetText()).not.toContain("api-region");
    await expect.poll(() => regions.exportLineCopyTargetText()).not.toContain("<span");
  });
});
