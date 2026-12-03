---
title: Capture sessions (beta) for a consumer in {{site.ai_gateway}}
content_type: how_to
permalink: /ai-gateway/capture-conversations/
description: Turn on session capture and sample payloads for a single consumer, so you can read the prompts and responses behind a cost or behavior problem
automated_tests: false
products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kongctl
  - konnect-api

min_version:
  ai-gateway: '2.4'

entities:
  - ai-model-provider
  - ai-model
  - ai-auth-strategy
  - ai-consumer

tags:
  - ai
  - observability
  - logging
  - cost-management

tldr:
  q: How do I capture the prompts and responses for a specific consumer in {{site.ai_gateway}}?
  a: |
    Turn on payload logging on the [AI Model](/ai-gateway/entities/ai-model/), then enable access log export and payload capture in the {{site.ai_gateway}} settings.
    Add a sampling rule such as `consumer.username == "support-bot"` to capture sessions only for that consumer.

prereqs:
  inline:
    - title: Mistral
      content: |
        This tutorial uses Mistral AI:
        1. [Create a Mistral AI account](https://console.mistral.ai/).
        1. [Get an API key](https://console.mistral.ai/api-keys).
        1. Export the API key as a variable:

           ```sh
           export MISTRAL_API_KEY="<YOUR_MISTRAL_API_KEY>"
           export MISTRAL_AUTH_HEADER="Bearer $MISTRAL_API_KEY"
           ```
      icon_url: /assets/icons/mistral.svg
    - title: jq
      include_content: md/ai-gateway/v2/prereqs/jq
      icon_url: /assets/icons/code.svg

cleanup:
  inline:
    - title: Clean up {{site.ai_gateway}} resources
      include_content: cleanup/products/ai-gateway

related_resources:
  - text: Sessions
    url: /ai-management/conversation-capture/
  - text: AI Model entity reference
    url: /ai-gateway/entities/ai-model/
  - text: AI Auth Strategy entity reference
    url: /ai-gateway/entities/ai-auth-strategy/
  - text: Analytics and debugging in {{site.ai_cost_management}}
    url: /ai-cost-management/analytics-and-debugging/
  - text: "{{site.ai_gateway}} logs"
    url: /ai-gateway/ai-logs/
---

Session capture exports each request's access log from the data plane to {{site.konnect_short_name}}, and can include the prompt and response.
Capturing every session exports a lot of data, much of it sensitive.
A sampling rule limits payload capture to one consumer, so you can read the prompts behind that consumer's cost spike or failing tool calls without capturing everyone else's.
For background, see [Sessions](/ai-management/conversation-capture/).

{:.info}
> Sessions is a beta feature. The settings and API endpoints that this guide uses might change before general availability.

## Create an AI Auth Strategy, AI Model Provider, and AI Model

Create a key authentication [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) for Mistral, and an [AI Model](/ai-gateway/entities/ai-model/) that uses both and logs payloads.

Payloads only reach the access log when the AI Model logs them, so `config.logging.payloads` must be `true`.
Session capture then decides which of those payloads are exported.

{% entity_examples %}
ai_gateway_auth_strategies:
  - ref: support-bot-key-auth
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    display_name: "Support bot key auth"
    name: support-bot-key-auth
    type: key-auth
    config:
      key_names: [apikey]
      key_in_header: true
      key_in_query: false
      hide_credentials: true
ai_gateway_model_providers:
  - ref: mistral-provider
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: mistral-provider
    display_name: "mistral-provider"
    type: mistral
    config:
      auth:
        type: basic
        headers:
        - name: Authorization
          value: !secret {source: !env MISTRAL_AUTH_HEADER}
ai_gateway_models:
  - ref: support-chat
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    display_name: "Support chat"
    name: support-chat
    type: model
    enabled: true
    formats:
      - type: openai
    capabilities:
      - generate
    access:
      auth_strategies:
        - !ref support-bot-key-auth#name
    policies: []
    config:
      route:
        paths:
          - /v1
        model:
          body_param: model
          values:
            - support-chat
      logging:
        payloads: true
    targets:
      - name: mistral-small-latest
        provider: mistral-provider
        config:
          type: mistral
          format: openai
{% endentity_examples %}

{:.info}
> `!env AI_GATEWAY_ID` references the {{site.ai_gateway}} created by the quickstart script in the [prerequisites](#prerequisites), instead of creating a new one.

## Create the support-bot AI Consumer

Create an [AI Consumer](/ai-gateway/entities/ai-consumer/) named `support-bot`.
The sampling rule matches on this name, so the consumer name must be exactly `support-bot`.

{% entity_examples %}
ai_gateway_consumers:
  - ref: support-bot
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    display_name: "Support bot"
    name: support-bot
    type: api-key
    policies: []
{% endentity_examples %}

Fetch the UUID of the `support-bot` AI Consumer, which the credentials endpoint needs:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/consumers/support-bot
status_code: 200
method: GET
headers:
  - 'Accept: application/json, application/problem+json'
capture:
  - variable: CONSUMER_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

## Create an API key for the consumer

Create an API key credential for `support-bot` and capture it for later requests.

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/consumers/$CONSUMER_ID/credentials
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  display_name: Support bot key
  name: support-bot-key
  type: api-key
extract_body:
  - name: 'api_key'
    variable: SUPPORT_BOT_API_KEY
capture:
  - variable: SUPPORT_BOT_API_KEY
    jq: ".api_key"
{% endkonnect_api_request %}
<!--vale on-->

{:.info}
> The response returns the generated `api_key` once, so the command stores it in `$SUPPORT_BOT_API_KEY` for the rest of this guide.

## Turn on session capture

Turn on access log export and payload capture, and limit payload capture to the `support-bot` consumer.
Payloads are part of the access log, so payload capture has an effect only when access log export is on.

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/settings
status_code: 200
method: PATCH
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  observability:
    access_logs:
      enabled: true
    payload_capture:
      enabled: true
      sampling_rule: 'consumer.username == "support-bot"'
{% endkonnect_api_request %}
<!--vale on-->

The data plane picks up the new settings the next time it syncs configuration from the control plane.

## Validate

Send a chat request as `support-bot`.
The sampling rule matches, so {{site.ai_gateway}} exports this session with its payload.
Requests from other consumers still produce an access log, but {{site.ai_gateway}} leaves out their prompts and responses.

<!--vale off-->
{% validation request-check %}
url: /v1/chat/completions
status_code: 200
method: POST
retry: true
headers:
  - 'Accept: application/json'
  - 'Content-Type: application/json'
  - 'apikey: $SUPPORT_BOT_API_KEY'
body:
  model: support-chat
  messages:
    - role: "user"
      content: "My order hasn't arrived. Can you help?"
{% endvalidation %}
<!--vale on-->


Then confirm that {{site.konnect_short_name}} captured the session with its prompt and response.
Captured sessions can take some time to appear, so retry the search until the session shows up.

You can also find the session in the {{site.konnect_short_name}} UI, under **{{site.observability}}** > **Sessions**.
The API calls a session a conversation, so the following requests use `conversations` in their paths.

Set a time window that covers the request you just sent, from one hour ago to five minutes from now:

```sh
export SEARCH_FROM=$(jq -nr '(now - 3600) | floor | todate')
export SEARCH_TO=$(jq -nr '(now + 300) | floor | todate')
```

Search for the session on this {{site.ai_gateway}} and capture its ID:

<!--vale off-->
{% konnect_api_request %}
url: /v1/o11y/conversations/search
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  search:
    time:
      from: $SEARCH_FROM
      to: $SEARCH_TO
    query: 'gateway_id:"$AI_GATEWAY_ID"'
capture:
  - variable: CONVERSATION_ID
    jq: ".data[0].id"
{% endkonnect_api_request %}
<!--vale on-->

The response lists the sessions that match, newest first.
The first entry is the session from your request.
If `data` is empty, wait a moment and send the search again.

```json
{
  "data": [
    {
      "id": "1f2e3d4c-5b6a-4789-8abc-def012345678",
      "first_request_at": "2026-12-03T11:07:26.511Z",
      "last_request_at": "2026-12-03T11:07:26.511Z",
      "models": [{ "name": "mistral-small-latest" }],
      "request_counts": { "total": 1, "by_status_code": { "200": 1 } },
      "tokens": { "input": { "total": 25 }, "output": { "total": 116 }, "total": 141 },
      "total_turns": 1
    }
  ],
  ...
}
```
{:.no-copy-code}

List the requests in the session and capture the ID of the first one:

<!--vale off-->
{% konnect_api_request %}
url: /v1/o11y/conversations/$CONVERSATION_ID/requests
status_code: 200
method: GET
headers:
  - 'Accept: application/json, application/problem+json'
capture:
  - variable: REQUEST_ID
    jq: ".data[0].request_id"
{% endkonnect_api_request %}
<!--vale on-->

The response lists the requests that {{site.ai_gateway}} retained for the session, newest first.
Each chat request that you send adds one entry:

```json
{
  "data": [
    {
      "request_id": "7c9e6679a1b24f0d8e5a3b2c1d0f9e8a",
      "status_code": 200,
      "started_at": "2026-12-03T11:07:26.511Z",
      ...
    }
  ],
  ...
}
```
{:.no-copy-code}

Get the request with its recorded prompt and response:

<!--vale off-->
{% konnect_api_request %}
url: /v1/o11y/conversations/$CONVERSATION_ID/requests/$REQUEST_ID
status_code: 200
method: GET
headers:
  - 'Accept: application/json, application/problem+json'
{% endkonnect_api_request %}
<!--vale on-->

The response describes the request and includes the captured prompt and response:

```json
{
  "consumer": {
    "id": "c3d4e5f6-a7b8-4c9d-8e0f-1a2b3c4d5e6f",
    "username": "support-bot"
  },
  "model": {
    "provider": "mistral_ai",
    "request": "mistral-small-latest",
    "response": "mistral-small-latest"
  },
  "operation": { "name": "chat" },
  "route": { "name": "openai-chat", "path": "/v1/chat/completions" },
  "status_code": 200,
  "tokens": { "input": { "total": 20 }, "output": { "total": 158 }, "total": 178 },
  "cost": { "amount": "0.000097", "currency": "USD" },
  "payload": {
    "request": "{\"model\":\"support-chat\",\"messages\":[{\"role\":\"user\",\"content\":\"Where is my refund?\"}]}",
    "response": "{\"id\":\"0a1b2c3d4e5f60718293a4b5c6d7e8f9\",\"model\":\"mistral-small-latest\",...,\"choices\":[{\"message\":{\"role\":\"assistant\",\"content\":\"I can help you ...\"}}]}"
  },
  ...
}
```
{:.no-copy-code}
