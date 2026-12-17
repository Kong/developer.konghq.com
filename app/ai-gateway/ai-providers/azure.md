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

## Overview

You can proxy requests to AI models hosted on Azure through {{site.ai_gateway}} by creating [AI Model Provider](/ai-gateway/entities/ai-model-provider/) and [AI Model](/ai-gateway/entities/ai-model/) entities. An AI Model Provider with `type: azure` supports two Azure services. Set `config.service` on the AI Model Provider to choose one:

* `azure-foundry`: [Microsoft Foundry](https://learn.microsoft.com/azure/ai-foundry/) hosted models, including OpenAI models and Anthropic Claude models. See [Microsoft Foundry](#microsoft-foundry).
* `azure-openai`: Azure OpenAI deployments. This is the default when `config.service` isn't set. See [Azure OpenAI](#azure-openai).

The service you choose determines the base URL, the supported capabilities, and which fields are required on the AI Model Provider and on the `azure` target `config` of each AI Model.

{:.info}
> By default, {{site.ai_gateway}} uses the path templates shown in the capability tables, such as `/chat/completions`. To customize these paths, configure the `config.paths` field in your [AI Model](/ai-gateway/entities/ai-model/). Custom paths take the form `{configured_path}/{template_path}`. For example, with a custom path of `/v2`, requests to `/images/generations` are routed to `/v2/images/generations`.

## Microsoft Foundry

### Microsoft Foundry base URL

{{site.ai_gateway}} sends Microsoft Foundry requests to `https://{foundry_resource}.{foundry_domain}{foundry_path_prefix}/{capability_path}`, where:

* `{foundry_resource}` is `config.foundry.resource` on the AI Model Provider.
* `{foundry_domain}` is `config.foundry.domain` on the AI Model Provider, `services.ai.azure.com` by default.
* `{foundry_path_prefix}` is `foundry_path_prefix` on the AI Model target: `/openai/v1` (the default) for the OpenAI-compatible API, or `/anthropic/v1` for the Anthropic API.
* `{capability_path}` is determined by the AI capability.

### Microsoft Foundry upstream paths and supported capabilities

The following table shows the capabilities that Microsoft Foundry supports and the upstream path {{site.ai_gateway}} uses for each.

{% include md/ai-gateway/v2/provider-capabilities-table.md providers=site.data.ai-gateway.v2.providers provider_name="Microsoft Foundry" %}

{:.warning}
> Microsoft Foundry doesn't support embeddings through {{site.ai_gateway}}. To use Azure embeddings models, use Azure OpenAI.

### Microsoft Foundry configuration example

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
      resource: ${resource}
    auth:
      type: basic
      headers:
        - name: Authorization
          value: ${key}
variables:
  resource:
    value: $FOUNDRY_RESOURCE_NAME
    description: "Your Microsoft Foundry resource name: the subdomain in your resource's endpoint, for example `kong-foundry-east` in `https://kong-foundry-east.services.ai.azure.com`. Must be a valid DNS label."
  key:
    value: $AZURE_FOUNDRY_API_KEY
    secret: true
    description: "The API key used to connect to Microsoft Foundry. Include the `Bearer` prefix, for example `Bearer <your-api-key>`."
{% endentity_example %}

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

The `foundry_path_prefix` field selects the Microsoft Foundry API surface. Use `/openai/v1` (the default) for OpenAI models, or `/anthropic/v1` for Claude models.
To send Anthropic requests to a Claude model in Microsoft Foundry, set `formats` to `anthropic` and `foundry_path_prefix` to `/anthropic/v1`.
{{site.ai_gateway}} then sends the `anthropic-version` header.

## Azure OpenAI

### Azure OpenAI base URL

{{site.ai_gateway}} sends Azure OpenAI requests to `https://{azure_instance}.openai.azure.com/openai/deployments/{deployment_id}/{capability_path}`, where:

* `{azure_instance}` is `config.instance` on the AI Model Provider.
* `{deployment_id}` is `deployment_id` on the AI Model target.
* `{capability_path}` is determined by the AI capability.

The Responses, Files, Batches, Assistants, and video APIs don't use a deployment path. The following table lists their upstream paths.

### Azure OpenAI upstream paths and supported capabilities

The following table shows the capabilities that Azure OpenAI supports and the upstream path {{site.ai_gateway}} uses for each.

{% include md/ai-gateway/v2/provider-capabilities-table.md providers=site.data.ai-gateway.v2.providers provider_name="Azure OpenAI" %}

### Azure OpenAI configuration example

The following AI Model Provider connects to an Azure OpenAI resource with an API key:

{% entity_example %}
type: model-provider
data:
  display_name: Azure Production
  name: my-azure-account
  type: azure
  config:
    service: azure-openai
    instance: ${instance}
    auth:
      type: basic
      headers:
        - name: Authorization
          value: ${key}
variables:
  instance:
    value: $AZURE_OPENAI_INSTANCE
    description: "Your Azure OpenAI resource instance name: the subdomain in your resource's endpoint, for example `kong-az-east` in `https://kong-az-east.openai.azure.com`."
  key:
    value: $AZURE_OPENAI_API_KEY
    secret: true
    description: "The API key used to connect to Azure OpenAI. Include the `Bearer` prefix, for example `Bearer <your-api-key>`."
{% endentity_example %}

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

Azure OpenAI targets send the `api_version` you set.
The Responses API doesn't accept the target's dated `api_version`, so {{site.ai_gateway}} doesn't send it for those requests.

## Authentication with Azure IAM

You can also use Azure OpenAI or Microsoft Foundry with Azure credentials by setting `auth` to `azure` and specifying:

* **`use_managed_identity`**: Set to `true` to use Azure Managed Identity (recommended for deployments in Azure). When true, the system uses the identity of the current Azure resource (VM, container, function app, etc.).
* **`client_id`** (optional): Entra ID (formerly AAD) application client ID. Required if using a user-assigned managed identity or service principal instead of system-assigned managed identity.
* **`client_secret`** (optional): Client secret for the Entra ID application. Required if `client_id` is set.
* **`tenant_id`** (optional): Azure tenant ID (directory ID). Required if using service principal credentials.

Azure IAM authentication works with both services. For Microsoft Foundry, {{site.ai_gateway}} requests tokens for the `https://ai.azure.com/.default` scope automatically.

Regardless of the `auth` type you use, `config.instance` is required for Azure OpenAI and `config.foundry.resource` is required for Microsoft Foundry.

