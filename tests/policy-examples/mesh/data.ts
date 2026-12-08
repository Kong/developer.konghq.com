export type LoadBalancingExample = {
  url: string;
  kubeLegacy: string;
  kubeMeshService: string;
  uniLegacy: string;
  uniMeshService: string;
};

export const loadBalancingExamples: LoadBalancingExample[] = [
  {
    url: "/mesh/v2/policies/meshloadbalancingstrategy/examples/disable-locality-aware/",
    kubeLegacy: `apiVersion: kuma.io/v1alpha1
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
        disabled: true`,
    kubeMeshService: `apiVersion: kuma.io/v1alpha1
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
        disabled: true`,
    uniLegacy: `type: MeshLoadBalancingStrategy
name: disable-la-to-backend
mesh: default
spec:
  to:
  - targetRef:
      kind: MeshService
      name: backend
    default:
      localityAwareness:
        disabled: true`,
    uniMeshService: `type: MeshLoadBalancingStrategy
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
        disabled: true`,
  },
  {
    url: "/mesh/v2/policies/meshloadbalancingstrategy/examples/prioritize-traffic-to-data-planes/",
    kubeLegacy: `apiVersion: kuma.io/v1alpha1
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
              - us-4`,
    kubeMeshService: `apiVersion: kuma.io/v1alpha1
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
              - us-4`,
    uniLegacy: `type: MeshLoadBalancingStrategy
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
              - us-4`,
    uniMeshService: `type: MeshLoadBalancingStrategy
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
              - us-4`,
  },
];

export const failOverBetweenRegions = {
  kubeConfig: `apiVersion: kuma.io/v1alpha1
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
            percentage: 50`,
  uniConfig: `type: MeshLoadBalancingStrategy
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
            percentage: 50`,
};

export function meshAccessLog(namespace: string) {
  return {
    kubeConfig: `apiVersion: kuma.io/v1alpha1
kind: MeshAccessLog
metadata:
  name: all-incoming-traffic
  namespace: ${namespace}
  labels:
    kuma.io/mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`,
    uniConfig: `type: MeshAccessLog
name: all-incoming-traffic
mesh: default
spec:
  rules:
  - default:
      backends:
      - type: File
        file:
          path: "/dev/stdout"`,
  };
}
