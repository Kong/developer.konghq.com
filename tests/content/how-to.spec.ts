import { test, expect } from "../fixtures/index.js";

test.describe("AI Gateway 2.0 get-started", () => {
  test.beforeEach(async ({ howTo }) => {
    await howTo.goto("/ai-gateway/get-started/");
  });

  test("has no on-prem content", async ({ howTo }) => {
    await expect(howTo.onPremContent).toHaveCount(0);
  });

  test("lists the prerequisites in order", async ({ howTo }) => {
    await expect(howTo.prerequisiteTitles).toHaveText(["AI Gateway running", /kongctl/, /OpenAI/]);
  });

  test("scopes the AI Gateway prerequisite to konnect", async ({ howTo }) => {
    await expect(howTo.prerequisites.nth(0)).toHaveAttribute("data-deployment-topology", "konnect");
  });
});

test.describe("AI Gateway 1.0 get-started", () => {
  test.beforeEach(async ({ howTo }) => {
    await howTo.goto("/ai-gateway/v1/get-started/");
  });

  test("lists the prerequisites in order", async ({ howTo }) => {
    await expect(howTo.prerequisiteTitles).toHaveText([
      "Kong Konnect",
      "Kong Gateway running",
      /decK/,
      /OpenAI/,
    ]);
  });

  test("scopes the Konnect and Kong Gateway prerequisites to their topology", async ({ howTo }) => {
    await expect(howTo.prerequisites.nth(0)).toHaveAttribute("data-deployment-topology", "konnect");
    await expect(howTo.prerequisites.nth(1)).toHaveAttribute("data-deployment-topology", "on-prem");
  });

  test("lists the cleanup steps in order", async ({ howTo }) => {
    await expect(howTo.cleanupTitles).toHaveText([
      /Clean up Konnect environment/,
      /Destroy the Kong Gateway container/,
    ]);
  });

  test("scopes each cleanup step to its topology", async ({ howTo }) => {
    await expect(howTo.cleanupSteps.nth(0)).toHaveAttribute("data-deployment-topology", "konnect");
    await expect(howTo.cleanupSteps.nth(1)).toHaveAttribute("data-deployment-topology", "on-prem");
  });
});

test.describe("Gateway get-started", () => {
  test.beforeEach(async ({ howTo }) => {
    await howTo.goto("/gateway/get-started/");
  });

  test("lists the prerequisites in order", async ({ howTo }) => {
    await expect(howTo.prerequisiteTitles).toHaveText([
      "Kong Konnect",
      "Kong Gateway running",
      /decK/,
      /cURL/,
    ]);
  });

  test("scopes the Konnect and Kong Gateway prerequisites to their topology", async ({ howTo }) => {
    await expect(howTo.prerequisites.nth(0)).toHaveAttribute("data-deployment-topology", "konnect");
    await expect(howTo.prerequisites.nth(1)).toHaveAttribute("data-deployment-topology", "on-prem");
  });

  test("lists the cleanup steps in order", async ({ howTo }) => {
    await expect(howTo.cleanupTitles).toHaveText([
      /Clean up Konnect environment/,
      /Destroy the Kong Gateway container/,
    ]);
  });

  test("scopes each cleanup step to its topology", async ({ howTo }) => {
    await expect(howTo.cleanupSteps.nth(0)).toHaveAttribute("data-deployment-topology", "konnect");
    await expect(howTo.cleanupSteps.nth(1)).toHaveAttribute("data-deployment-topology", "on-prem");
  });
});
