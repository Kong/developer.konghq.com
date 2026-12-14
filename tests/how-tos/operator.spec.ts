import { test, expect } from "../fixtures/index.js";

test.describe("Operator how-to pages", () => {
  test.beforeEach(async ({ howTo }) => {
    await howTo.goto("/operator/dataplanes/how-to/tls-termination/");
  });

  test("the prereq include declares the operator test setup", async ({ howTo }) => {
    await expect(howTo.operatorSetup).toBeAttached();
    await expect(howTo.operatorSetup).toBeHidden();
  });

  test("the on-prem install fences are marked as prerequisites", async ({ howTo }) => {
    await expect.soft(howTo.prerequisiteBlocks.filter({ hasText: "helm repo add" })).toHaveCount(1);
    await expect.soft(howTo.onPremPrerequisiteBlocks.filter({ hasText: "helm upgrade --install" })).toHaveCount(1);
    await expect.soft(howTo.onPremPrerequisiteBlocks.filter({ hasText: "KongLicense" })).toHaveCount(1);
  });
});
