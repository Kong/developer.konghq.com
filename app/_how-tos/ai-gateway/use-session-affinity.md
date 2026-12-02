---
title: Keep conversations on one AI Model target with session affinity
permalink: /ai-gateway/use-session-affinity/
content_type: how_to
description: Enable session affinity on an AI Model with two Mistral targets so follow-up requests in a conversation stay on the target that served the first request.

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
    - title: jq
      content: |
        The last validation step uses [`jq`](https://jqlang.org/download/) to extract the `model` value from each response.
        Install `jq` before you start.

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

## Create the AI Model Provider

Create an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) for {{site.mistral}} to store the API key that both targets of the AI Model use:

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
{% endentity_examples %}

## Create an AI Model with session affinity

Create an [AI Model](/ai-gateway/entities/ai-model/) with two targets, `mistral-large-latest` and `mistral-small-latest`, and enable session affinity in `config.balancer.session_affinity`.
The `storage.type: local` setting keeps the conversation-to-target mapping in the memory of the data plane node, which works for the single node in this tutorial.
For other storage options, see [Session affinity](/ai-gateway/load-balancing/#session-affinity).
The `ttl` of `3600` keeps a conversation's binding for one hour:

{% entity_examples %}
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
The prompts in this tutorial are too short for {{site.ai_gateway}} to fingerprint, so each conversation is named with the `x-session-id` header.
For details, see [How a conversation is bound to a target](/ai-gateway/load-balancing/#how-a-conversation-is-bound-to-a-target).

1. Send the first request of a conversation with the session ID `session-a`:

   {% capture first_request %}
   <!--vale off-->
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
   <!--vale on-->
   {% endcapture %}
   {{ first_request | indent }}

   Note the `model` value in the response. {{site.ai_gateway}} records this target for `session-a`.

1. Send a follow-up request in the same conversation with the same `x-session-id` header:

   {% capture follow_up_request %}
   <!--vale off-->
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
   <!--vale on-->
   {% endcapture %}
   {{ follow_up_request | indent }}

   The `model` value is the same as in the first response.

1. Send requests from several conversations to compare how {{site.ai_gateway}} assigns targets. The following command sends two requests for each of six session IDs and prints the target that served each request. It sets `max_tokens` to `5` because the loop only needs the `model` value, which keeps the command fast:

   <!--vale off-->
   {% validation custom-command %}
   command: |
     for s in 1 2 3 4 5 6; do
       printf "session-$s: "
       for t in 1 2; do
         curl -s "$KONNECT_PROXY_URL/v1/chat/completions" \
           -H "Content-Type: application/json" \
           -H "x-session-id: loop-$s" \
           -d '{"model":"chat-sticky-mistral","max_tokens":5,"messages":[{"role":"user","content":"Name one planet."}]}' \
           | jq -r '.model' | tr '\n' ' '
       done
       echo
     done
   expected:
     return_code: 0
   render_output: false
   indent: 3
   {% endvalidation %}
   <!--vale on-->

   Each line shows the same model twice, because a conversation stays on the target it was first assigned.
   {{site.ai_gateway}} assigns each session a target independently, so your output will likely differ from the following example.
   You should see both models across the six sessions:

   ```
   session-1: mistral-large-latest mistral-large-latest
   session-2: mistral-small-latest mistral-small-latest
   session-3: mistral-large-latest mistral-large-latest
   session-4: mistral-small-latest mistral-small-latest
   session-5: mistral-small-latest mistral-small-latest
   session-6: mistral-large-latest mistral-large-latest
   ```
   {:.no-copy-code}

   If you run the command again within the `ttl`, you get the same assignments, because the bindings are still stored.
