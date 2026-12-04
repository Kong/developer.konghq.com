---
title: "Azure OpenAI provider"
layout: reference
content_type: reference
description: Reference for supported capabilities for Azure OpenAI provider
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

## Configure {{ provider.name }}

Microsoft offers Azure OpenAI models as part of Microsoft Foundry (formerly Azure AI Foundry), where you deploy and manage them. For the models available, see [Foundry Models sold by Azure](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/models-sold-directly-by-azure) in the Microsoft documentation.

To use {{ provider.name }} with {{site.ai_gateway}}, configure a new [AI Model Provider](/ai-gateway/entities/ai-model-provider/). You can then access supported [AI Models](/ai-gateway/entities/ai-model/) from  {{ provider.name }}.

Here's a minimal configuration for chat completions:

{:.info}
> Replace `kong-az-east` with your Azure OpenAI resource instance name (the subdomain in your resource's endpoint, for example the `kong-az-east` in `https://kong-az-east.openai.azure.com`).

{% entity_example %}
type: model-provider
data:
  display_name: Azure Production
  name: my-azure-account
  type: azure
  config:
    auth:
      type: basic
      headers:
        - name: Authorization
          value: ${key}
    instance: kong-az-east
variables:
  key:
    value: $AZURE_OPENAI_API_KEY
    secret: true
    description: "The API key used to connect to Azure OpenAI. Include the `Bearer` prefix, for example `Bearer <your-api-key>`."
{% endentity_example %}

## Authentication with Azure IAM

You can also use {{ provider.name }} with Azure credentials by setting `auth` to `azure` and specifying:

* **`use_managed_identity`**: Set to `true` to use Azure Managed Identity (recommended for deployments in Azure). When true, the system uses the identity of the current Azure resource (VM, container, function app, etc.).
* **`client_id`** (optional): Entra ID (formerly AAD) application client ID. Required if using a user-assigned managed identity or service principal instead of system-assigned managed identity.
* **`client_secret`** (optional): Client secret for the Entra ID application. Required if `client_id` is set.
* **`tenant_id`** (optional): Azure tenant ID (directory ID). Required if using service principal credentials.

Regardless of the `auth` type you use, `config.instance` is always required and must be set to your Azure OpenAI resource instance name.
