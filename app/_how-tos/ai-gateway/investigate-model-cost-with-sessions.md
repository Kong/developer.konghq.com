---
title: Investigate rising model spend with Sessions (beta)
content_type: how_to
permalink: /ai-gateway/investigate-model-cost/
description: Find the session behind a rise in model spend, then read the model, token counts, and cost of its most expensive request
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
  - cost-management

tldr:
  q: How do I find out why spend is rising for a model in {{site.ai_gateway}}?
  a: |
    Turn on payload logging on the [AI Model](/ai-gateway/entities/ai-model/) and enable session capture in the {{site.ai_gateway}} settings.
    Then search sessions for the {{site.ai_gateway}}, pick the session with the most tokens, and read the model, tokens, and cost of its request.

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
  - text: Analytics and debugging in {{site.ai_cost_management}}
    url: /ai-cost-management/analytics-and-debugging/
  - text: AI Model entity reference
    url: /ai-gateway/entities/ai-model/
---

A cost view shows that spend for a model is rising, but it doesn't show which requests caused it.
Sessions records each request with its model, token counts, and cost, and can include the prompt and response, so you can trace a rise in spend to the request behind it.
{{site.ai_gateway}} captures nothing until you enable session capture, and it only captures requests sent after that.
For background, see [Sessions](/ai-management/conversation-capture/).

{:.info}
> Sessions is a beta feature.
> Kong must enable it for your organization first.
> The settings and API endpoints that it uses might change before general availability.

## Create an AI Auth Strategy, AI Model Provider, and AI Model

Create a key authentication [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) for Mistral, and an [AI Model](/ai-gateway/entities/ai-model/) that uses both and logs payloads.

Payloads only reach the access log when the AI Model logs them, so `config.logging.payloads` must be `true`.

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
{{site.konnect_short_name}} records which consumer sent each request.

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

## Enable session capture

Turn on the access log and payload capture in the {{site.ai_gateway}} settings.
The AI Model already logs payloads, so this exports them to {{site.konnect_short_name}}.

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
{% endkonnect_api_request %}
<!--vale on-->

The response echoes the settings you set.
New settings can take a short time to reach the data plane, so wait a moment before you send requests.

## Generate some spend

Send one short request, then one request that asks for a long answer.
The second request costs more, and it plays the part of the request that makes spend rise.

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
      content: "Where is my refund?"
{% endvalidation %}
<!--vale on-->

<!--vale off-->
{% validation request-check %}
url: /v1/chat/completions
status_code: 200
method: POST
headers:
  - 'Accept: application/json'
  - 'Content-Type: application/json'
  - 'apikey: $SUPPORT_BOT_API_KEY'
body:
  model: support-chat
  messages:
    - role: "user"
      content: "Explain in detail, step by step, how refunds work for online orders, and include examples for ten different countries."
{% endvalidation %}
<!--vale on-->

## Review the spend in {{site.konnect_short_name}}

In the {{site.konnect_short_name}} sidebar, click **{{site.observability}}** and open the cost view for the `mistral-small-latest` model.
This is where you notice that spend for the model is rising.
Cost data can take some time to appear.
For the views that show spend, see [Analytics and debugging in {{site.ai_cost_management}}](/ai-cost-management/analytics-and-debugging/).

## Find the session that cost the most

The cost view shows that spend is rising, but not why.
Sessions shows the requests behind it.
The API calls a session a conversation, so the following requests use `conversations` in their paths.

Set a time window that covers the requests you just sent, from one hour ago to five minutes from now:

```sh
export SEARCH_FROM=$(jq -nr '(now - 3600) | floor | todate')
export SEARCH_TO=$(jq -nr '(now + 300) | floor | todate')
```

Search for the sessions on this {{site.ai_gateway}}:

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
{% endkonnect_api_request %}
<!--vale on-->

The response lists one session for each request you sent, newest first.
Captured sessions can take some time to appear, so if `data` has fewer than two entries, wait a moment and send the search again.
Compare the `tokens` of each session.
The session with the long answer has far more output tokens than the other:

```json
{
  "data": [
    {
      "id": "1f2e3d4c-5b6a-4789-8abc-def012345678",
      "models": [{ "name": "mistral-small-latest" }],
      "tokens": { "input": { "total": 40 }, "output": { "total": 2950 }, "total": 2990 },
      "total_turns": 1
    },
    {
      "id": "9a8b7c6d-5e4f-4321-8fed-cba987654321",
      "models": [{ "name": "mistral-small-latest" }],
      "tokens": { "input": { "total": 20 }, "output": { "total": 199 }, "total": 219 },
      "total_turns": 1
    }
  ],
  ...
}
```
{:.no-copy-code}

Run the same search again, this time capturing the ID of the session with the most tokens:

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
    jq: ".data | max_by(.tokens.total) | .id"
{% endkonnect_api_request %}
<!--vale on-->

This command prints nothing.
It stores the ID in `$CONVERSATION_ID` for the next steps.

## Find the expensive request

List the requests in the session and capture the ID of the first one.
The session you picked has one request, so the first one is the expensive one.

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

Get the request with its model, token counts, and cost:

```sh
curl -X GET "https://us.api.{{site.konnect_domain}}/v1/o11y/conversations/$CONVERSATION_ID/requests/$REQUEST_ID" \
     --no-progress-meter --fail-with-body \
     -H "Authorization: Bearer $KONNECT_TOKEN" \
     -H "Accept: application/json, application/problem+json" | jq '.payload = "{ ... }"'
```

The response shows which model handled the request, how many tokens it used, and what it cost:

```json
{
  "consumer": { "username": "support-bot" },
  "model": {
    "provider": "mistral_ai",
    "request": "mistral-small-latest",
    "response": "mistral-small-latest"
  },
  "tokens": { "input": { "total": 40 }, "output": { "total": 2950 }, "total": 2990 },
  "cost": { "amount": "0.001775", "currency": "USD" },
  "payload": "{ ... }",
  ...
}
```
{:.no-copy-code}

Use the fields to explain the rise in spend:

{% table %}
columns:
  - title: Field
    key: field
  - title: What it tells you
    key: meaning
rows:
  - field: "`model`"
    meaning: "The provider and the model that handled the request. Compare `request` and `response` to see whether the provider answered with a different model than you asked for."
  - field: "`tokens`"
    meaning: "How many tokens went in and came out. Most of the cost here comes from output tokens."
  - field: "`cost`"
    meaning: "What this request cost."
  - field: "`consumer.username`"
    meaning: "Which consumer sent the request."
{% endtable %}

{:.info}
> The `jq` filter at the end of the command replaces the `payload` field with `{ ... }`.
> The payload holds the full captured prompt and response, which can be very large, and this guide focuses on cost.
> The `model`, `tokens`, and `cost` fields already show what drives spend, so you don't need the payload for that.
> To read the prompt and response, run the same command without the `jq` filter.

You can also open the session in the {{site.konnect_short_name}} UI, under **{{site.observability}}** > **Sessions**.
