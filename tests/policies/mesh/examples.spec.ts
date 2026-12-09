import { test, expect } from "../../fixtures/index.js";

test.describe("/mesh/v2/policies/meshloadbalancingstrategy/examples/disable-locality-aware/", () => {
  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto(
      "/mesh/v2/policies/meshloadbalancingstrategy/examples/disable-locality-aware/",
    );
  });

  test("shows the exact Kubernetes MeshService snippet by default", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await expect(kube.meshServiceCheckbox).toBeChecked();
    await expect(kube.meshServiceBlock).toBeVisible();
    await expect(kube.legacyBlock).toBeHidden();
    await expect.poll(() => kube.meshServiceCode.textContent()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshLoadBalancingStrategy
metadata:
  name: disable-la-to-backend
  namespace: kuma-demo
  labels:
    kuma.io/mesh: default
spec:
  to:
  - targetRef:
      kind: MeshMultiZoneService
      name: backend
      namespace: kuma-demo
      sectionName: http
    default:
      localityAwareness:
        disabled: true`);
  });

  test("shows the exact Kubernetes legacy snippet when unchecked", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await kube.meshServiceCheckbox.uncheck();

    await expect(kube.legacyBlock).toBeVisible();
    await expect(kube.meshServiceBlock).toBeHidden();
    await expect.poll(() => kube.legacyCode.textContent()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshLoadBalancingStrategy
metadata:
  name: disable-la-to-backend
  namespace: kuma-demo
  labels:
    kuma.io/mesh: default
spec:
  to:
  - targetRef:
      kind: MeshService
      name: backend_kuma-demo_svc_8080
    default:
      localityAwareness:
        disabled: true`);
  });

  test("shows the exact Universal MeshService snippet by default", async ({ snippets }) => {
    const uni = await snippets.selectTab("universal");

    await expect(uni.meshServiceCheckbox).toBeChecked();
    await expect(uni.meshServiceBlock).toBeVisible();
    await expect(uni.legacyBlock).toBeHidden();
    await expect.poll(() => uni.meshServiceCode.textContent()).toBe(`type: MeshLoadBalancingStrategy
name: disable-la-to-backend
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshMultiZoneService
      name: backend
      sectionName: http
    default:
      localityAwareness:
        disabled: true`);
  });

  test("shows the exact Universal legacy snippet when unchecked", async ({ snippets }) => {
    const uni = await snippets.selectTab("universal");

    await uni.meshServiceCheckbox.uncheck();

    await expect(uni.legacyBlock).toBeVisible();
    await expect(uni.meshServiceBlock).toBeHidden();
    await expect.poll(() => uni.legacyCode.textContent()).toBe(`type: MeshLoadBalancingStrategy
name: disable-la-to-backend
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshService
      name: backend
    default:
      localityAwareness:
        disabled: true`);
  });

  test("toggling the checkbox on one tab swaps the snippet on the other tab", async ({
    snippets,
  }) => {
    await expect(snippets.kubernetes.meshServiceCheckbox).toBeChecked();
    await snippets.kubernetes.meshServiceCheckbox.uncheck();

    const uni = await snippets.selectTab("universal");

    await expect(uni.meshServiceCheckbox).not.toBeChecked();
    await expect(uni.legacyBlock).toBeVisible();
    await expect(uni.meshServiceBlock).toBeHidden();
    await expect.poll(() => uni.legacyCode.textContent()).toBe(`type: MeshLoadBalancingStrategy
name: disable-la-to-backend
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshService
      name: backend
    default:
      localityAwareness:
        disabled: true`);
  });
});

test.describe(
  "/mesh/v2/policies/meshloadbalancingstrategy/examples/prioritize-traffic-to-data-planes/",
  () => {
    test.beforeEach(async ({ policyExample }) => {
      await policyExample.goto(
        "/mesh/v2/policies/meshloadbalancingstrategy/examples/prioritize-traffic-to-data-planes/",
      );
    });

    test("shows the exact Kubernetes MeshService snippet by default", async ({ snippets }) => {
      const kube = await snippets.selectTab("kubernetes");

      await expect(kube.meshServiceCheckbox).toBeChecked();
      await expect(kube.meshServiceBlock).toBeVisible();
      await expect(kube.legacyBlock).toBeHidden();
      await expect.poll(() => kube.meshServiceCode.textContent()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshLoadBalancingStrategy
metadata:
  name: local-zone-affinity-cross-backend
  namespace: kuma-demo
  labels:
    kuma.io/mesh: default
spec:
  to:
  - targetRef:
      kind: MeshMultiZoneService
      name: backend
      namespace: kuma-demo
      sectionName: http
    default:
      localityAwareness:
        localZone:
          affinityTags:
          - key: kubernetes.io/hostname
            weight: 9000
          - key: topology.kubernetes.io/zone
            weight: 9
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4`);
    });

    test("shows the exact Kubernetes legacy snippet when unchecked", async ({ snippets }) => {
      const kube = await snippets.selectTab("kubernetes");

      await kube.meshServiceCheckbox.uncheck();

      await expect(kube.legacyBlock).toBeVisible();
      await expect(kube.meshServiceBlock).toBeHidden();
      await expect.poll(() => kube.legacyCode.textContent()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshLoadBalancingStrategy
metadata:
  name: local-zone-affinity-cross-backend
  namespace: kuma-demo
  labels:
    kuma.io/mesh: default
spec:
  to:
  - targetRef:
      kind: MeshService
      name: backend_kuma-demo_svc_8080
    default:
      localityAwareness:
        localZone:
          affinityTags:
          - key: kubernetes.io/hostname
            weight: 9000
          - key: topology.kubernetes.io/zone
            weight: 9
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4`);
    });

    test("shows the exact Universal MeshService snippet by default", async ({ snippets }) => {
      const uni = await snippets.selectTab("universal");

      await expect(uni.meshServiceCheckbox).toBeChecked();
      await expect(uni.meshServiceBlock).toBeVisible();
      await expect(uni.legacyBlock).toBeHidden();
      await expect.poll(() => uni.meshServiceCode.textContent()).toBe(`type: MeshLoadBalancingStrategy
name: local-zone-affinity-cross-backend
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshMultiZoneService
      name: backend
      sectionName: http
    default:
      localityAwareness:
        localZone:
          affinityTags:
          - key: kubernetes.io/hostname
            weight: 9000
          - key: topology.kubernetes.io/zone
            weight: 9
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4`);
    });

    test("shows the exact Universal legacy snippet when unchecked", async ({ snippets }) => {
      const uni = await snippets.selectTab("universal");

      await uni.meshServiceCheckbox.uncheck();

      await expect(uni.legacyBlock).toBeVisible();
      await expect(uni.meshServiceBlock).toBeHidden();
      await expect.poll(() => uni.legacyCode.textContent()).toBe(`type: MeshLoadBalancingStrategy
name: local-zone-affinity-cross-backend
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshService
      name: backend
    default:
      localityAwareness:
        localZone:
          affinityTags:
          - key: kubernetes.io/hostname
            weight: 9000
          - key: topology.kubernetes.io/zone
            weight: 9
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4`);
    });

    test("toggling the checkbox on one tab swaps the snippet on the other tab", async ({
      snippets,
    }) => {
      await expect(snippets.kubernetes.meshServiceCheckbox).toBeChecked();
      await snippets.kubernetes.meshServiceCheckbox.uncheck();

      const uni = await snippets.selectTab("universal");

      await expect(uni.meshServiceCheckbox).not.toBeChecked();
      await expect(uni.legacyBlock).toBeVisible();
      await expect(uni.meshServiceBlock).toBeHidden();
      await expect.poll(() => uni.legacyCode.textContent()).toBe(`type: MeshLoadBalancingStrategy
name: local-zone-affinity-cross-backend
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshService
      name: backend
    default:
      localityAwareness:
        localZone:
          affinityTags:
          - key: kubernetes.io/hostname
            weight: 9000
          - key: topology.kubernetes.io/zone
            weight: 9
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4`);
    });
  },
);

test.describe("/mesh/v2/policies/meshaccesslog/examples/log-incoming-traffic/", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto("/mesh/v2/policies/meshaccesslog/examples/log-incoming-traffic/");
  });

  test("shows no MeshService toggle and the exact Kubernetes config", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await expect(kube.meshServiceToggle).toHaveCount(0);
    await expect(kube.codeBlocks).toHaveCount(1);
    await expect.poll(() => kube.singleCode.textContent()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshAccessLog
metadata:
  name: all-incoming-traffic
  namespace: kuma-demo
  labels:
    kuma.io/mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`);
  });

  test("shows no MeshService toggle and the exact Universal config", async ({ snippets }) => {
    const uni = await snippets.selectTab("universal");

    await expect(uni.meshServiceToggle).toHaveCount(0);
    await expect(uni.codeBlocks).toHaveCount(1);
    await expect.poll(() => uni.singleCode.textContent()).toBe(`type: MeshAccessLog
name: all-incoming-traffic
mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`);
  });

  test("the copy button copies the exact Kubernetes config", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await kube.copyButton.click();

    await expect.poll(() => snippets.clipboardText()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshAccessLog
metadata:
  name: all-incoming-traffic
  namespace: kuma-demo
  labels:
    kuma.io/mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`);
  });
});

test.describe("/mesh/policies/meshaccesslog/examples/log-incoming-traffic/", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto("/mesh/policies/meshaccesslog/examples/log-incoming-traffic/");
  });

  test("shows no MeshService toggle and the exact Kubernetes config", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await expect(kube.meshServiceToggle).toHaveCount(0);
    await expect(kube.codeBlocks).toHaveCount(1);
    await expect.poll(() => kube.singleCode.textContent()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshAccessLog
metadata:
  name: all-incoming-traffic
  namespace: kong-mesh-demo
  labels:
    kuma.io/mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`);
  });

  test("shows no MeshService toggle and the exact Universal config", async ({ snippets }) => {
    const uni = await snippets.selectTab("universal");

    await expect(uni.meshServiceToggle).toHaveCount(0);
    await expect(uni.codeBlocks).toHaveCount(1);
    await expect.poll(() => uni.singleCode.textContent()).toBe(`type: MeshAccessLog
name: all-incoming-traffic
mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`);
  });

  test("the copy button copies the exact Kubernetes config", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await kube.copyButton.click();

    await expect.poll(() => snippets.clipboardText()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshAccessLog
metadata:
  name: all-incoming-traffic
  namespace: kong-mesh-demo
  labels:
    kuma.io/mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`);
  });
});

test.describe("/mesh/policies/meshloadbalancingstrategy/examples/fail-over-between-regions/", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test.beforeEach(async ({ policyExample }) => {
    await policyExample.goto(
      "/mesh/policies/meshloadbalancingstrategy/examples/fail-over-between-regions/",
    );
  });

  test("shows no MeshService toggle and the exact Kubernetes config", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await expect(kube.meshServiceToggle).toHaveCount(0);
    await expect(kube.codeBlocks).toHaveCount(1);
    await expect.poll(() => kube.singleCode.textContent()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshLoadBalancingStrategy
metadata:
  name: backend-regional-failover
  namespace: kong-mesh-demo
  labels:
    kuma.io/mesh: default
spec:
  to:
  - targetRef:
      kind: MeshMultiZoneService
      labels:
        kuma.io/display-name: backend
    default:
      localityAwareness:
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4
          failoverThreshold:
            percentage: 50`);
  });

  test("shows no MeshService toggle and the exact Universal config", async ({ snippets }) => {
    const uni = await snippets.selectTab("universal");

    await expect(uni.meshServiceToggle).toHaveCount(0);
    await expect(uni.codeBlocks).toHaveCount(1);
    await expect.poll(() => uni.singleCode.textContent()).toBe(`type: MeshLoadBalancingStrategy
name: backend-regional-failover
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshMultiZoneService
      labels:
        kuma.io/display-name: backend
    default:
      localityAwareness:
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4
          failoverThreshold:
            percentage: 50`);
  });

  test("the copy button copies the exact Kubernetes config", async ({ snippets }) => {
    const kube = await snippets.selectTab("kubernetes");

    await kube.copyButton.click();

    await expect.poll(() => snippets.clipboardText()).toBe(`apiVersion: kuma.io/v1alpha1
kind: MeshLoadBalancingStrategy
metadata:
  name: backend-regional-failover
  namespace: kong-mesh-demo
  labels:
    kuma.io/mesh: default
spec:
  to:
  - targetRef:
      kind: MeshMultiZoneService
      labels:
        kuma.io/display-name: backend
    default:
      localityAwareness:
        crossZone:
          failover:
          - from:
              zones:
              - us-1
              - us-2
              - us-3
            to:
              type: Only
              zones:
              - us-1
              - us-2
              - us-3
          - from:
              zones:
              - eu-1
              - eu-2
              - eu-3
            to:
              type: Only
              zones:
              - eu-1
              - eu-2
              - eu-3
          - to:
              type: Only
              zones:
              - us-4
          failoverThreshold:
            percentage: 50`);
  });
});
