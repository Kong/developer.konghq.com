# automated-tests

We want to ensure that our docs are functional and remain accurate. We verify that our how-tos can be followed from top to bottom by executing the instructions on the page.

## Prereqs

To generate the instruction files, the dev site must be running locally.

## How it works

The process consists of two stages:

1. Generating instruction files from the pages.
2. Running the instruction files.

There's a config file `config/tests.yaml` with some basic configuration for the tests, i.e.

* `instructionsDir`: The path to where the instruction files are located.
* `baseUrl`: The base URL of the dev site.

### Config: `runtimes.yaml`

The `config/runtimes.yaml` file defines the runtime configurations grouped by **deployment model** and **product**.

The top-level keys are deployment models (`on-prem`, `konnect`). Under each deployment model, products are listed (e.g. `gateway`, `ai-gateway`, `operator`, `event-gateway`, `kic`).

Each product can define:

* `versions`: A list of supported versions with version-specific env variables (e.g. `KONG_IMAGE_NAME`, `KONG_IMAGE_TAG`).
* `env`: Environment variables shared across all versions.
* `setup`: Commands to run when setting up the product. May include sub-keys like `rbac` and `wasm` for alternative setup modes.
* `cleanup`: Commands to run after all tests for this product are done.
* `reset`: Commands to run between each test to reset the environment.

Example structure:

```yaml
on-prem:
  gateway:
    versions: ...
    env: ...
    setup: ...
    cleanup: ...
    reset: ...
  ai-gateway:
    versions: ...
    env: ...
    setup: ...
    cleanup: ...
    reset: ...
  operator:
    setup: ...
    cleanup: ...
    reset: ...

konnect:
  gateway:
    setup: ...
    cleanup: ...
    reset: ...
  event-gateway:
    setup: ...
    cleanup: ...
    reset: ...
```

### Generating instructions files

The script will iterate over the list of `how-tos`, check if it needs to generate instruction files for that file, by testing the following conditions:

* The front matter doesn't include `automated_tests: false`.
* The file's content doesn't include `@todo`
* One of `gateway`, `ai-gateway`, `event-gateway`, or `operator` is set as `products` in the front matter.

Next, it spins up a headless browser and visits the corresponding URL for each `how-to`. For every page, it extracts instructions from data-attributes on the page. These can be about the test's setup or the steps to run:

* **Setup**: pulls the value of all the elements with the `data-test-setup` attribute. The value can be:
  * `konnect`
  * `operator`
  * A json indicating the product and the `min_version`, i.e. `{ gateway: '3.9' }`. This and `konnect` are mutually exclusive.
* **Steps**: pulls the value of all the elements with the `data-test-step` attribute. These represent both the steps the test needs to execute and `validations` that act as the assertions.
  * `data-test-step='block'`: indicates that the extractor can copy the associated code snippet and paste it in the instructions file as a bash command.
  * `data-test-step=json`: When the value is a json object, it represents the configuration of a `validation` step, which the test will treat as an assertion.

For products configured with `extractInstructionsAs: block` in `config/tests.yaml` (`kic`), every `data-test-step` element, including rendered validation blocks, is copied as a plain bash command instead of a JSON assertion. A block fence can also carry `data-test-retry-count`: the extracted command becomes a structured step that the runner repeats with exponential backoff (5s initial delay doubling per attempt, capped at 30s), so readers see a single command while the test waits out asynchronous provisioning.

How-to series are extracted as one instruction file: the extractor starts at the series' first page and follows the `data-test-series-next` links, appending every continuation page's steps in series order. Continuation pages therefore carry their own step markers but no instruction file of their own.

After extracting the information, it generates an instruction file at `<url-path>/<deployment-model>/<product>.yaml` (e.g. `how-to/my-guide/on-prem/gateway.yaml`, `how-to/my-guide/konnect/gateway.yaml`) and stores them in `instructionsDir`.

### How to run it

From the root of the repo run:

1. `cd tools/automated-tests`
1. `npm ci` - installs dependencies
1. `npm run generate-instruction-files`

By default, it will iterate over all the how-tos, but it also supports generating instruction files for a subset of how-tos by passing their urls, i.e.

`npm run generate-instruction-files -- --urls="${BASE_URL:-http://localhost:8888}/how-to/x/" --urls="${BASE_URL:-http://localhost:8888}/how-to/y/"`

`BASE_URL` is only needed when the dev server is not at `http://localhost:8888` (a worktree claims its own port offset automatically; the resolved entry URL is in `tmp/dev-url`). Only `--urls` values are used as given: `--files` and `--product` prefix the resolved dev-server target.

or by passing the corresponding files, i.e.

`npm run generate-instruction-files -- --files='../../app/_how-tos/x.md' --files='../../app/_how-tos/y.md'`.

or by scoping to a single product, i.e.

`npm run generate-instruction-files -- --product=ai-gateway`

This collects the how-to files under `app/_how-tos/<product>` (via `collect-how-to-files.mjs`), skipping any version snapshot folder (e.g. `v1/`), which holds a frozen snapshot of a previous major. The collected files then go through the same testability filtering as the full scan, so a how-to is skipped if it sets `automated_tests: false` or `published: false`, contains `@todo`, or is a non-first page of a series. Event-gateway and ai-gateway how-tos can also be skipped for their minimum version, each by its own gate. The event-gateway gate compares a guide's `min_version` for `event-gateway` with the Event Gateway version under test, the minimum of the numeric values among `KONG_IMAGE_TAG` and `KONNECT_EVENT_GATEWAY_MIN_VERSION`. The ai-gateway gate compares a guide's `min_version` for `ai-gateway` with the AI Gateway version under test, the minimum of the numeric values among `KONG_IMAGE_TAG` and `KONNECT_AI_GATEWAY_MIN_VERSION`. Each gate reads only its own product's inputs. A version input contributes the text before its first `-`, so the release-candidate tag `2.3.2-rc.2` contributes `2.3.2`. A guide needing a newer version than the one under test is skipped with a `min-version` reason (e.g. `Requires Event Gateway >= 1.3, generating for 1.1`, or `Requires AI Gateway >= 2.3, generating for 2.2`). Unset or non-numeric inputs (`latest`, `next`) never gate, so scheduled runs with empty inputs generate everything. Each skipped file gets a `Skipping file` log line with the reason, and a row in the skip manifest that the test report reads. A how-to with no `permalink` is tested through its derived URL.

Generation never prunes `instructionsDir`: a guide the min-version gate skips (say, in a local `KONG_IMAGE_TAG=1.1` generation) keeps the instruction file a previous `latest` generation wrote, and Stage 2 keeps running it. CI is unaffected (`input/` is gitignored and regenerated on every run); locally, delete `input/instructions/` first when re-targeting an older version.

The run scrapes the dev site selected by `BASE_URL` when it is set, otherwise `baseUrl` in `config/tests.yaml` (unchanged default: `http://localhost:8888`). It prints the resolved target before visiting the first page, and exits with an error if the selected value is not an absolute `http`/`https` URL. Only `--urls` bypasses the resolved target; its values are used exactly as given. `--urls` and `--product` are mutually exclusive; passing both raises an error.

### Unit tests for the tooling

The scripts in this directory have their own unit tests, which use Node's built-in test
runner. They need no docker container, no license, and no running site:

`npm test`

The tests cover URL selection for instruction-file generation: which how-tos each mode
(`--urls`, `--files`, `--product`, or no argument) turns into a test target, and which ones
it skips. They copy the how-to pages in `fixtures/how-tos` into a temporary directory, so
they never read `app/_how-tos`. Add a fixture page there to cover a new case.

### Running the tests

1. First, it groups the tests by **deployment model** (from the parent directory name, e.g. `on-prem`, `konnect`) and **product** (from the instruction file's base name, e.g. `gateway.yaml`, `operator.yaml`).
1. Pulls the docker image with all the necessary tools, published by `.github/workflows/build-automated-tests-image.yaml` as `ghcr.io/kong/automated-tests:latest`. The image is public and multi-arch (`linux/amd64` and `linux/arm64`), so a run pulls it without logging in. The Dockerfile it builds lives in `tools/automated-tests/docker/Dockerfile`.
 An image already present locally is used as-is, so pull the tag again after it is republished, and note that a Dockerfile change reaches a run only once the publish workflow has shipped it.
1. Sets up the environment by running in the container the commands defined in `tools/automated-tests/config/runtimes.yaml` under the corresponding `<deployment-model>.<product>` key. It also sets the `ENV` variables defined there in the container. For products that have versions, it will set the corresponding env variables defined under `versions` of the entry matching `GATEWAY_VERSION`.
 E.g. for on-prem gateway, when running the tests with `GATEWAY_VERSION='3.9'` it will set the env variables defined in `on-prem.gateway.versions` for the entry `version: '3.9'`.
1. Tests can be scoped to a specific product by setting the `PRODUCTS` env variable, e.g. `PRODUCTS=gateway`.
1. Tests can be scoped to a specific deployment model by setting the `DEPLOYMENT_MODEL` env variable, e.g. `DEPLOYMENT_MODEL=on-prem`.
1. If the `PRODUCTS` and `DEPLOYMENT_MODEL` filters match no instruction file, the run prints the active filter values and exits with code 1 instead of reporting zero tests and passing.
1. Runs the `setup` commands defined in `runtimes.yaml` once, and after each test it resets it by running the commands under `reset`.
1. For each instruction file (test), it runs its `prereqs` block.
1. Then, it runs the steps sequentially. Steps that are strings are executed as bash commands. Validation steps (defined as json objects), are treated as assertions. They run custom code based on the step's configuration and fail/success depending on the expectation. The validation functions are defined in `tools/automated-tests/instructions/validations.js`.
1. After all the tests for a particular deployment model + product are run, the commands defined in `cleanup` are executed and the corresponding container is removed.

#### Expected failures

There are things we can't test at the moment, like third-party integrations, webhooks, etc. However, that doesn't mean we can't test whether the gateway is set up correctly. The `config/expected_failures.yaml` file allows you to mark specific tests as expected to fail, providing the expected error message.
Expected failures do not fail the build.

### How to run them

Make sure you export your kong license as an env variable, i.e. `export KONG_LICENSE_DATA=...`

From the root of the repo run:

1. `cd tools/automated-tests`
1. `npm ci` - installs dependencies
1. `GATEWAY_VERSION='3.9' DEPLOYMENT_MODEL='on-prem' PRODUCTS='gateway' npm run run-tests`

By default, it will run all the instruction files, but it also supports running specific tests, i.e.

`GATEWAY_VERSION='3.9' npm run run-tests -- --files='<path-to-instruction-file1>' --files='<path-to-instruction-file2>'`

#### Run on-prem operator tests

`DEPLOYMENT_MODEL='on-prem' PRODUCTS='operator' npm run run-tests`

Operator how-tos are testable on-prem and on Konnect: the generator extracts operator pages into `on-prem/operator.yaml` and `konnect/operator.yaml` instruction files. The `on-prem.operator` runtime installs the operator from the documented commands into a fresh k3d cluster and writes the license from `KONG_LICENSE_DATA` to `license.json` for the documented `KongLicense` apply.

The on-prem operator runtime also writes `event-gateway-license.jws` from `KONG_EVENT_GATEWAY_LICENSE` for the Event Gateway pages whose `kubectl create secret generic gw-admin-license` step reads it with `--from-file`. Export the license token as it comes, with no encoding step:

```bash
export KONG_EVENT_GATEWAY_LICENSE="$(cat event-gateway-license.jws)"
```

The write is best effort: with the variable unset or empty, no file is written and setup still succeeds, so the rest of the on-prem operator suite runs without the license.

Each operator instruction file executes its page's documented steps against the runtime-provided cluster. Operator is extracted in `default` mode, so each element's own `data-test-step` decides how it runs: a `block` fence is copied as a bash command, and a `{% validation %}` block is extracted as a JSON assertion (a `request-check` assertion carries its `status_code`). Document an expected non-2xx response (for example a 404 isolation check) as a `custom-command` rather than a `request-check`: the `request-check` snippet renders a copyable curl with `--fail-with-body`, which exits non-zero as soon as the response is not 2xx.

#### Run konnect operator tests

`DEPLOYMENT_MODEL='konnect' PRODUCTS='operator' npm run run-tests`

The `konnect.operator` runtime deletes every control plane in the Konnect org the token belongs to and creates a fresh k3d cluster. It does not pre-install the operator: each konnect page installs it from its own documented Helm steps (extracted via the `prereqs/products/operator.md` include, which sets `ENABLE_CONTROLLER_KONNECT=true` and waits for the controller deployment to become available). The test steps then apply the pages' `KonnectAPIAuthConfiguration` and custom resources, which the operator reconciles against that org.

Requirements and behavior:

* `TESTS_KONNECT_TOKEN` must be exported: it is the Konnect token the operator authenticates with.
* `KONG_LICENSE_DATA` is not required for konnect operator runs: konnect pages never apply a `KongLicense`.
* Reset and cleanup delete **every control plane in the token's org** through the Konnect API, so the token must belong to a dedicated docs test org, never a shared one.
* The transit gateway how-to creates real AWS resources (an EC2 transit gateway and a RAM resource share). It needs `TESTS_AWS_REGION`, `TESTS_AWS_ACCESS_KEY_ID`, and `TESTS_AWS_SECRET_ACCESS_KEY` exported, and it deletes the resources it creates in its cleanup.

#### Run unreleased gateway version

`GATEWAY_VERSION='3.12' PRODUCTS=gateway DEPLOYMENT_MODEL=on-prem KONG_IMAGE_TAG=nightly KONG_IMAGE_NAME=kong/kong-gateway-dev npm run run-tests`

#### Run konnect event-gateway tests

`DEPLOYMENT_MODEL='konnect' PRODUCTS='event-gateway' npm run run-tests`

#### Run konnect ai-gateway tests

`DEPLOYMENT_MODEL='konnect' PRODUCTS='ai-gateway' npm run run-tests`

#### Run the Mesh pilot

The Mesh how-tos are annotated in a pilot only: the on-prem Universal series and three Konnect API how-tos (a Universal zone, a Kubernetes zone, and a Terraform deployment). Mesh is testable in product mode only, so `mesh` is not in the full scan's product list and a scheduled run never picks up an unannotated Mesh page or the frozen `app/_how-tos/mesh/v2/` snapshot.

```bash
MESH_VERSION=3.0.0 CONTENT_TYPE=how_to make run
cd tools/automated-tests
MESH_VERSION=3.0.0 npm run generate-instruction-files -- --product=mesh
MESH_VERSION=3.0.0 PRODUCTS=mesh DEPLOYMENT_MODEL=on-prem npm run run-tests
MESH_VERSION=3.0.0 PRODUCTS=mesh DEPLOYMENT_MODEL=konnect npm run run-tests
```

`MESH_VERSION` overrides the version rendered into every Mesh page, so an unreleased Mesh version can be tested. It accepts a release (`3.0`) or a full version (`3.0.0`), matching `app/_data/products/mesh.yml`. It has to be set on the build step, because the harness scrapes the rendered site; setting it only on the test run changes nothing a page renders. Leave it unset to render the release marked `latest`. A value with no matching Mesh release fails the build rather than serving a page whose image tag and chart version cannot be pulled.

An on-prem Mesh run needs no Kong Gateway license, because the pilot's self-managed control plane does not consume one. Its runtime block in `config/runtimes.yaml` runs no setup command; each page starts its own control plane. The reset and cleanup remove the pilot's three containers, its Docker network and its working directory.

The Konnect Mesh run covers `connect-universal-zone-to-konnect-api`, `connect-kubernetes-zone-to-konnect-api`, and `deploy-mesh-using-terraform-and-konnect`. It needs `TESTS_KONNECT_TOKEN` (the token must belong to a dedicated docs test org; the pages create and delete real Konnect resources). Its `konnect.mesh` runtime block runs no setup command, sets `TF_CLI_ARGS_apply=-auto-approve`, `TF_CLI_ARGS_destroy=-auto-approve`, and `TF_IN_AUTOMATION=1` for Terraform, and resets local state only: it kills any leftover `kuma-cp`, removes the `kong-mesh-zone` and `mesh-terraform` working directories, and recreates the k3d cluster `mesh-konnect-test`. It makes no Konnect API call; each page's cleanup section deletes the control plane, the system account, and the zone it created. The UI pages, `deploy-mesh-scoped-zone-proxies`, and the scenarios series keep `automated_tests: false`.

#### Supported Env variables

| Variable | Description | Required | Default Value |
|----------|-------------|----------|---------------|
| `GATEWAY_VERSION` | Specifies which gateway version to run the tests against. Required for products with a version matrix. | conditional | null |
| `DEPLOYMENT_MODEL` | Specifies which deployment model (`on-prem`/`konnect`) to run, runs all by default. | false | null |
| `PRODUCTS` | Specifies which products to test (e.g. `gateway`, `ai-gateway`, `operator`, `event-gateway`, `mesh`). | true | null |
| `MESH_VERSION` | Mesh only. Selects the Mesh release (`3.0`) or full version (`3.0.0`) rendered into every Mesh page. Read at build time, so it must be set when the site is built (or the dev server is started), not only on the test run. Unset renders the release marked `latest`; a value with no matching release fails the build. | false | null |
| `CONTINUE_ON_ERROR` | Whether to continue running tests after a test fails. | false | null |
| `KONNECT_DOMAIN` | Selects the Konnect target for the run (e.g. `konghq.tech` to run against the internal environment). Also builds the site if you pass it to `exe/build`, so the rendered commands and the test run agree. | false | `konghq.com` |
| `KONNECT_EVENT_GATEWAY_MIN_VERSION` | Sets the minimum Konnect Event Gateway version that the `get.konghq.com/event-gateway` quickstart script deploys. Passed through to the test container only when set. At generation time, its numeric value (with `KONG_IMAGE_TAG`'s) is the Event Gateway version under test that gates event-gateway how-tos whose `min_version` is newer; unset or non-numeric values never gate. | false | null |
| `KONG_IMAGE_TAG` | Sets the data plane image tag (e.g. `kong-event-gateway:<tag>`, or a `kong-gateway-dev` nightly for unreleased gateway runs) via the matching `runtimes.yaml` entry. At generation time, its numeric value is part of both products' versions under test: the minimum of it and `KONNECT_EVENT_GATEWAY_MIN_VERSION` gates event-gateway how-tos, and the minimum of it and `KONNECT_AI_GATEWAY_MIN_VERSION` gates ai-gateway how-tos. Unset or non-numeric values never gate. | false | null |
| `KONNECT_AI_GATEWAY_MIN_VERSION` | Sets the minimum Konnect AI Gateway version that the `get.konghq.com/ai` quickstart script deploys. Passed through to the test container only when set. At generation time, its numeric value (with `KONG_IMAGE_TAG`'s) is the AI Gateway version under test that gates ai-gateway how-tos whose `min_version` is newer; unset or non-numeric values never gate. | false | null |
| `KONG_EVENT_GATEWAY_LICENSE` | The Event Gateway license token as it comes, with no encoding step. Passed to the on-prem operator test container only when set, where the runtime writes it to `event-gateway-license.jws` for the documented `--from-file` steps. Never written to the persisted environment file. | false | null |
