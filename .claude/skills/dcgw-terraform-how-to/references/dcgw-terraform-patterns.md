# DCGW Terraform how-to patterns

Reference for drafting Terraform-based Dedicated Cloud Gateways how-tos. Read this before drafting.

## Contents

1. [Frontmatter schema and template](#frontmatter-schema-and-template)
2. [Provider setup and prereqs](#provider-setup-and-prereqs)
3. [Cloud-gateway Terraform resource map](#cloud-gateway-terraform-resource-map)
4. [Transit gateway attachment kinds](#transit-gateway-attachment-kinds)
5. [The end-to-end Terraform workflow](#the-end-to-end-terraform-workflow)
6. [Liquid blocks](#liquid-blocks)
7. [Existing DCGW how-tos and shared includes](#existing-dcgw-how-tos-and-shared-includes)
8. [Style reminders](#style-reminders)

---

## Frontmatter schema and template

Frontmatter is validated against `app/_data/schemas/frontmatter/how_to.json` (which extends `base.json`). Schema-required fields for a how-to: `tldr` (with `q` and `a`), `content_type`, `title`, `products`, `permalink`,  `description` and, for DCGW Terraform how-tos, `works_on: [konnect]` and `tools: [terraform]`.

The goal of the `tldr` is that an experienced user can read it and know what they need to do without reading the rest of the how-to. It should be specific enough, like naming the Terraform resource like "Define a `konnect_cloud_gateway_transit_gateway` resource with an `azure-vnet-peering-attachment`" without being too verbose and repeating the content of the how-to body.

DCGW conventions:
- `permalink: /dedicated-cloud-gateways/<slug>/`
- `breadcrumbs: [/dedicated-cloud-gateways/]`
- `products` is `[gateway]` or `[konnect]` (existing DCGW how-tos use both; DCGW is a Gateway topology that only runs on Konnect, so `works_on: [konnect]` is always set)
- `tools: [terraform]` (valid enum value; this is what marks the guide as Terraform-driven)
- `automated_tests: false` (DCGW provisioning is slow and account-specific)

Recommended `tags` (all valid in `app/_data/schemas/frontmatter/tags.json`): `dedicated-cloud-gateways`, `terraform`, the provider (`aws`, `azure`, or `google-cloud`), and a feature tag like `network` or `networking`.

Canonical template (Azure VNet peering shown, adapt per provider/feature):

```yaml
---
title: Configure an Azure Dedicated Cloud Gateway with VNET peering using Terraform
description: 'Use Terraform to configure an Azure Dedicated Cloud Gateway with VNET peering.'
content_type: how_to
permalink: /dedicated-cloud-gateways/azure-vnet-peering-terraform/
breadcrumbs:
  - /dedicated-cloud-gateways/
products:
  - konnect
works_on:
  - konnect
tools:
  - terraform
tags:
  - dedicated-cloud-gateways
  - terraform
  - azure
  - network
automated_tests: false
tldr:
  q: How do I configure an Azure Dedicated Cloud Gateway with VNET peering using Terraform?
  a: |
    Define a `konnect_cloud_gateway_transit_gateway` resource with an `azure-vnet-peering-attachment`,
    apply it with Terraform, then create the peering role and assign it to the Kong service principal in Azure.
related_resources:
  - text: Dedicated Cloud Gateways
    url: /dedicated-cloud-gateways/
  - text: Configure an Azure Dedicated Cloud Gateway with VNET peering
    url: /dedicated-cloud-gateways/azure-peering/
prereqs:
  show_works_on: false
  inline:
    - title: Terraform and the Konnect provider
      include_content: prereqs/products/konnect-terraform
      icon_url: /assets/icons/terraform.svg
    - title: Microsoft Azure CLI
      include_content: prereqs/azure-cli
      icon_url: /assets/icons/azure.svg
next_steps:
  - text: Dedicated Cloud Gateways production readiness checklist
    url: /dedicated-cloud-gateways/production-readiness/
---
```

Add `faqs:` only when there's a real, recurring error to document (the API-based Azure VNet guide includes one for the duplicate-role error via `{% include faqs/azure-vnet-same-tenant-multi-subscription.md %}`).

---

## Provider setup and prereqs

The provider block comes from `app/_includes/prereqs/products/konnect-terraform.md`. It sets up both providers, declares the region variable, and reads `KONNECT_TOKEN`:

```hcl
echo '
terraform {
  required_providers {
    konnect = {
      source  = "kong/konnect"
    }
    konnect-beta = {
      source  = "kong/konnect-beta"
    }
  }
}

variable "region" {
  type    = string
  default = "us"
}

provider "konnect" {
  server_url = "https://${var.region}.api.konghq.com"
}

provider "konnect-beta" {
  server_url            = "https://${var.region}.api.konghq.com"
}
' > auth.tf
```

The provider automatically uses the `KONNECT_TOKEN` env var. `server_url` changes by region, and the include exports `KONNECT_REGION` plus `TF_VAR_region` so the reader sets both once.

The `variable "region"` block must live in `auth.tf`, not in a separate `variables.tf` created later in the how-to. Every page that includes `prereqs/products/konnect-terraform` gets the provider block, so a `var.region` reference without a declaration in the same include fails with `Reference to undeclared input variable` on any page that doesn't declare it. Keep the `default = "us"` so pages that never set `TF_VAR_region` still work.

Relevant prereq includes:
- `prereqs/products/konnect-terraform` — Konnect PAT + provider block + `terraform init` (use this; don't re-explain provider auth inline)
- `prereqs/terraform` — minimal "install Terraform" line, when you only need the binary
- `prereqs/azure-cli`, `prereqs/entra-tenant` — Azure guides
- `prereqs/dedicated-cloud-gateways` — the standard DCGW prereq used by the API-based guides; useful when the reader needs an existing network
- `prereqs/dcgw-azure-network-cp` — full Terraform network + control plane setup for Azure (see "Network + control plane prereq" below). Each cloud provider should have its own equivalent include.
- `prereqs/dcgw-aws-managed-cache` — AWS network + control plane + managed cache add-on. Owns the `TF_VAR_aws_region` and `TF_VAR_availability_zones` exports.

**Where to put `TF_VAR_*` exports:** reader-supplied cloud resource values (subscription IDs, resource group names, VNet/VPC names, and similar) should be exported in the prereq item for that cloud resource, not scattered through the body. This keeps all "set up before you start" steps in one place and applies regardless of cloud provider.

---

## Cloud-gateway Terraform resource map

Verified resource and data source names in the `kong/konnect` provider (`registry.terraform.io/providers/Kong/konnect/latest/docs`). The OpenAPI spec at `api-specs/konnect/cloud-gateways/v2/openapi.yaml` is the source of truth for every argument and is the place to look when a field name is uncertain.

| Resource / data source | Purpose | OpenAPI operationId |
|---|---|---|
| `konnect_cloud_gateway_provider_account_list` (data) | Look up the provider account id | `list-provider-accounts` |
| `konnect_cloud_gateway_network` | Create a DCGW network | `create-network` |
| `konnect_cloud_gateway_transit_gateway` | Peering / transit attachment on a network | `create-transit-gateway` |
| `konnect_cloud_gateway_configuration` | Data-plane group configuration | `create-configuration` |
| `konnect_cloud_gateway_addon` | Add-ons such as managed cache | (add-ons) |
| `konnect_cloud_gateway_custom_domain` | Custom domain | `create-custom-domains` |
| `konnect_cloud_gateway_private_dns` | Private DNS | `create-private-dns` |
| `konnect_gateway_control_plane` (`cloud_gateway = true`) | Cloud-enabled control plane | — |

Verified canonical snippets already in the repo:

Network creation, from `app/dedicated-cloud-gateways/network-architecture.md`:

```hcl
data "konnect_cloud_gateway_provider_account_list" "my_cloudgatewayprovideraccountlist" {
}

resource "konnect_cloud_gateway_network" "my_cloudgatewaynetwork" {
  name   = "Terraform Network"
  region = "eu-west-1"
  availability_zones = [
    "euw1-az1",
    "euw1-az2",
    "euw1-az3"
  ]
  cidr_block      = "10.4.0.0/16"
  cloud_gateway_provider_account_id = data.konnect_cloud_gateway_provider_account_list.my_cloudgatewayprovideraccountlist.data[0].id
}
```

Managed cache add-on, from `app/_includes/prereqs/dcgw-aws-managed-cache.md`:

```hcl
resource "konnect_gateway_control_plane" "test_cp" {
  name         = "CGW Control Plane"
  cloud_gateway = true
}

resource "konnect_cloud_gateway_addon" "managed_cache" {
  name = "managed-cache"
  owner = {
    control_plane = {
      control_plane_id  = konnect_gateway_control_plane.test_cp.id
      control_plane_geo = var.region
    }
  }
  config = {
    managed_cache = {
      capacity_config = {
        tiered = {
          tier = "micro"
        }
      }
    }
  }
}
```

`control_plane_geo` takes a **Konnect geo**, not a cloud provider region. The valid values in `api-specs/konnect/cloud-gateways/v2/openapi.yaml` (`ControlPlaneGeo`) are `us`, `eu`, `au`, `me`, `in`, `sg`, `uk`. A value like `ap-northeast-1` or `us-east-2` is invalid there, even though the neighboring `dataplane_groups[].region` field takes exactly that kind of provider region. Reference `var.region` so the geo matches the provider `server_url`.

The spec lists `me` and `uk`, but the docs site does not use them. `app/_data/konnect_api_request.yml` offers only `au`, `eu`, `us`, `in`, `sg` in the on-page region picker, so a `{% konnect_api_request %}` snippet cannot render `me` or `uk`. In testing `uk.api.konghq.com` answered and `me.api.konghq.com` resolved in DNS but accepted no connection, so stay within the five picker values.

The `konnect_cloud_gateway_transit_gateway` resource has a top-level `network_id` plus **one per-provider attribute block** that wraps `name`, `transit_gateway_attachment_config`, and an optional `dns_config`. The block keys are: `azure_transit_gateway` (VNet peering), `azure_vhub_peering_gateway`, `aws_vpc_peering_gateway`, `aws_transit_gateway`, `aws_resource_endpoint_gateway`, `gcp_vpc_peering_transit_gateway`. Azure VNet peering looks like:

```hcl
resource "konnect_cloud_gateway_transit_gateway" "my_vnet_peering" {
  network_id = konnect_cloud_gateway_network.my_cloudgatewaynetwork.id

  azure_transit_gateway = {
    name = "azure vnet peering"

    transit_gateway_attachment_config = {
      kind                = "azure-vnet-peering-attachment"
      tenant_id           = var.tenant_id
      subscription_id     = var.subscription_id
      resource_group_name = var.resource_group_name
      vnet_name           = var.vnet_name
    }
  }
}
```

The Azure blocks take no `cidr_blocks` (the AWS VPC peering / transit gateway variants do). The resource exposes a top-level computed `id`, so validation can extract `.values.id` from state.

> **Important:** the OpenAPI spec (`api-specs/konnect/cloud-gateways/v2/openapi.yaml`) is authoritative for **field names and values**, but it models transit gateways as a flat `oneOf`. The Terraform provider does **not** match that shape, it nests each provider's config under its own attribute block (`azure_transit_gateway`, etc.). Always confirm the HCL **structure** against the provider docs (`github.com/Kong/terraform-provider-konnect/tree/main/docs/resources`), not the OpenAPI alone. The same applies to data sources: e.g. `konnect_cloud_gateway_provider_account_list` takes no arguments (no `page_number`/`page_size`), even though the API endpoint paginates.

### Network + control plane prereq

Each cloud provider should have its own prereq include that provisions a DCGW network and a cloud-enabled control plane for readers who don't already have them. The Azure one is `prereqs/dcgw-azure-network-cp` (`app/_includes/prereqs/dcgw-azure-network-cp.md`). Use the relevant provider's include in any DCGW Terraform guide for that provider.

The include does the full setup in sequence:

1. Calls the Konnect API (`GET /v2/cloud-gateways/provider-accounts?filter[provider][eq]=azure`) to retrieve the reader's provider account ID. The reader saves this ID to use in the HCL.
2. Shows a `curl` command against the availability endpoint so the reader can look up supported regions, availability zones, and CIDR blocks for their account:

   ```sh
   curl -s -H "Authorization: Bearer $KONNECT_TOKEN" \
     https://global.api.konghq.com/v2/cloud-gateways/availability.json | \
     jq '.providers[] | select(.provider == "azure") | .regions[] | {region, availability_zones, cidr_blocks}'
   ```

3. Provides the HCL (via `echo '...' >> main.tf`) using a **hardcoded provider account ID** that the reader substitutes from step 1 — not the `konnect_cloud_gateway_provider_account_list` data source. The region, availability zones, and CIDR block are also literal values the reader substitutes from step 2.

   ```hcl
   data "konnect_cloud_gateway_provider_account_list" "my_cloudgatewayprovideraccountlist" {
   }

   resource "konnect_cloud_gateway_network" "my_cloudgatewaynetwork" {
     name   = "Terraform Network"
     region = "eastus2"
     availability_zones = [
       "eastus2-az2",
       "eastus2-az3"
     ]
     cidr_block                        = "10.99.98.0/21"
     cloud_gateway_provider_account_id = "YOUR_PROVIDER_ACCOUNT_ID"
   }

   resource "konnect_gateway_control_plane" "my_cp" {
     name          = "Azure CGW Control Plane"
     cloud_gateway = true
   }
   ```

4. Runs `terraform apply -auto-approve` to create the network and control plane.
5. Warns that the network takes 30-40 minutes to reach `Ready` and that downstream resources can't be configured until it does.

Downstream resources in the same Terraform project reference the network by attribute (`konnect_cloud_gateway_network.my_cloudgatewaynetwork.id`), which creates an implicit dependency so the network provisions first.

Lists work as `TF_VAR_*` env vars too. Terraform parses the value as HCL for a collection type (`list`, `set`, `map`), so a JSON-style list is enough:

```sh
export TF_VAR_aws_region='eu-west-1'
export TF_VAR_availability_zones='["euw1-az1","euw1-az2","euw1-az3"]'
```

For a `string` variable Terraform uses the text verbatim, so extra quotes end up in the value. `prereqs/dcgw-aws-managed-cache` uses this pattern for `aws_region` (a `string`) and `availability_zones` (a `list(string)`). Older includes like `prereqs/dcgw-azure-network-cp` still hardcode region/AZs/CIDR as literals; prefer the variable pattern when you touch one.

---

## Transit gateway attachment kinds

The attachment `kind` and its fields are provider-specific. These are verified from `api-specs/konnect/cloud-gateways/v2/openapi.yaml`:

| Provider | `kind` | Fields |
|---|---|---|
| Azure VNet | `azure-vnet-peering-attachment` | `tenant_id`, `subscription_id`, `resource_group_name`, `vnet_name` |
| Azure Virtual WAN | `azure-vhub-peering-attachment` | `tenant_id`, `subscription_id`, `resource_group_name`, `vhub_name` |
| AWS VPC | `aws-vpc-peering-attachment` | peer account id, peer VPC id, peer VPC region (see spec) |
| GCP VPC | `gcp-vpc-peering-attachment` | `peer_project_id`, `peer_vpc_name` |

Private DNS / hosted zone attachment kinds also exist (`azure-private-hosted-zone-attachment`, `azure-outbound-resolver`, and AWS/GCP equivalents). Look them up in the spec when the guide covers DNS.

All four attachment fields for Azure VNet are required by the API. The values come from the reader's Azure environment, never guess them, have the reader export them as env vars (`AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, etc.).

---

## The end-to-end Terraform workflow

Mirror the structure of `app/_how-tos/gateway/terraform-gateway-authentication.md`. The repo convention is to build the config files with `echo` so each step is copy-pasteable:

1. **Configure the provider**: `echo '...' > auth.tf` (the provider block above), then `terraform init`.
2. **Define resources**: `echo '...' >> main.tf` for each resource, each in an ```hcl block. Reference upstream resources by attribute (for example `konnect_gateway_control_plane.test_cp.id`) rather than hardcoding IDs.
3. **Apply**: 

   ```bash
   terraform apply -auto-approve
   ```

   Show the expected output and mark it no-copy:

   ````
   ```text
   Apply complete! Resources: 2 added, 0 changed, 0 destroyed.
   ```
   {:.no-copy-code}
   ````
4. **Cloud provider side steps**: the part Terraform can't do (AWS accept peering + route table, GCP peering resource). Reuse a shared include if one exists, otherwise write exact CLI/UI steps. **Azure constraint:** for Azure VNet peering, VWAN, and similar Azure private networking features, the Entra admin consent step requires the Konnect UI (it generates an approval link the reader must open). These features cannot be fully Terraformed. Do not write a fully Terraform-driven how-to for them.
5. **Validate** (see below).

### Passing inputs

Don't interpolate shell env vars into the echoed HCL (`name = "'$FOO'"`), it's fragile and Terraform doesn't read shell vars anyway. Use the production-idiomatic approach:

- **External, reader-supplied values** (cloud account IDs, region, VNet/VPC names): `variable` blocks + `var.<name>`, supplied via `export TF_VAR_<name>=...`. Terraform reads `TF_VAR_*` automatically.

  ```hcl
  variable "tenant_id" {}
  variable "subscription_id" {}
  # ...
  azure_transit_gateway = {
    name = "azure vnet peering"
    transit_gateway_attachment_config = {
      kind            = "azure-vnet-peering-attachment"
      tenant_id       = var.tenant_id
      subscription_id = var.subscription_id
      # ...
    }
  }
  ```

  ```sh
  export TF_VAR_tenant_id='...'
  export TF_VAR_subscription_id='...'
  ```
- **Terraform-managed values**: reference the resource attribute (`network_id = konnect_cloud_gateway_network.my_cloudgatewaynetwork.id`), which also orders the apply correctly.
- Add a note for readers whose network was created outside the Terraform project: replace the resource reference with their own ID (or a variable).

### Validation

Default pattern: pull the resource id out of the Terraform state, then confirm via the Konnect API. Name the variable after the feature (for example `VNET_PEERING_ID`, `VPC_PEERING_ID`), not just `TRANSIT_GATEWAY_ID`.

```bash
VNET_PEERING_ID=$(terraform show -json | jq -r '.values.root_module.resources[] | select(.address == "konnect_cloud_gateway_transit_gateway.my_vnet_peering") | .values.id')
```

```
<!--vale off-->
{% konnect_api_request %}
url: /v2/cloud-gateways/networks/$KONNECT_NETWORK_ID/transit-gateways/$VNET_PEERING_ID
status_code: 200
method: GET
{% endkonnect_api_request %}
<!--vale on-->
```

When readiness is only visible in the UI (peering takes 30-40 minutes to reach `Ready`), use a UI check instead, like the existing guides:

```
1. In the {{site.konnect_short_name}} sidebar, click **API Gateway**.
1. Click your Azure Dedicated Cloud Gateway.
1. Click the **Networks** tab.
1. Scroll until you see `Ready` for VNET peering.
```

---

## Liquid blocks

- `{% konnect_api_request %}` — Konnect API calls. Keys: `url`, `method`, `status_code`, `region`, `headers` (Authorization is added automatically), `body`, `capture` (jq filters to save response values for later steps). Wrap in `<!--vale off-->` / `<!--vale on-->`.

  **`region` matters.** Omit it for geo-scoped endpoints (control planes, core entities, Gateway Services, Routes, Consumers): the snippet then follows the reader's region picker, exactly like the `{region}.api.konghq.com` host, and reaches the geo where the entity lives. Set `region: global` for the cloud-gateways endpoints (`provider-accounts`, `networks`, `configurations`, `add-ons`), which exist only under `https://global.api.konghq.com` and return `404` on a region host. Pinning `region: us` on a geo-scoped endpoint breaks readers outside the US: the request goes to the US API, and their control plane and its entities are in a different geo.
- `{% navtabs "name" %}` / `{% navtab "Terraform" %}` ... `{% endnavtab %}` / `{% endnavtabs %}` — offer Terraform alongside an API or UI path. `app/dedicated-cloud-gateways/network-architecture.md` and `managed-cache.md` already use a "Terraform" navtab; match that style if the guide should show more than one method.
- `{% include_cached /sections/<file>.md %}` and `{% include /... %}` — pull in shared DCGW sections (see below).

---

## Existing DCGW how-tos and shared includes

All under `app/_how-tos/dedicated-cloud-gateways/`. Most are API-driven, so use them for **structure, prose, and validation style**. `flush-managed-cache.md` is the one Terraform how-to and the best model for the config method.

- `flush-managed-cache.md` — the Terraform model: `tools: [terraform]`, shared `prereqs/products/konnect-terraform`, `TF_VAR_*` variables in `variables.tf`, and a `konnect_gateway_custom_plugin_streaming` custom plugin. Read this first when writing a new Terraform DCGW how-to.
- `azure-vnet-peering.md` — closest structural model for an Azure guide. Uses `{% include_cached /sections/azure-peering.md %}` (diagram), `/sections/azure-dcgw-network-setup.md`, `/sections/azure-dcgw-vnet-peering-setup.md`, and a UI `Ready` validation. A Terraform variant was explored but not published because the Entra consent step requires the Konnect UI. The guide includes a FAQ ("How do I manage my Azure VNet peering with Terraform?") showing the resource block for readers who want the Terraform reference.
- `azure-virtual-wan.md` (+ `-with-private-dns`, `-with-outbound-dns-resolver`) — vHub variants.
- `aws-vpc-peering.md` — API-driven AWS peering, shows the `konnect_api_request` POST body and AWS-side accept + route table steps.
- `gcp-vpc-peering.md` — uses `{% navtabs %}` to show API vs UI; good model for adding a Terraform tab.
- `aws-managed-cache-control-plane.md` / `-group.md`, `azure-managed-cache-*` — managed cache, built almost entirely from `/sections/managed-cache-*.md` includes.

Useful shared includes:
- `app/_includes/sections/azure-peering.md` — architecture diagram (mermaid)
- `app/_includes/sections/azure-dcgw-network-setup.md`, `azure-dcgw-vnet-peering-setup.md` — Azure UI setup steps (UI, not Terraform; reuse only the cloud-provider-side parts)
- `app/_includes/faqs/azure-vnet-same-tenant-multi-subscription.md` — the duplicate-role FAQ
- `app/_includes/prereqs/dcgw-azure-vnet.md`, `dcgw-azure-vwan.md` — Azure DCGW prereqs (UI-based)
- `app/_includes/prereqs/dcgw-azure-network-cp.md` — Terraform prereq that provisions the Azure network + cloud-enabled control plane (use this in Azure Terraform guides)

Before writing any Azure role-assignment or AWS accept-peering steps inline, check whether one of these includes already covers it.

---

## Style reminders

- Sentence case headings, capitalize only the first word and proper nouns. ("Configure the provider", not "Configure The Provider".)
- No em dashes. Use a comma, parentheses, or a period.
- Export every value that a later step reads, as an env var.
- `{:.no-copy-code}` under expected-output blocks (`terraform apply` output, API responses).
- No screenshots of Azure, AWS, or GCP UIs. Describe the steps with exact UI labels per `docs/ui-steps-standards.md` (one action per step, state location before action).
- Wrap HCL and API blocks that contain resource field names or values in `<!--vale off-->` / `<!--vale on-->`.
- Every how-to ends with a validation step, that's a hard repo convention.
- Reference Terraform resources by attribute (`<resource>.<name>.id`), don't hardcode IDs that Terraform creates.
