---
title: "Azure provider"
layout: reference
content_type: reference
description: Reference for supported capabilities and configuration of the Azure provider for Azure OpenAI and Microsoft Foundry
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/ai-providers/

permalink: /ai-gateway/ai-providers/azure/

works_on:
 - on-prem
 - konnect

products:
  - ai-gateway

tools:
  - konnect-api
  - kongctl

tags:
  - ai

min_version:
  ai-gateway: '2.0'

related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: "{{site.ai_gateway}} Policies"
    url: /ai-gateway/policies/
  - text: AI Providers
    url: /ai-gateway/ai-providers/
  - text: AI Model Provider entity
    url: /ai-gateway/entities/ai-model-provider/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/

faqs:
  - q: Can I authenticate to Azure AI with Azure Identity?
    a: |
      {% include md/ai-gateway/v2/faqs/azure-identity.md %}

---

{% include md/ai-gateway/v2/providers.md providers=site.data.ai-gateway.v2.providers provider_name="Azure OpenAI" %}

## Configure the Azure provider

To use Azure with {{site.ai_gateway}}, configure a new [AI Model Provider](/ai-gateway/entities/ai-model-provider/) with `type: azure`. You can then access supported [AI Models](/ai-gateway/entities/ai-model/) through it.

The Azure provider supports two Azure services. Set `config.service` on the AI Model Provider to choose one:

* `azure-foundry`: [Microsoft Foundry](https://learn.microsoft.com/azure/ai-foundry/) hosted models, including OpenAI-compatible and Anthropic models.
* `azure-openai`: Azure OpenAI deployments. This is the default when `config.service` isn't set.

The service you choose changes which fields are required on the AI Model Provider and on the `azure` target `config` of each AI Model.

{% navtabs "azure-service" %}
{% navtab "Microsoft Foundry" %}

### AI Model Provider fields

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Default
    key: default
  - title: Description
    key: description
rows:
  - field: "`config.auth`"
    required: "Yes"
    default: "None"
    description: "How {{site.ai_gateway}} authenticates to Azure. Use `basic` for an API key or `azure` for Azure IAM. See [Authentication with Azure IAM](#authentication-with-azure-iam)."
  - field: "`config.service`"
    required: "Yes"
    default: "`azure-openai`"
    description: "Set to `azure-foundry`."
  - field: "`config.foundry.resource`"
    required: "Yes"
    default: "None"
    description: "Your Microsoft Foundry resource name: the subdomain in your resource's endpoint, for example `kong-foundry-east` in `https://kong-foundry-east.services.ai.azure.com`. Must be a valid DNS label."
  - field: "`config.foundry.domain`"
    required: "No"
    default: "`services.ai.azure.com`"
    description: "The domain of your Microsoft Foundry endpoint. Change it only if your resource uses a different domain."
{% endtable %}

Don't set `config.instance` when `config.service` is `azure-foundry`.

The following AI Model Provider connects to a Microsoft Foundry resource with an API key:

{% entity_example %}
type: model-provider
data:
  display_name: Microsoft Foundry Production
  name: my-foundry-account
  type: azure
  config:
    service: azure-foundry
    foundry:
      resource: kong-foundry-east
    auth:
      type: basic
      headers:
        - name: Authorization
          value: ${key}
variables:
  key:
    value: $AZURE_FOUNDRY_API_KEY
    secret: true
    description: "The API key used to connect to Microsoft Foundry. Include the `Bearer` prefix, for example `Bearer <your-api-key>`."
{% endentity_example %}

### AI Model target fields

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Default
    key: default
  - title: Description
    key: description
rows:
  - field: "`targets[].name`"
    required: "Yes"
    default: "None"
    description: "The name of the model deployment in your Microsoft Foundry resource, for example `gpt-4o` or `claude-sonnet-4-5`."
  - field: "`targets[].config.type`"
    required: "Yes"
    default: "None"
    description: "Set to `azure`."
  - field: "`targets[].config.foundry_path_prefix`"
    required: "No"
    default: "`/openai/v1`"
    description: |
      The Microsoft Foundry API surface to send requests to:
      * `/openai/v1`: The OpenAI-compatible API, for OpenAI models and other models that Foundry serves through it.
      * `/anthropic/v1`: The Anthropic API, for Claude models. {{site.ai_gateway}} sends the `anthropic-version` header, `2023-06-01` by default.
{% endtable %}

Microsoft Foundry doesn't use a deployment ID or a dated API version, so don't set `deployment_id` on a Foundry target. {{site.ai_gateway}} builds the upstream URL from the resource, domain, and path prefix, so you also can't set `upstream_url` on a Foundry target.

{:.warning}
> Microsoft Foundry doesn't support embeddings through {{site.ai_gateway}}. To use Azure embeddings models, use Azure OpenAI.

The following AI Model sends OpenAI Chat Completions requests to a model deployment in Microsoft Foundry:

{% entity_example %}
type: model
data:
  name: my-foundry-model
  display_name: My Microsoft Foundry model
  type: model
  formats:
    - type: openai
  capabilities:
    - generate
  config:
    route:
      paths:
        - /foundry
  targets:
    - name: ${deployment_name}
      provider: my-foundry-account
      config:
        type: azure
        foundry_path_prefix: /openai/v1
variables:
  deployment_name:
    value: $FOUNDRY_DEPLOYMENT_NAME
    description: The name of a model deployment in your Microsoft Foundry resource, for example `gpt-4o`.
{% endentity_example %}

To send Anthropic requests to a Claude model in Microsoft Foundry, set `formats` to `anthropic` and `foundry_path_prefix` to `/anthropic/v1`.

{% endnavtab %}
{% navtab "Azure OpenAI" %}

### AI Model Provider fields

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Default
    key: default
  - title: Description
    key: description
rows:
  - field: "`config.auth`"
    required: "Yes"
    default: "None"
    description: "How {{site.ai_gateway}} authenticates to Azure. Use `basic` for an API key or `azure` for Azure IAM. See [Authentication with Azure IAM](#authentication-with-azure-iam)."
  - field: "`config.service`"
    required: "No"
    default: "`azure-openai`"
    description: "Set to `azure-openai`, or leave unset."
  - field: "`config.instance`"
    required: "Yes"
    default: "None"
    description: "Your Azure OpenAI resource instance name: the subdomain in your resource's endpoint, for example `kong-az-east` in `https://kong-az-east.openai.azure.com`."
{% endtable %}

Don't set `config.foundry` when `config.service` is `azure-openai`.

The following AI Model Provider connects to an Azure OpenAI resource with an API key:

{% entity_example %}
type: model-provider
data:
  display_name: Azure Production
  name: my-azure-account
  type: azure
  config:
    service: azure-openai
    instance: kong-az-east
    auth:
      type: basic
      headers:
        - name: Authorization
          value: ${key}
variables:
  key:
    value: $AZURE_OPENAI_API_KEY
    secret: true
    description: "The API key used to connect to Azure OpenAI. Include the `Bearer` prefix, for example `Bearer <your-api-key>`."
{% endentity_example %}

### AI Model target fields

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Default
    key: default
  - title: Description
    key: description
rows:
  - field: "`targets[].config.type`"
    required: "Yes"
    default: "None"
    description: "Set to `azure`."
  - field: "`targets[].config.deployment_id`"
    required: "Yes, unless `upstream_url` is set"
    default: "None"
    description: "The name of the model deployment in your Azure OpenAI resource."
  - field: "`targets[].config.api_version`"
    required: "No"
    default: "`2023-05-15`"
    description: "The Azure OpenAI `api-version` to send. {{site.ai_gateway}} doesn't send it for the Responses API or the generally available Realtime API, which don't accept dated versions."
{% endtable %}

The following AI Model sends OpenAI Chat Completions requests to an Azure OpenAI deployment:

{% entity_example %}
type: model
data:
  name: my-azure-model
  display_name: My Azure OpenAI model
  type: model
  formats:
    - type: openai
  capabilities:
    - generate
  config:
    route:
      paths:
        - /azure
  targets:
    - name: gpt-4o
      provider: my-azure-account
      config:
        type: azure
        deployment_id: ${deployment_id}
        api_version: '2024-10-21'
variables:
  deployment_id:
    value: $AZURE_OPENAI_DEPLOYMENT_ID
    description: The name of a model deployment in your Azure OpenAI resource.
{% endentity_example %}

{% endnavtab %}
{% endnavtabs %}

## Authentication with Azure IAM

You can also use Azure OpenAI or Microsoft Foundry with Azure credentials by setting `auth` to `azure` and specifying:

* **`use_managed_identity`**: Set to `true` to use Azure Managed Identity (recommended for deployments in Azure). When true, the system uses the identity of the current Azure resource (VM, container, function app, etc.).
* **`client_id`** (optional): Entra ID (formerly AAD) application client ID. Required if using a user-assigned managed identity or service principal instead of system-assigned managed identity.
* **`client_secret`** (optional): Client secret for the Entra ID application. Required if `client_id` is set.
* **`tenant_id`** (optional): Azure tenant ID (directory ID). Required if using service principal credentials.

Azure IAM authentication works with both services. For Microsoft Foundry, {{site.ai_gateway}} requests tokens for the `https://ai.azure.com/.default` scope automatically.

Regardless of the `auth` type you use, `config.instance` is required for Azure OpenAI and `config.foundry.resource` is required for Microsoft Foundry.
