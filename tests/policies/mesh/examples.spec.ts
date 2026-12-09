import { test, expect } from "../../fixtures/index.js";
import { failOverBetweenRegions, loadBalancingExamples, meshAccessLog } from "./examples/data.js";

for (const example of loadBalancingExamples) {
  test.describe(`${example.url} renders the exact snippet per variant per tab`, () => {
    test.beforeEach(async ({ policyExample }) => {
      await policyExample.goto(example.url);
    });

    test("the Kubernetes tab shows the exact MeshService snippet by default", async ({ snippets }) => {
      const kube = await snippets.selectTab("kubernetes");

      await expect(kube.meshServiceCheckbox).toBeChecked();
      await expect(kube.meshServiceBlock).toBeVisible();
      await expect(kube.legacyBlock).toBeHidden();
      await expect.poll(() => kube.meshServiceCode.textContent()).toBe(example.kubeMeshService);
    });

    test("unchecking the MeshService checkbox on the Kubernetes tab shows the exact legacy snippet", async ({
      snippets,
    }) => {
      const kube = await snippets.selectTab("kubernetes");

      await kube.meshServiceCheckbox.uncheck();

      await expect(kube.legacyBlock).toBeVisible();
      await expect(kube.meshServiceBlock).toBeHidden();
      await expect.poll(() => kube.legacyCode.textContent()).toBe(example.kubeLegacy);
    });

    test("the Universal tab shows the exact MeshService snippet by default", async ({ snippets }) => {
      const uni = await snippets.selectTab("universal");

      await expect(uni.meshServiceCheckbox).toBeChecked();
      await expect(uni.meshServiceBlock).toBeVisible();
      await expect(uni.legacyBlock).toBeHidden();
      await expect.poll(() => uni.meshServiceCode.textContent()).toBe(example.uniMeshService);
    });

    test("unchecking the MeshService checkbox on the Universal tab shows the exact legacy snippet", async ({
      snippets,
    }) => {
      const uni = await snippets.selectTab("universal");

      await uni.meshServiceCheckbox.uncheck();

      await expect(uni.legacyBlock).toBeVisible();
      await expect(uni.meshServiceBlock).toBeHidden();
      await expect.poll(() => uni.legacyCode.textContent()).toBe(example.uniLegacy);
    });

    test("toggling the checkbox on one tab swaps the snippet on the other tab", async ({ snippets }) => {
      await expect(snippets.kubernetes.meshServiceCheckbox).toBeChecked();
      await snippets.kubernetes.meshServiceCheckbox.uncheck();

      const uni = await snippets.selectTab("universal");

      await expect(uni.meshServiceCheckbox).not.toBeChecked();
      await expect(uni.legacyBlock).toBeVisible();
      await expect(uni.meshServiceBlock).toBeHidden();
      await expect.poll(() => uni.legacyCode.textContent()).toBe(example.uniLegacy);
    });
  });
}

const singleSnippetPages = [
  {
    url: "/mesh/v2/policies/meshaccesslog/examples/log-incoming-traffic/",
    ...meshAccessLog("kuma-demo"),
  },
  {
    url: "/mesh/policies/meshaccesslog/examples/log-incoming-traffic/",
    ...meshAccessLog("kong-mesh-demo"),
  },
  {
    url: "/mesh/policies/meshloadbalancingstrategy/examples/fail-over-between-regions/",
    ...failOverBetweenRegions,
  },
];

for (const { url, kubeConfig, uniConfig } of singleSnippetPages) {
  test.describe(`${url} renders one exact snippet per tab`, () => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });

    test.beforeEach(async ({ policyExample }) => {
      await policyExample.goto(url);
    });

    test("the Kubernetes tab shows no MeshService toggle and the exact Kubernetes config", async ({
      snippets,
    }) => {
      const kube = await snippets.selectTab("kubernetes");

      await expect(kube.meshServiceToggle).toHaveCount(0);
      await expect(kube.codeBlocks).toHaveCount(1);
      await expect.poll(() => kube.singleCode.textContent()).toBe(kubeConfig);
    });

    test("the Universal tab shows no MeshService toggle and the exact Universal config", async ({
      snippets,
    }) => {
      const uni = await snippets.selectTab("universal");

      await expect(uni.meshServiceToggle).toHaveCount(0);
      await expect(uni.codeBlocks).toHaveCount(1);
      await expect.poll(() => uni.singleCode.textContent()).toBe(uniConfig);
    });

    test("the copy button copies the exact Kubernetes config", async ({ snippets }) => {
      const kube = await snippets.selectTab("kubernetes");

      await kube.copyButton.click();

      await expect.poll(() => snippets.clipboardText()).toBe(kubeConfig);
    });
  });
}
