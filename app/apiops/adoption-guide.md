---
title: Adopt APIOps with Kong
content_type: reference
layout: reference
description: Plan your move to APIOps with {{site.insomnia}}, Inso CLI, decK, kongctl, and {{site.dev_portal}}. Learn which practices to adopt first, how to split ownership between teams, and how to grow from a single pipeline to a governed API platform.

products:
  - gateway
  - insomnia
  - dev-portal
  - catalog

tools:
  - deck
  - inso-cli
  - kongctl

works_on:
  - on-prem
  - konnect

tags:
  - apiops
  - ci/cd

breadcrumbs:
  - /apiops/

related_resources:
  - text: APIOps
    url: /apiops/
  - text: APIOps with decK
    url: /deck/apiops/
  - text: Federated configuration with decK
    url: /deck/apiops/federated-configuration/
  - text: Run Inso CLI in CI
    url: /inso-cli/continuous-integration/
  - text: Publish from CI/CD with kongctl
    url: /kongctl/ci-cd/github-actions/
  - text: Follow an API change through KongAirlines
    url: /konnect-reference-platform/apiops/
---

<!-- Intro: who this guide is for and what they'll have when they finish. -->

## Why adopt APIOps

<!-- From manual Admin API/UI changes to spec-first, Git-driven, reviewed changes. -->

## Install the tools

<!-- Prerequisites at the org level: Git hosting, CI runner, a Gateway or Konnect control plane, an OpenAPI spec (or a plan to write one). -->

An APIOps pipeline with Kong uses several tools. They aren't alternatives: each one handles a different part of the API lifecycle, and the stages in this guide hand work from one tool to the next.

### {{site.insomnia}}

API teams use {{site.insomnia}} to design the OpenAPI spec, lint it while they write, and write tests for it. With [Git Sync](/how-to/synchronize-with-git/), the spec, the linting ruleset, and the tests live in the same repository as the rest of your pipeline.

Used in [Stage 1](#stage-1-design-and-lint-the-spec) and [Stage 2](#stage-2-test-the-spec-in-ci).

### GitHub Action runner's configuration

#### Inso CLI

Inso CLI runs the same linting and tests as {{site.insomnia}}, without the app, so your CI pipeline can block a change that breaks the spec. Install it in GitHub Actions with the setup action:

```yaml
- uses: kong/setup-inso@v2
  with:
    inso-version: 11.3.0
```

Used in [Stage 1](#stage-1-design-and-lint-the-spec), [Stage 2](#stage-2-test-the-spec-in-ci), and [Enforce governance](#enforce-governance). See [Continuous integration with Inso CLI](/inso-cli/continuous-integration/).

#### decK

decK turns the spec into {{site.base_gateway}} configuration, adds plugins and environment values, checks the result, and deploys it. It works with both {{site.konnect_short_name}} and self-managed {{site.base_gateway}}. Install it in GitHub Actions with the setup action:

```yaml
- uses: kong/setup-deck@v1
```

decK reads its {{site.konnect_short_name}} connection from the `DECK_KONNECT_TOKEN` and `DECK_KONNECT_CONTROL_PLANE_NAME` environment variables.

Used in [Stage 3](#stage-3-generate-and-validate-gateway-configuration), [Stage 4](#stage-4-deploy-with-review), and [Enforce governance](#enforce-governance). See [Continuous integration with decK](/deck/apiops/continuous-integration/).

#### kongctl

kongctl manages {{site.konnect_short_name}} platform resources, such as APIs, {{site.dev_portal}}s, and control planes. It only works with {{site.konnect_short_name}}. It can also run decK as part of its own plan, so one command deploys both the {{site.base_gateway}} configuration and the {{site.konnect_short_name}} resources. Install it in GitHub Actions with the setup action:

{% raw %}
```yaml
- uses: kong/setup-kongctl@v1
  env:
    KONGCTL_DEFAULT_KONNECT_PAT: ${{ secrets.KONNECT_TOKEN }}
    KONGCTL_DEFAULT_KONNECT_REGION: ${{ vars.KONNECT_REGION }}
```
{% endraw %}

Used in [Stage 4](#stage-4-deploy-with-review), [Stage 5](#stage-5-publish-to-your-developer-portal), and [Enforce governance](#enforce-governance). See [APIOps for {{site.konnect_short_name}} with kongctl and GitHub Actions](/kongctl/ci-cd/github-actions/).

## Assess where you are today

<!-- Maturity stages: manual, scripted, declarative, fully automated and governed. Help readers place themselves. -->

## Avoid configuration collision

<!-- Platform team vs. API teams: specs, plugins, environments, governance rules. -->

Deck syncs the gateway with the configuration file. To avoid a team deleting another team's entities, you assign a tag to each team with `select_tags`. With tags, `deck gateway sync` only changes entities that carry the file's tags, and ignore any entity that doesn't carry it:

```yaml
# team-flights.yaml
_format_version: "3.0"
_info:
  select_tags:
    - team-flights
services:
  - name: flights
    url: https://flights.internal
    routes:
      - name: flights
        paths:
          - /flights
```

See [Federated configuration with decK](/deck/apiops/federated-configuration/).

### kongctl

Assign {{site.konnect_short_name}} resources to a namespace. kongctl only reconciles resources in the namespaces your files declare:

```yaml
_defaults:
  kongctl:
    namespace: team-flights
apis:
  - ref: flights-api
    name: Flights API
```

See [Ownership, namespaces, and protection](/kongctl/declarative/ownership/).

## Choose your source of truth

<!-- OpenAPI spec as the contract; decK state files and kongctl declarative config as derived artifacts. -->

### {{site.insomnia}}

Store the OpenAPI spec in an {{site.insomnia}} project with [Git Sync](/how-to/synchronize-with-git/) enabled, so every spec change is a commit that your pipeline can react to.

### decK

Generate the {{site.base_gateway}} configuration from the spec instead of writing it by hand. Add `x-kong-*` extensions to the spec to carry plugin configuration:

```sh
deck file openapi2kong --spec openapi.yaml --output-file kong.yaml
```

See [`deck file openapi2kong`](/deck/file/openapi2kong/).

### kongctl

Reference the same spec file from your API version, so the {{site.dev_portal}} always shows the spec that's in Git:

```yaml
apis:
  - ref: flights-api
    name: Flights API
    versions:
      - ref: flights-api-v1
        version: "1.0.0"
        spec: !file ./specs/flights.yaml
```

See [File values and path boundaries](/kongctl/declarative/files/).

## Plan your repository structure

<!-- Monorepo vs. per-team repos, where specs and generated config live, branch and environment strategy. -->

Keep the spec, the {{site.base_gateway}} configuration, and the {{site.konnect_short_name}} configuration in the same repository, so one pull request can change all three:

```
specs/
  flights.yaml          # OpenAPI spec, edited in Insomnia
.spectral.yaml          # Spec linting ruleset, used by Insomnia and Inso CLI
.insomnia/              # Git Sync data: collections, environments, tests
kong/                   # decK
  plugins/              # Plugin files owned by each API team
  platform/             # Global plugins owned by the platform team
  patches/
    dev.yaml            # Environment-specific values, such as upstream URLs
    prod.yaml
  ruleset.yaml          # Governance rules for deck file lint
konnect/                # kongctl
  apis.yaml             # APIs, versions, and publications
  portal.yaml           # Dev Portal configuration
  control-planes.yaml   # Control planes, with _deck pointing at kong/
```
{:.no-copy-code}

## Build the pipeline in stages

### Stage 1: Design and lint the spec

<!-- Insomnia API specs, custom linting rules, Git Sync. -->

#### {{site.insomnia}}

Write the spec in the **Spec** tab of an API Collection. To apply your own rules, add a Spectral ruleset as `.spectral.yaml`:

```yaml
extends: spectral:oas
rules:
  tag-description:
    description: Tags must have a description.
    given: $.tags[*]
    severity: warn
    then:
      field: description
      function: truthy
```

See [Add custom linting rules](/how-to/add-custom-linting-rules/).

#### Inso CLI

Run the same rules in CI against the spec file:

```sh
inso lint spec ./specs/flights.yaml --ruleset .spectral.yaml --ci
```

### Stage 2: Test the spec in CI

<!-- Inso CLI lint and tests, mock servers. -->

#### {{site.insomnia}}

Write tests as [pre-request and after-response scripts](/insomnia/scripts/) on your requests. Use a [mock server](/insomnia/mock-servers/) to test against the spec before the backend exists.

#### Inso CLI

Run the collection from the Git Sync data in CI. Inso CLI exits with a non-zero code when a test fails:

```sh
inso run collection <collection-id> --env <environment-id> --workingDir .insomnia --ci
```

See [`inso run collection`](/inso-cli/reference/run_collection/).

### Stage 3: Generate and validate Gateway configuration

<!-- deck file openapi2kong, lint, validate, merge platform plugins. -->

#### decK

Convert the spec, add plugins, apply environment values, merge platform configuration, and validate the result:

```sh
deck file openapi2kong --spec specs/flights.yaml --select-tag team-flights --output-file kong.yaml
deck file add-plugins -s kong.yaml kong/plugins/flights.yaml -o kong.yaml
deck file patch -s kong.yaml kong/patches/dev.yaml -o kong.yaml
deck file merge kong.yaml kong/platform/*.yaml -o kong.yaml
deck file lint -s kong.yaml kong/ruleset.yaml
deck file validate kong.yaml
```

See [APIOps with decK](/deck/apiops/) for the full sequence.

#### kongctl

Lint the {{site.konnect_short_name}} declarative configuration with a ruleset in the same format as decK rulesets:

```sh
kongctl lint -f konnect/ -R -r ruleset.yaml
```

See [`kongctl lint`](/kongctl/lint/).

### Stage 4: Deploy with review

<!-- deck gateway dump, diff, sync; approvals and promotion between environments. -->

Choose one way to deploy. Use decK on its own for self-managed {{site.base_gateway}}, or when only {{site.base_gateway}} configuration changes. If you use {{site.konnect_short_name}} and also manage APIs or {{site.dev_portal}}s with kongctl, let kongctl run decK so both deploy in one plan.

{% navtabs "stage-4" %}
{% navtab "decK" %}

Back up the current state, post the diff on the pull request, and sync on merge:

```sh
deck gateway dump -o backup.yaml --select-tag team-flights
deck gateway diff kong.yaml --select-tag team-flights
deck gateway sync kong.yaml --select-tag team-flights
```

`deck file openapi2kong --select-tag` tags every entity it generates, but it doesn't add `_info.select_tags` to the file. Pass `--select-tag` to `diff` and `sync` as well. Without it, `deck gateway sync` deletes every entity that isn't in the file, including other teams' entities.

{% endnavtab %}
{% navtab "kongctl with decK" %}

To deploy {{site.base_gateway}} and {{site.konnect_short_name}} configuration in one plan, point a control plane at your decK files:

```yaml
control_planes:
  - ref: prod-cp
    name: prod-cp
    _deck:
      files:
        - ../kong.yaml
      flags:
        - --select-tag=team-flights
```

Then show the diff on pull requests and apply on merge:

```sh
kongctl diff --mode apply -f konnect/
kongctl apply -f konnect/ --auto-approve
```

See [kongctl and decK](/kongctl/kongctl-and-deck/).

{% endnavtab %}
{% endnavtabs %}

### Stage 5: Publish to your developer portal

<!-- Catalog APIs, Dev Portal, kongctl in CI/CD. -->

Choose one way to publish. kongctl keeps the publication in Git with the rest of your configuration. The {{site.konnect_short_name}} API suits teams that already script against it.

{% navtabs "stage-5" %}
{% navtab "kongctl" %}

Publish the API version to a {{site.dev_portal}}:

```yaml
apis:
  - ref: flights-api
    name: Flights API
    versions:
      - ref: flights-api-v1
        version: "1.0.0"
        spec: !file ./specs/flights.yaml
    publications:
      - ref: flights-api-publication
        portal_id: !ref developer-portal#id
        visibility: public
```

See [APIOps for {{site.konnect_short_name}} with kongctl and GitHub Actions](/kongctl/ci-cd/github-actions/).

{% endnavtab %}
{% navtab "Konnect API" %}

If you already script against the {{site.konnect_short_name}} API, create the API, upload the spec, and publish it with API calls. See [Automate your API catalog](/how-to/automate-api-catalog/).

{% endnavtab %}
{% endnavtabs %}

## Enforce governance

<!-- Lint rulesets, required plugins, OAS Validation, federated configuration. -->

### Inso CLI

Fail the pipeline when a spec breaks your API design rules:

```sh
inso lint spec ./specs/flights.yaml --ruleset governance/api-design.yaml --ci
```

### decK

Fail the pipeline when the generated configuration breaks platform rules, such as a missing authentication plugin:

```sh
deck file lint -s kong.yaml governance/gateway-rules.yaml
```

To validate requests against the spec at runtime, add the [OAS Validation](/plugins/oas-validation/) plugin with `deck file add-plugins`. See [Lint decK files](/deck/file/lint/).

### kongctl

Fail the pipeline when {{site.konnect_short_name}} resources break platform rules, such as an API without a description:

```yaml
rules:
  api-description-defined:
    description: "APIs must have a description"
    given: $.apis[*]
    severity: error
    then:
      field: description
      function: truthy
```

```sh
kongctl lint -f konnect/ -R -r governance/konnect-rules.yaml
```

## Roll out across teams

<!-- Pilot with one API, templates, shared CI actions, migrating existing manually managed config. -->

Start from the configuration you already have instead of rewriting it:

### decK

Export the current {{site.base_gateway}} configuration as a starting state file:

```sh
deck gateway dump -o kong.yaml
```

### kongctl

Bring existing {{site.konnect_short_name}} resources under declarative management and save them as YAML:

```sh
kongctl adopt api flights-api --namespace team-flights
kongctl dump declarative --resources apis,portals --include-child-resources
```

See [Adopt existing resources](/kongctl/declarative/adoption/).

## Common pitfalls

<!-- Config drift from manual edits, secrets in state files, select_tags collisions, skipping diff. -->

Detect drift from manual edits by running a scheduled diff that compares live state with Git:

### decK

```sh
deck gateway diff kong.yaml --non-zero-exit-code
```

The command returns exit code `2` when it finds a difference, which fails the job.

### kongctl

```sh
kongctl diff --mode sync -f konnect/
```

`kongctl diff` doesn't set an exit code when it finds changes, so review its output or publish it to your CI summary.

## Examples
