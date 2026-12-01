---
title: Keep conversations on one AI Model target with session affinity
permalink: /ai-gateway/use-session-affinity/
content_type: how_to
description: Enable session affinity on an AI Model with two Mistral targets so follow-up requests in a conversation go to the target that served the first request.

products:
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.4'

entities:
  - ai-model-provider
  - ai-model

tags:
  - ai
  - load-balancing

tldr:
  q: How do I keep a multi-turn conversation on the same AI Model target?
  a: Set `config.balancer.session_affinity` on an AI Model with more than one target, then send the same `x-session-id` header on every request in a conversation.

tools:
  - kongctl

prereqs:
  inline:
    - title: Mistral API key
      content: |
        This tutorial uses {{site.mistral}}:

        1. [Create a {{site.mistral}} account](https://console.mistral.ai/).
        1. [Get your API key](https://docs.mistral.ai/getting-started/quickstart/#account-setup).
        1. Export the API key as a variable:

           ```bash
           export MISTRAL_API_KEY="<YOUR_MISTRAL_API_KEY>"
           export MISTRAL_AUTH_HEADER="Bearer $MISTRAL_API_KEY"
           ```

related_resources:
  - text: Session affinity
    url: /ai-gateway/load-balancing/#session-affinity
  - text: Load balancing
    url: /ai-gateway/load-balancing/
  - text: AI Model
    url: /ai-gateway/entities/ai-model/
  - text: AI Model Provider
    url: /ai-gateway/entities/ai-model-provider/

cleanup:
  inline:
    - title: Clean up {{site.ai_gateway}} resources
      include_content: cleanup/products/ai-gateway
---

## Create the AI Model Provider and AI Model

Create an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) for {{site.mistral}} and an [AI Model](/ai-gateway/entities/ai-model/) with two targets, `mistral-large-latest` and `mistral-small-latest`.

The AI Model uses the `round-robin` algorithm, so new conversations alternate between the two targets.
Setting `session_affinity.enabled` to `true` keeps each conversation on the target that served its first request.
The `local` storage keeps the conversation-to-target mapping in the memory of the data plane node, which works for the single node in this tutorial.
The `ttl` of `3600` keeps a conversation's binding for one hour.

{% entity_examples %}
ai_gateway_model_providers:
  - ref: generic-mistral
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: generic-mistral
    display_name: "generic-mistral"
    type: mistral
    config:
      auth:
        type: basic
        headers:
          - name: Authorization
            value: !env MISTRAL_AUTH_HEADER
ai_gateway_models:
  - ref: chat-sticky-mistral
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: chat-sticky-mistral
    display_name: "chat-sticky-mistral"
    type: model
    capabilities:
      - generate
    formats:
      - type: openai
    targets:
      - name: mistral-large-latest
        provider: generic-mistral
        config:
          type: mistral
          format: openai
      - name: mistral-small-latest
        provider: generic-mistral
        config:
          type: mistral
          format: openai
    config:
      route:
        paths:
          - /v1
        model:
          body_param: model
          values:
            - chat-sticky-mistral
      balancer:
        algorithm: round-robin
        session_affinity:
          enabled: true
          ttl: 3600
          storage:
            type: local
{% endentity_examples %}

## Validate

{{site.ai_gateway}} identifies a conversation from a response ID, from a session the client names, or from a fingerprint of the conversation history.
Prompts this short can't be identified from their content, so this tutorial names each conversation with the `x-session-id` header.
For details, see [How a conversation is bound to a target](/ai-gateway/load-balancing/#how-a-conversation-is-bound-to-a-target).

1. Send the first request of a conversation with the session ID `session-a`:

   {% validation request-check %}
   url: /v1/chat/completions
   method: POST
   display_headers: true
   headers:
     - 'Content-Type: application/json'
     - 'x-session-id: session-a'
   body:
     model: chat-sticky-mistral
     messages:
       - role: user
         content: Name one planet.
   status_code: 200
   {% endvalidation %}

   Note the `model` value in the response. The `round-robin` algorithm assigned this target, and {{site.ai_gateway}} records it for `session-a`.

1. Send a follow-up request in the same conversation with the same `x-session-id` header:

   {% validation request-check %}
   url: /v1/chat/completions
   method: POST
   display_headers: true
   headers:
     - 'Content-Type: application/json'
     - 'x-session-id: session-a'
   body:
     model: chat-sticky-mistral
     messages:
       - role: user
         content: Name one planet.
       - role: assistant
         content: Mars
       - role: user
         content: Name another.
   status_code: 200
   {% endvalidation %}

   The `model` value is the same as in the first response. Without session affinity, the `round-robin` algorithm would send this request to the other target.

1. Send a request with a different `x-session-id` header, which starts a new conversation:

   {% validation request-check %}
   url: /v1/chat/completions
   method: POST
   display_headers: true
   headers:
     - 'Content-Type: application/json'
     - 'x-session-id: session-b'
   body:
     model: chat-sticky-mistral
     messages:
       - role: user
         content: Name one planet.
   status_code: 200
   {% endvalidation %}

   The `model` value is the other Mistral model. No target is recorded for `session-b`, so the `round-robin` algorithm assigns the next target.
   Follow-up requests that use the `session-b` header now stay on that target.
