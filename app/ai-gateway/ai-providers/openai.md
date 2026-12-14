---
title: "OpenAI provider"
layout: reference
content_type: reference
description: Reference for supported capabilities for OpenAI provider
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/ai-providers/

permalink: /ai-gateway/ai-providers/openai/

tools:
  - konnect-api
  - kongctl

works_on:
 - on-prem
 - konnect

products:
  - ai-gateway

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
  - text: Model list
    url: /ai-gateway/model-list/

---

{% include md/ai-gateway/v2/providers.md providers=site.data.ai-gateway.v2.providers provider_name="OpenAI" %}


## Configure {{ provider.name }}

To use {{ provider.name }} with {{site.ai_gateway}}, configure a new [AI Model Provider](/ai-gateway/entities/ai-model-provider/). You can then access supported [AI Models](/ai-gateway/entities/ai-model/) from  {{ provider.name }}.

Here's a minimal configuration for chat completions:

{% entity_example %}
type: model-provider
data:
  display_name: OpenAI Production
  name: my-openai-account
  type: openai
  config:
    auth:
      type: basic
      headers:
        - name: Authorization
          value: ${key}
variables:
  key:
    value: $OPENAI_API_KEY
    secret: true
    description: "The API key used to connect to OpenAI. Include the `Bearer` prefix, for example `Bearer <your-api-key>`."
{% endentity_example %}

## Configure an OpenAI Decisions model

The `decisions` capability proxies OpenAI's [Decisions API](https://developers.openai.com/api/reference/resources/decisions/methods/create) (`POST /v1/decisions`).
The API returns typed answers to each question you send: a probability for a `predicate`, a selection from a fixed set for a `choice`, or a number on a rubric for a `score`.

### When to use Decisions

If your application classifies, routes, or scores content, a typed answer is easier to act on than parsing generated text.
Use Decisions when the result drives a branch in your code, such as flagging a support ticket as urgent, picking a queue for a message, or rating a response against a rubric.
Use chat completions or Responses when you need free-form text or multi-step agent behavior.

Because {{site.ai_gateway}} proxies Decisions as its own capability, you get token accounting and cost tracking for these calls.
A raw passthrough route doesn't provide either.

Create an [AI Model](/ai-gateway/entities/ai-model/) that exposes the `decisions` capability and targets `gpt-6-luna` on your OpenAI provider:

{% entity_example %}
type: model
data:
  display_name: OpenAI Decisions
  name: openai-decisions
  type: model
  capabilities:
    - decisions
  formats:
    - type: openai
  config:
    route:
      paths:
        - /decisions
  targets:
    - name: gpt-6-luna
      provider: my-openai-account
      config:
        type: openai
{% endentity_example %}

With this configuration, the AI Model serves requests at `{route path}/v1/decisions`.
For this example, the path is `/decisions/v1/decisions`.

### Request and response shape

Clients send the AI Model's `name` or alias as the `model` value, not the upstream model ID.
{{site.ai_gateway}} replaces it with the target's `name`, so the example AI Model sends `gpt-6-luna` to OpenAI.
The target's `name` can be any Decisions model ID, including `gpt-6-luna` and later models.
{{site.ai_gateway}} forwards the rest of the request body to OpenAI unchanged.
See the [OpenAI Decisions guide](https://developers.openai.com/api/docs/guides/decisions) for the full schema.

Note the following about requests:

* A request can contain 1 to 400 questions.
* The `input` field accepts a text string or a message array. Messages can include text, images (as a data URL or HTTPS URL), `input_json`, and function or custom tool calls and outputs.
* {{site.ai_gateway}} forwards `prompt_cache_key`, `prompt_cache_breakpoint`, and `prompt_cache_options` as-is.

If the model declines to answer a question, {{site.ai_gateway}} returns the `refusal` answer to the client unchanged.

For a worked example, see [Route support tickets with OpenAI Decisions](/ai-gateway/route-support-tickets-with-openai-decisions/).

### Token usage and cost

{{site.ai_gateway}} reads `usage.input_tokens` from the response, including `cached_tokens` and `cache_write_tokens`.
{{site.ai_gateway}} calculates cost from input tokens only, because OpenAI doesn't charge for output tokens on this API.

### Use a custom endpoint

To send Decisions requests to a Private Link or regional endpoint, set `upstream_url` in the target's `config`.

### Decisions limitations

* The `decisions` capability doesn't support streaming.
  {{site.ai_gateway}} ignores `stream: true` and returns a regular response.
