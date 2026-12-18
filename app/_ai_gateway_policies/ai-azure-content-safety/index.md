---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
description: 'Use Azure AI Content Safety to check and audit messages before proxying them to an upstream LLM'
categories:
  - ai
tags:
  - ai
  - safety
---

The AI Azure Content Safety Policy allows administrators to enforce 
introspection with the [Azure AI Content Safety](https://azure.microsoft.com/en-us/products/ai-services/ai-content-safety) service 
for requests and responses handled by an [AI Model](/ai-gateway/entities/ai-model/). The Policy can be attached to an AI Model, [AI Consumer](/ai-gateway/entities/ai-consumer/), [AI Consumer Group](/ai-gateway/entities/ai-consumer-group/), or applied globally (see [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes)).
This Policy enables configurable thresholds for the different moderation categories 
and you can specify an array set of pre-configured blocklist IDs from your Azure Content Safety instance.

You can observe and report on audit failures using the [AI logging Policies](/ai-gateway/policies/?category=logging).

## How it works

The AI Azure Content Safety Policy can be applied to:
* Input data (requests)
* Output data (responses)
* Both input and output data

Here's how it works if you apply it to both requests and responses:

1. The AI Azure Content Safety Policy intercepts the request and sends the request body to the Azure AI Content Safety service.
   - The Azure AI Content Safety service analyzes the request against configured moderation categories and allows or blocks the request.
1. If allowed, the request is forwarded upstream by the AI Model.
1. On the way back, the Policy intercepts the response and sends the response body to the Azure AI Content Safety service.
   - The Azure AI Content Safety service analyzes the response against configured moderation categories and allows or blocks the response.
1. If allowed, the response is forwarded to the client.

{% include_cached md/ai-gateway/v2/guardrail-flow-diagram.md name=page.name service="Azure AI Content Safety service" %}

## Message selection

{% include_cached md/ai-gateway/v2/guardrail-message-selection.md policy="ai-azure-content-safety" %}

This Policy skips a blank prompt in every configuration, whether or not you set `message_selection`. It also skips the check, instead of failing the request, when {{site.ai_gateway}} can't read the request body.


## Text chunking

{% include_cached md/ai-gateway/v2/guardrail-chunking.md service="Azure AI Content Safety service" window=10000 audit=true streaming=true %}

The default matches the 10,000-character limit of Azure AI Content Safety, so you usually don't need to change it.

## Rejection modes

The {{page.name}} Policy responds to a blocked request or response according to its rejection mode.

{% include_cached md/ai-gateway/v2/guardrail-rejection-modes.md name=page.name %}

For example, a request that breaches a category threshold returns the following response in `verbose` mode.
The `detail.categories` field lists each breached category with its detected `severity` and the configured `threshold`:

```json
{
  "error": {
    "type": "guardrail_rejected",
    "plugin": "ai-azure-content-safety",
    "reason": "breached category [Violence] at level 2",
    "code": "GUARDRAIL_BLOCKED",
    "detail": {
      "categories": [
        {
          "category": "Violence",
          "severity": 4,
          "threshold": 2
        }
      ],
      "blocklists": {}
    }
  }
}
```

To return this response, set [`config.rejection_mode`](/ai-gateway/policies/ai-azure-content-safety/reference/#schema--config-rejection-mode) to `verbose`:

{% entity_example %}
type: policy
data:
  display_name: AI Azure Content Safety - Verbose Rejection
  name: ai-azure-content-safety
  type: ai-azure-content-safety
  config:
    content_safety_url: https://my-acs-instance.cognitiveservices.azure.com/contentsafety/text:analyze
    content_safety_key: ${azure_content_safety_key}
    categories:
    - name: Violence
      rejection_level: 2
    rejection_mode: verbose
variables:
  azure_content_safety_key:
    value: $AZURE_CONTENT_SAFETY_KEY
    description: Your Azure Content Safety key.
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

## Detect without blocking

{% include_cached md/ai-gateway/v2/guardrail-continue-on-detection.md name=page.name logs_detection=true %}

## Batch files and batch jobs

{% include_cached md/ai-gateway/v2/guardrail-batch-files.md name=page.name guarding_mode=true external=true %}

## TLS verification

[`config.ssl_verify`](/ai-gateway/policies/ai-azure-content-safety/reference/#schema--config-ssl-verify) is enabled by default. The AI Azure Content Safety Policy verifies the TLS certificate when connecting to the Azure Content Safety service. To disable this, set `ssl_verify: false`.

## Logging

The AI Azure Content Safety Policy emits structured log data for every inspected request and response. For the full list of log fields, see the [{{site.ai_gateway}} audit log reference](/ai-gateway/ai-audit-log-reference/#ai-azure-content-safety-logs).

To log the raw content of blocked requests and responses, enable [`config.log_blocked_content`](/ai-gateway/policies/ai-azure-content-safety/reference/#schema--config-log-blocked-content). When enabled, the blocked prompt or response body appears under `ai.proxy.azure-content-safety.input_faulty_prompt` and `ai.proxy.azure-content-safety.output_faulty_response` in the log entry.

## Format

This Policy works with all of the AI Model entity's [`model.capabilities` settings](/ai-gateway/entities/ai-model/#capabilities), and is able to
compose an Azure Content Safety text check by compiling all chat history, or just the `'user'` content.

## Forward proxy support

{% include md/ai-gateway/v2/forward-proxy.md %}
