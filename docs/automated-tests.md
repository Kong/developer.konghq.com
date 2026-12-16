# Automated tests

We run automated tests against our how-to guides to make sure the instructions still work. The test harness itself (how tests are extracted from pages, how to run them locally, how to author testable steps) is documented in [`tools/automated-tests/README.md`](../tools/automated-tests/README.md).

This page covers running the tests through GitHub Actions, either on demand or on their schedules.

## Workflows

| Workflow | File |
|---|---|
| [Scheduled Automated Tests](https://github.com/Kong/developer.konghq.com/actions/workflows/automated-tests.yaml) | `.github/workflows/automated-tests.yaml` | 
| [Gateway Automated Tests](https://github.com/Kong/developer.konghq.com/actions/workflows/gateway-tests.yaml) | `.github/workflows/gateway-tests.yaml` |
| [AI Gateway Automated Tests](https://github.com/Kong/developer.konghq.com/actions/workflows/ai-gateway-automated-tests.yaml) | `.github/workflows/ai-gateway-automated-tests.yaml` | 
| [Event Gateway Automated Tests](https://github.com/Kong/developer.konghq.com/actions/workflows/event-gateway-tests.yaml) | `.github/workflows/event-gateway-tests.yaml` |
| [Build Automated Tests Docker Image](https://github.com/Kong/developer.konghq.com/actions/workflows/build-automated-tests-image.yaml) | `.github/workflows/build-automated-tests-image.yaml` | 

Every workflow can also be triggered manually from the **Actions** tab in GitHub (**Run workflow**), or with the GitHub CLI, e.g.:

```bash
gh workflow run event-gateway-tests.yaml --repo Kong/developer.konghq.com
```

The `Scheduled Automated Tests` workflow runs the on-prem Gateway suite against the version in its matrix; it takes no inputs. Use the product-specific workflows when you need control over the image or target environment.

## Mesh pilot

The Kong Mesh how-tos run only in product mode, from a local or CI shell, and are not part of any scheduled workflow or of the full scan:

```bash
cd tools/automated-tests
MESH_VERSION=3.0.0 PRODUCTS=mesh DEPLOYMENT_MODEL=on-prem npm run run-tests
MESH_VERSION=3.0.0 PRODUCTS=mesh DEPLOYMENT_MODEL=konnect npm run run-tests
```

`MESH_VERSION` must be set on the build step, because the harness scrapes the rendered site: `MESH_VERSION=3.0.0 CONTENT_TYPE=how_to make run` (or the same variable passed to `exe/build`) makes every Mesh page render that version. An on-prem Mesh run needs no Gateway license. The Konnect Mesh run covers `connect-universal-zone-to-konnect-api`, `connect-kubernetes-zone-to-konnect-api`, and `deploy-mesh-using-terraform-and-konnect`; it needs `TESTS_KONNECT_TOKEN`, creates and deletes real Konnect resources through each page's cleanup section, and resets only local state (a fresh k3d cluster, the working directories, and any `kuma-cp` process). See the [harness README](../tools/automated-tests/README.md) for the pilot's scope.
