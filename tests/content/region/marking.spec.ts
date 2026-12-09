import { test, expect } from "../../fixtures/index.js";

const defaultRegionPages = [
  "/context-mesh/get-started/",
  "/how-to/create-centrally-managed-consumer/",
  "/how-to/manage-konnect-workspaces/",
  "/deck/gateway/konnect-configuration/",
  "/metering-and-billing/collectors/prometheus/",
];

const splitTokenPages = [
  { path: "/custom-plugins/konnect-hybrid-mode/", labels: 2 },
  { path: "/ai-gateway/policies/ai-routing-provider/", labels: 2 },
  { path: "/kubernetes-ingress-controller/custom-plugins/", labels: 4 },
  { path: "/operator/dataplanes/how-to/deploy-custom-plugins/", labels: 3 },
];

for (const path of defaultRegionPages) {
  test.describe(`${path} marks the default region`, () => {
    test.beforeEach(async ({ policyExample }) => {
      await policyExample.goto(path);
    });

    test("marks at least one host", async ({ regions }) => {
      await expect(regions.labels.first()).toBeVisible();
    });

    test("writes only us into the marked labels", async ({ regions }) => {
      await expect.poll(() => regions.labelSet()).toEqual(["us"]);
    });
  });
}

for (const { path, labels } of splitTokenPages) {
  test.describe(`${path} marks the split-token lines`, () => {
    test.beforeEach(async ({ policyExample }) => {
      await policyExample.goto(path);
    });

    test(`marks ${labels} hosts, one per split token`, async ({ regions }) => {
      await expect.poll(() => regions.labelCount()).toBe(labels);
    });

    test("writes only us into the marked labels", async ({ regions }) => {
      await expect.poll(() => regions.labelSet()).toEqual(["us"]);
    });
  });
}

test.describe("/gateway/entities/consumer/ keeps the placeholder literal", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto("/gateway/entities/consumer/");
  });

  test("leaves the {region} placeholder out of the marked labels", async ({ regions }) => {
    await expect.poll(() => regions.labelTexts()).not.toContain("{region}");
  });

  test("keeps {region}.api.konghq.com in the rendered command", async ({ regions }) => {
    await expect(regions.body).toContainText("{region}.api.konghq.com");
  });
});

test.describe("/context-mesh/get-started/ keeps a quoted host quoted", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto("/context-mesh/get-started/");
  });

  test("holds both quotes outside the marked span", async ({ regions }) => {
    await expect.poll(() => regions.parentTexts()).toContain("'us.api.konghq.com'");
  });
});

test.describe("/deck/gateway/konnect-configuration/ leaves other geos alone", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto("/deck/gateway/konnect-configuration/");
  });

  test("marks only the default us host", async ({ regions }) => {
    await expect.poll(() => regions.labelTexts()).toEqual(["us"]);
  });

  test("keeps the au, eu, and in addresses in the text but unmarked", async ({ regions }) => {
    for (const host of ["au", "eu", "in"]) {
      await expect(regions.body).toContainText(`https://${host}.api.konghq.com`);
    }
    await expect.poll(() => regions.labelSet()).toEqual(["us"]);
  });

  test("copies the rendered command without the region markup", async ({ regions }) => {
    await expect.poll(() => regions.copyTargetText()).toContain("https://us.api.konghq.com");
    await expect.poll(() => regions.copyTargetText()).not.toContain("api-region");
  });

  test("shows one copy button inside the block that holds the marked label", async ({ regions }) => {
    await expect(regions.copyButtons).toHaveCount(1);
  });
});
