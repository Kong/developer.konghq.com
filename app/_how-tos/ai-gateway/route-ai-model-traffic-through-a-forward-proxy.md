---
title: Route AI Model traffic through a forward proxy
permalink: /ai-gateway/route-ai-model-traffic-through-a-forward-proxy/
content_type: how_to
related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: Forward proxy support
    url: /ai-gateway/forward-proxy/
  - text: AI Model entity reference
    url: /ai-gateway/entities/ai-model/
  - text: AI Model Provider entity reference
    url: /ai-gateway/entities/ai-model-provider/

description: Route AI Model traffic to Mistral through an HTTP forward proxy so that {{site.ai_gateway}} works in a network-isolated environment, and verify the traffic in the proxy logs.

products:
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.0'

entities:
  - ai-model-provider
  - ai-model

tags:
  - ai
  - network
  - security
  - mistral

tldr:
  q: How do I route {{site.ai_gateway}} traffic to an LLM provider through a forward proxy?
  a: Create an AI Model Provider and an AI Model, and set the `proxy` record in the AI Model's `config` to your forward proxy host and port. Send a request, then check the proxy logs to confirm the traffic went through it.

tools:
  - kongctl

prereqs:
  inline:
    - title: Mistral API key
      include_content: md/ai-gateway/v2/prereqs/mistral-kongctl
      icon_url: /assets/icons/mistral.svg
    - title: Squid forward proxy
      include_content: md/ai-gateway/v2/prereqs/squid-forward-proxy
      icon_url: /assets/icons/third-party/docker.svg

cleanup:
  inline:
    - title: Clean up Konnect environment
      include_content: cleanup/platform/konnect
      icon_url: /assets/icons/gateway.svg
    - title: Destroy the {{site.base_gateway}} container
      include_content: cleanup/products/gateway
      icon_url: /assets/icons/gateway.svg
    - title: Destroy the Squid container
      content: |
        ```sh
        docker compose down
        ```
      icon_url: /assets/icons/third-party/docker.svg

---

## Why route AI Model traffic through a forward proxy

If your {{site.ai_gateway}} data plane runs in a network-isolated environment, a strict egress policy blocks direct connections to the internet, so requests to an LLM provider fail.
A network-isolated environment usually allows outbound traffic only through an approved HTTP forward proxy, which also gives you one place to audit and filter what leaves the network.

In this guide, you send chat requests to Mistral from an environment where the egress policy allows outbound traffic only through a Squid proxy.
You set the `proxy` record on the AI Model so that {{site.ai_gateway}} sends its requests to Mistral through Squid.
[Load balancing](/ai-gateway/load-balancing/), [streaming](/ai-gateway/streaming/), and health checks keep working.
For how the proxy applies to each type of outbound traffic, see [Forward proxy support](/ai-gateway/forward-proxy/).

## Create the AI Model Provider

Create an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) that stores your Mistral credentials:

{% entity_examples %}
ai_gateway_model_providers:
  - ref: generic-mistral
    name: generic-mistral
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    type: mistral
    config:
      auth:
        type: basic
        headers:
          - name: Authorization
            value: !secret {source: !env MISTRAL_AUTH_HEADER}
{% endentity_examples %}

## Create an AI Model with a forward proxy

Create an [AI Model](/ai-gateway/entities/ai-model/) and set `config.proxy` to your Squid host and port.
Every outbound request that the AI Model sends to Mistral goes through the proxy.
Mistral uses HTTPS, so {{site.ai_gateway}} uses `https_proxy`.
The example sets `http_proxy` too, for providers that use plain HTTP.

{% entity_examples %}
ai_gateway_models:
  - ref: mistral-small
    name: mistral-small
    display_name: mistral-small
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    type: model
    enabled: true
    formats: [{ type: openai }]
    config:
      route:
        paths:
          - /
        model:
          body_param: model
          values:
            - mistral-small
      proxy:
        http_proxy:
          host: host.docker.internal
          port: 3128
        https_proxy:
          host: host.docker.internal
          port: 3128
        proxy_scheme: http
    capabilities: [generate]
    policies: []
    targets:
      - name: mistral-small-latest
        provider: generic-mistral
        config:
          type: mistral
          format: openai
{% endentity_examples %}

## Validate

1. Send a chat request. {{site.ai_gateway}} forwards it through Squid to Mistral:

   <!-- vale off -->
   {% capture chat-request %}
   {% validation request-check %}
   url: /chat/completions
   status_code: 200
   method: POST
   headers:
     - 'Content-Type: application/json'
   body:
     model: mistral-small
     messages:
       - role: user
         content: Say this is a test!
   {% endvalidation %}
   {% endcapture %}
   {{ chat-request | indent: 3 }}
   <!-- vale on -->

1. Check the Squid access log for the request:

   <!-- vale off -->
   {% capture squid-log-check %}
   {% validation custom-command %}
   command: |
     docker exec squid grep -m 1 -o 'CONNECT api.mistral.ai:443' /var/log/squid/access.log
   expected:
     return_code: 0
   message: |
     CONNECT api.mistral.ai:443
   render_output: false
   {% endvalidation %}
   {% endcapture %}
   {{ squid-log-check | indent: 3 }}
   <!-- vale on -->

   You should see the following output:

   ```text
   CONNECT api.mistral.ai:443
   ```
   {:.no-copy-code}
