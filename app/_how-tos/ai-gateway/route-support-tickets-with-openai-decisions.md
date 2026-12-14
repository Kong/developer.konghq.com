---
title: Route support tickets with OpenAI Decisions
permalink: /ai-gateway/route-support-tickets-with-openai-decisions/
content_type: how_to
description: Use the OpenAI Decisions API through {{site.ai_gateway}} to flag urgent support tickets and pick a queue from typed answers, instead of parsing generated text.

products:
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.4'

entities:
  - ai-model
  - ai-model-provider

tags:
  - ai
  - openai

tools:
  - kongctl

tldr:
  q: How do I get a typed answer from OpenAI, such as a ticket's urgency and queue, instead of parsing generated text?
  a: |
    Create an [AI Model](/ai-gateway/entities/ai-model/) with the `decisions` capability that targets `gpt-6-luna` on an OpenAI [AI Model Provider](/ai-gateway/entities/ai-model-provider/).
    Then send the ticket and your questions to `/decisions/v1/decisions`, and branch on the `probability` and `choice` values in the response.

prereqs:
  inline:
    - title: OpenAI API key
      include_content: md/ai-gateway/v2/prereqs/openai-kongctl
      icon_url: /assets/icons/openai.svg
    - title: jq
      include_content: md/ai-gateway/v2/prereqs/jq
      icon_url: /assets/icons/code.svg

related_resources:
  - text: OpenAI provider
    url: /ai-gateway/ai-providers/openai/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/
  - text: AI Model Provider entity
    url: /ai-gateway/entities/ai-model-provider/

cleanup:
  inline:
    - title: Clean up {{site.ai_gateway}} resources
      include_content: cleanup/products/ai-gateway
---

## Create an AI Model for Decisions

Create an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) for OpenAI, and an [AI Model](/ai-gateway/entities/ai-model/) that exposes the `decisions` capability.
With the route path `/decisions`, the AI Model serves requests at `/decisions/v1/decisions`.
Clients send the AI Model's name, `support-triage`, as the `model`, and the target `gpt-6-luna` is the OpenAI model that answers:

<!--vale off-->
{% entity_examples %}
ai_gateway_model_providers:
  - ref: generic-openai
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: generic-openai
    display_name: generic-openai
    type: openai
    config:
      auth:
        type: basic
        headers:
          - name: Authorization
            value: !secret {source: !env OPENAI_AUTH_HEADER}
ai_gateway_models:
  - ref: support-triage
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: support-triage
    display_name: support-triage
    type: model
    enabled: true
    formats:
      - type: openai
    capabilities:
      - decisions
    config:
      route:
        paths:
          - /decisions
    targets:
      - name: gpt-6-luna
        provider: generic-openai
        config:
          type: openai
{% endentity_examples %}
<!--vale on-->

## Ask the questions about a ticket

Send a support ticket with two questions.
The `predicate` question returns the probability that the answer is yes, and the `choice` question returns one value from the list you provide.

This request captures both answers in variables:

<!--vale off-->
{% validation request-check %}
url: /decisions/v1/decisions
method: POST
headers:
  - 'Content-Type: application/json'
body:
  model: support-triage
  input: "My package arrived broken and I want a refund now. This is the second time."
  questions:
    - type: predicate
      instructions: Is this support ticket urgent?
    - type: choice
      instructions: Which queue should handle this ticket?
      choices:
        - value: billing
        - value: shipping
        - value: general
capture:
  - variable: URGENT
    jq: ".answers[0].probability"
  - variable: QUEUE
    jq: ".answers[1].choice"
status_code: 200
{% endvalidation %}
<!--vale on-->

## Act on the answers

The answers are typed, so your code can branch on them without parsing text.
For example, escalate a ticket when the probability of urgency is 0.7 or higher, and send it to the chosen queue:

<!--vale off-->
{% validation custom-command %}
command: |
  if jq -ne --argjson p "$URGENT" '$p >= 0.7' > /dev/null; then
    echo "Escalate to the $QUEUE queue (urgency: $URGENT)"
  else
    echo "Add to the $QUEUE queue (urgency: $URGENT)"
  fi
expected:
  return_code: 0
  message: 'Escalate to the shipping queue (urgency: 0.92)'
render_output: false
{% endvalidation %}
<!--vale on-->

For the first ticket, the output is similar to:

```text
Escalate to the shipping queue (urgency: 0.92)
```
{:.no-copy-code}

## Validate

Send a ticket that isn't urgent, and capture the answers the same way:

<!--vale off-->
{% validation request-check %}
url: /decisions/v1/decisions
method: POST
headers:
  - 'Content-Type: application/json'
body:
  model: support-triage
  input: "Hi! Could you tell me when the spring catalog comes out? No rush."
  questions:
    - type: predicate
      instructions: Is this support ticket urgent?
    - type: choice
      instructions: Which queue should handle this ticket?
      choices:
        - value: billing
        - value: shipping
        - value: general
capture:
  - variable: URGENT
    jq: ".answers[0].probability"
  - variable: QUEUE
    jq: ".answers[1].choice"
status_code: 200
{% endvalidation %}
<!--vale on-->

Run the same check on the new answers:

<!--vale off-->
{% validation custom-command %}
command: |
  if jq -ne --argjson p "$URGENT" '$p >= 0.7' > /dev/null; then
    echo "Escalate to the $QUEUE queue (urgency: $URGENT)"
  else
    echo "Add to the $QUEUE queue (urgency: $URGENT)"
  fi
expected:
  return_code: 0
  message: 'Add to the general queue (urgency: 0.02)'
render_output: false
{% endvalidation %}
<!--vale on-->

The probability is close to 0, so the ticket stays out of escalation and goes to the `general` queue:

```text
Add to the general queue (urgency: 0.02)
```
{:.no-copy-code}
