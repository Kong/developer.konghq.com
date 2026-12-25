---
title: "{{site.mesh_product_name}} on Universal"
description: "Reference for running {{site.mesh_product_name}} in Universal mode. Covers what Universal mode is for, what the control plane automates, and which jobs you own that Kubernetes would handle for you."
content_type: reference
layout: reference
products:
  - mesh
breadcrumbs:
  - /mesh/
tags:
  - deployment-topologies
  - service-mesh
  - universal-mode
related_resources:
  - text: Universal control plane
    url: /mesh/universal-control-plane/
  - text: Universal data plane
    url: /mesh/universal-data-plane/
  - text: MeshService
    url: /mesh/meshservice/
  - text: MeshIdentity
    url: /mesh/policies/meshidentity/
  - text: MeshHealthCheck
    url: /mesh/policies/meshhealthcheck/
  - text: MeshCircuitBreaker
    url: /mesh/policies/meshcircuitbreaker/
  - text: Migrate policies to {{site.mesh_product_name}} 3.x
    url: /mesh/migrate-policies-to-3/
  - text: Changes in {{site.mesh_product_name}} 3.x that affect Universal resources
    url: /mesh/migrate-policies-to-3/#changes-that-affect-universal-resources
  - text: Service meshes
    url: /mesh/service-mesh/
  - text: Concepts
    url: /mesh/concepts/
next_steps:
  - text: Learn about the Universal control plane
    url: /mesh/universal-control-plane/
  - text: Learn about the Universal data plane
    url: /mesh/universal-data-plane/
min_version:
  mesh: '3.0'
---

Universal mode runs {{site.mesh_product_name}} anywhere that isn't a Kubernetes cluster: virtual machines, ECS tasks, bare metal, or a mix.

You use Universal mode for two purposes:

- Running a global control plane: a global control plane always runs `environment: universal` against a non-Kubernetes store, even when the process runs on Kubernetes.
- Managing workloads that aren't on Kubernetes: a VM fleet or an ECS service joins the mesh through a Universal data plane proxy, and policies target it the same way they target a Pod.

A service mesh relies on the platform underneath it to place workloads, give them an identity, restart them when they fail, and report when they're ready to serve traffic.
On Kubernetes, the platform does these jobs.
On Universal, the platform is often only the operating system and your own automation, so these jobs are yours.

## Differences from Kubernetes

On Kubernetes, the control plane watches the API server and derives most of the mesh from what's already there.
A Pod becomes a `Dataplane` and a `Service` becomes a `MeshService`.
Ports and protocols come from the `Service` definition.
The injector adds the sidecar, sets up transparent proxying, and hands the proxy a token.
The kubelet restarts the proxy and reports readiness.

On Universal, there's no API server to watch, so you declare those inputs and run the proxy yourself.

### Proxy deployment and lifecycle

{% table %}
columns:
  - title: Concern
    key: concern
  - title: On Kubernetes
    key: k8s
  - title: On Universal
    key: universal
rows:
  - concern: "Registering a proxy"
    k8s: "The `kuma.io/sidecar-injection` label on the Pod or the Namespace opts a workload in. The injector adds the sidecar and the control plane creates the `Dataplane`."
    universal: "You decide which hosts or processes get a proxy. You install and run `kuma-dp` beside each application instance, and supply the `Dataplane` resource, either applied ahead of time or passed inline with `--dataplane-file`."
  - concern: "Restarting a failed proxy"
    k8s: "The kubelet restarts the container."
    universal: "You run `kuma-dp` under a process manager. For more information, see [Supervise the proxy](#supervise-the-proxy)."
  - concern: "Removing stale `Dataplane` resources"
    k8s: "The `Dataplane` is owned by its Pod, and Kubernetes deletes it with the Pod."
    universal: |
      A `Dataplane` passed with `--dataplane-file` is deleted 10 seconds after the proxy disconnects (`KUMA_XDS_DATAPLANE_DEREGISTRATION_DELAY`).
      A `Dataplane` you apply ahead of time stays until the control plane removes it, 72 hours after the proxy goes offline (`KUMA_RUNTIME_UNIVERSAL_DATAPLANE_CLEANUP_AGE`).
{% endtable %}

### Identity and credentials

{% table %}
columns:
  - title: Concern
    key: concern
  - title: On Kubernetes
    key: k8s
  - title: On Universal
    key: universal
rows:
  - concern: "Proxy authentication"
    k8s: "The proxy uses its Pod's ServiceAccount token."
    universal: "You issue a data plane token, distribute it to every host, and pass it with `--dataplane-token-file`. Once a `MeshIdentity` issues workload-based identities, the token must be bound to the proxy's `kuma.io/workload` value. For more information, see [Tokens](/mesh/universal-data-plane/#tokens)."
  - concern: "Token rotation"
    k8s: "The platform rotates the token, and the proxy reloads it without a restart."
    universal: "You own expiry, rotation, and revocation. The proxy picks up a rotated token only after a restart, unless the control plane sets `KUMA_DP_SERVER_AUTHN_ENABLE_RELOADABLE_TOKENS=true`."
  - concern: "Workload identity"
    k8s: "The SPIFFE path defaults to `/ns/{namespace}/sa/{service-account}`, built from the Pod's namespace and ServiceAccount."
    universal: "The SPIFFE path defaults to `/workload/{workload}`, built from the `kuma.io/workload` label that you set on the `Dataplane`. If a `MeshIdentity` selects the proxy and its SPIFFE path uses the workload, the control plane rejects a proxy without the label when it connects."
  - concern: "SPIRE agent socket"
    k8s: "When SPIRE support is enabled, the injector mounts the socket into the Pod."
    universal: "You run the SPIRE agent on the host. The default socket path is `/tmp/spire-agent/public/api.sock`."
{% endtable %}

### Networking

{% table %}
columns:
  - title: Concern
    key: concern
  - title: On Kubernetes
    key: k8s
  - title: On Universal
    key: universal
rows:
  - concern: "Which ports a workload exposes"
    k8s: "Read from the `Service` and the Pod's container ports."
    universal: "You declare `networking.inbound[]` with a `port`, and a `servicePort` and `serviceAddress` where they differ."
  - concern: "The protocol of a port"
    k8s: "Derived from the `Service` port's `appProtocol`."
    universal: "You set `networking.inbound[].protocol`. If unset, it defaults to TCP and the port silently loses every L7 policy."
  - concern: "Which destinations a proxy can reach"
    k8s: "The control plane generates outbounds."
    universal: "You declare `networking.outbound[]` with a `backendRef`, or, with transparent proxying, list destinations in `networking.transparentProxying.reachableBackends`. Without either, the proxy can't reach any destination unless the control plane sets `KUMA_DEFAULTS_RESTRICT_OUTBOUND=false`."
  - concern: "Labels that policies select on"
    k8s: "Taken from Pod labels."
    universal: "You set them under the `Dataplane`'s top-level `labels`."
  - concern: "Transparent proxying"
    k8s: "An init container or the CNI plugin installs the redirect rules inside the Pod network namespace. Transparent proxying can't be turned off."
    universal: "You install the redirect rules on every host and run `kuma-dp` with `--transparent-proxy`. For more information, see [Set up transparent proxying](#set-up-transparent-proxying)."
{% endtable %}

### Service discovery and DNS

{% table %}
columns:
  - title: Concern
    key: concern
  - title: On Kubernetes
    key: k8s
  - title: On Universal
    key: universal
rows:
  - concern: "Service inventory"
    k8s: "Controllers watch Pods and Services and keep the mesh current."
    universal: "Your `Dataplane` resources are the inventory. Every instance that starts, moves, or scales needs an accurate `Dataplane`, so generate them from your provisioning tooling."
  - concern: "The `MeshService` for a workload"
    k8s: "Generated from each `Service`, and read-only."
    universal: "Generated by the control plane from the `kuma.io/workload` label. For more information, see [Control plane automation](#control-plane-automation)."
  - concern: "Virtual IPs"
    k8s: "The `Service` ClusterIP is the `MeshService` virtual IP."
    universal: "The control plane allocates a virtual IP from `241.0.0.0/8`."
  - concern: "Hostnames"
    k8s: "Cluster DNS resolves `Service` names."
    universal: "A default `HostnameGenerator` gives each generated `MeshService` a `<workload>.svc.mesh.local` hostname, where `<workload>` is the `kuma.io/workload` label value."
  - concern: "DNS"
    k8s: "The injector turns on DNS redirection, so the transparent proxy sends DNS queries to the embedded DNS proxy in the sidecar."
    universal: "`kuma-dp` runs an embedded DNS proxy by default (`--dns-enabled`, port 15053), but `kumactl install transparent-proxy` doesn't redirect DNS to it. Pass `--redirect-dns`, or set `redirect.dns.enabled: true` in the transparent proxy config file."
{% endtable %}

### Health and readiness

{% table %}
columns:
  - title: Concern
    key: concern
  - title: On Kubernetes
    key: k8s
  - title: On Universal
    key: universal
rows:
  - concern: "Readiness"
    k8s: "Taken from the Pod's readiness probe."
    universal: "You configure a service probe, or report health from outside. For more information, see [Report application health](#report-application-health)."
  - concern: "A workload shutting down"
    k8s: "A Pod that starts terminating marks its inbounds as not ready right away."
    universal: "You stop `kuma-dp` with `SIGTERM`. It fails its readiness check, so the control plane marks its inbounds as not ready, then drains for `--drain-time` (30 seconds by default) before it exits."
  - concern: "The proxy readiness endpoint"
    k8s: "`/ready` listens on every address, so the kubelet can reach it on the Pod IP."
    universal: "`/ready` listens on loopback (port 9902 by default). To poll it from another host, set the Envoy admin address."
  - concern: "Ejecting a failing endpoint"
    k8s: "`MeshHealthCheck` and `MeshCircuitBreaker`."
    universal: "The same policies, as part of the baseline. For more information, see [Report application health](#report-application-health)."
{% endtable %}

## What you own on Universal

[Universal data plane](/mesh/universal-data-plane/) documents each field and flag.
The following sections cover the work around them that Kubernetes would have done for you.

### Supervise the proxy

When Envoy fails, `kuma-dp` stops, and it stays down until a process manager restarts it.
{{site.mesh_product_name}} doesn't ship a unit file.
Run `kuma-dp` under a process manager with a restart policy, as the same user you excluded when you installed the transparent proxy.

The following systemd unit restarts `kuma-dp` 5 seconds after it stops:

```ini
[Service]
User=kuma-dp
Restart=always
RestartSec=5
ExecStart=/usr/local/bin/kuma-dp run \
  --cp-address https://control-plane.internal:5678 \
  --dataplane-file /etc/kuma/backend-01.yaml \
  --dataplane-token-file /etc/kuma/token \
  --transparent-proxy
```

Because the unit passes `--dataplane-file`, the control plane creates the `Dataplane` when the proxy connects and deletes it 10 seconds after the proxy disconnects.
If you apply `Dataplane` resources ahead of time from configuration management instead, you also remove them when you retire an instance.

### Set up transparent proxying

Transparent proxying on Universal is a separate step that you run as root on every host.
`kuma-dp` doesn't change firewall rules.
See [Transparent proxying](/mesh/universal-data-plane/#transparent-proxying) for the install commands and the config file.

Around the install, you own three things:
* The `kuma-dp` user: create it before you install the rules, because the rules exclude it by name or UID (`kuma-dp` or `5678` by default).
* Persistence: the rules don't survive a reboot unless you re-apply them at boot, or install them with `--store-firewalld` on hosts that use `firewalld`.
* Exclusions: add `--exclude-inbound-ports` for ports that must bypass the proxy, and `--vnet` for virtual networks such as Docker bridges.

{:.warning}
> The redirect rules identify proxy traffic by the user that owns the connection.
> If `kuma-dp` runs as a different user than the one you passed to `kumactl install transparent-proxy`, the rules redirect its own outbound traffic back into it, and the traffic loops.
> Start `kuma-dp` as exactly that user.

If you don't want to manage firewall rules, skip transparent proxying and declare [outbounds](/mesh/universal-data-plane/#outbounds) instead.
The application then reaches each destination on `127.0.0.1` at the port you assign.

### Report application health

Application health is the gap that's easiest to miss, because the application keeps receiving traffic without any error.

On Kubernetes, the kubelet runs your probes and writes Pod readiness into the `Dataplane`.
Consumers stop receiving an endpoint as soon as it isn't ready.

On Universal, the control plane checks that Envoy is ready, but not that the application is.
An inbound without a service probe or reported health counts as healthy.
An application that's still starting, stuck, or failing keeps receiving traffic while its proxy is up.

Close the gap on both sides:
1. Add a [service probe](/mesh/universal-data-plane/#readiness) to every inbound, or run an external health checker that reports readiness on the `Dataplane`.
   A service probe opens a TCP connection to the application port.
   It doesn't check an HTTP path, so a process that accepts connections but doesn't serve requests still looks healthy.
1. Apply [`MeshHealthCheck`](/mesh/policies/meshhealthcheck/) and [`MeshCircuitBreaker`](/mesh/policies/meshcircuitbreaker/), so consumers detect and eject a failing endpoint themselves.
   On Kubernetes, these policies add a layer of protection.
   On Universal, treat them as part of the baseline.

## Control plane automation

A Universal zone control plane running against a non-Kubernetes store generates:

- `MeshService` resources, one per distinct `kuma.io/workload` label value, with a port per inbound.
  It re-checks every 2 seconds by default (`KUMA_MESH_SERVICE_GENERATION_INTERVAL`), and removes a `MeshService` an hour after its last proxy disappears (`KUMA_MESH_SERVICE_DELETION_GRACE_PERIOD`).
  The control plane doesn't generate a `MeshService` for a `Dataplane` without that label, so policies and routes can't target the workload.
  Set `KUMA_MESH_SERVICE_GENERATION_INTERVAL` to `0` to turn generation off and manage `MeshService` resources manually.
- `Workload` resources, on the same basis.
- Virtual IPs and hostnames, allocated from the IPAM ranges (`241.0.0.0/8` for `MeshService`, `242.0.0.0/8` for `MeshExternalService`), so a Universal workload reaches a destination by name rather than by address.

## Zone proxies

A regular `Dataplane` that declares `networking.listeners` of type `ZoneIngress` or `ZoneEgress` serves cross-zone traffic.
Those proxies authenticate the same way as any other: with a data plane token.

## What doesn't change

The mesh behaves the same way in both modes.
The following features work identically on Universal and on Kubernetes:

- mTLS, workload identity, and certificate rotation
- Every [policy](/mesh/policies/)
- Multi-zone routing through zone proxies
- `MeshExternalService`, `MeshMultiZoneService`, and `MeshPassthrough`

On Universal, you apply these resources with `kongctl` or the API instead of `kubectl`, and identities follow the Universal SPIFFE path.

## Choosing between Universal and Kubernetes

{% table %}
columns:
  - title: Choose Kubernetes when
    key: k8s
  - title: Universal is a good fit when
    key: universal
rows:
  - k8s: "Your workloads already run on Kubernetes, or can. The platform supplies identity, restarts, readiness, and service inventory, and the mesh uses them directly."
    universal: "You run workloads on VMs, bare metal, or ECS, on their own or in the same mesh as Kubernetes workloads."
  - k8s: "You'd rather not extend your configuration management to proxy lifecycle, credentials, and firewall rules."
    universal: "You already run configuration management, secret distribution, and process supervision, and adding the proxy to them is routine work."
  - k8s: "You want application readiness to reach the mesh without extra configuration."
    universal: "You can define service probes on every inbound, or run an external health checking system."
  - k8s: "You want the mesh to track scaling and rescheduling on its own."
    universal: "Your instance inventory is already automated, so generating and retiring `Dataplane` resources fits into existing tooling."
{% endtable %}

Both modes can run in the same mesh.
If you move a workload to Kubernetes later, your policies stay the same.
