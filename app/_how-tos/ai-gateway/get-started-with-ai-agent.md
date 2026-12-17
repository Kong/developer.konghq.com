---
title: Route A2A agent traffic through {{site.ai_gateway}}
content_type: how_to
permalink: /ai-gateway/get-started-with-ai-agent/
description: Create an AI Agent entity in {{site.ai_gateway}} to proxy Agent-to-Agent (A2A) protocol traffic
products:
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.0'

entities:
  - ai-agent
  - ai-model
  - ai-model-provider

tags:
  - get-started
  - ai
  - a2a

tldr:
  q: How do I route A2A agent traffic through {{site.ai_gateway}}?
  a: |
    Create an [AI Agent](/ai-gateway/entities/ai-agent/) entity to proxy A2A requests to your agent, and an [AI Model](/ai-gateway/entities/ai-model/) with an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) to route the agent's LLM calls.
    The gateway holds the OpenAI credentials, so the agent never sees the API key, and you can apply policies to both directions of traffic.

tools:
  - kongctl

prereqs:
  inline:
    - title: OpenAI API key
      include_content: md/ai-gateway/v2/prereqs/openai-kongctl
      icon_url: /assets/icons/openai.svg

related_resources:
  - text: AI Agent entity reference
    url: /ai-gateway/entities/ai-agent/
  - text: AI Model entity reference
    url: /ai-gateway/entities/ai-model/
  - text: AI Model Provider entity reference
    url: /ai-gateway/entities/ai-model-provider/
  - text: Secure AI Agent traffic with OpenID Connect and Okta
    url: /ai-gateway/secure-ai-agent-with-oidc/
  - text: Monitor AI Agent traffic with OpenTelemetry
    url: /ai-gateway/monitor-ai-agent-with-opentelemetry/
  - text: A2A protocol specification
    url: https://a2a-protocol.org/latest/

cleanup:
  inline:
    - title: Stop the A2A agent
      content: |
        ```bash
        docker compose down
        docker rm -f a2a-kongair-agent
        ```
        {: data-test-cleanup="block" }

    - title: Clean up {{site.ai_gateway}} resources
      include_content: cleanup/products/ai-gateway

faqs:
  - q: What is the A2A protocol?
    a: The Agent-to-Agent (A2A) protocol is an open standard originally developed by Google that defines how AI agents communicate with each other. It uses JSON-RPC over HTTP and supports capability discovery through Agent Cards, task lifecycle management, multi-turn conversations, and streaming responses. See the [A2A protocol documentation](https://a2a-protocol.org/latest/) for the full specification.

  - q: How is A2A different from MCP?
    a: MCP (Model Context Protocol) standardizes how agents connect to tools, APIs, and data sources. A2A standardizes how agents communicate with other agents. They are complementary. Use MCP for agent-to-tool communication and A2A for agent-to-agent communication.

  - q: Can I add authentication to the A2A endpoint?
    a: Yes. Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) using the `openid-connect` or `key-auth` auth strategy in the agent's `access.auth_strategies` array. Authentication isn't attached through the agent's `policies` array. The AI Agent entity handles A2A protocol concerns independently of authentication.

  - q: How do I enable request/response logging?
    a: Set `config.logging.payloads` to `true` and `config.logging.statistics` to `true` in the agent config to log A2A request and response bodies along with metrics.

  - q: Why does the agent still need an `OPENAI_API_KEY` value?
    a: The OpenAI client library refuses to start without one. The gateway ignores the value and uses the credentials from the AI Model Provider, so any placeholder works.

  - q: How do I require authentication on the LLM route?
    a: |
      Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) in the AI Model's `access.auth_strategies` array, then pass the credential to the agent in `HTTP_HEADERS`.
      The agent sends these headers with every request to `OPENAI_BASE_URL`. The value must be a JSON object, for example `HTTP_HEADERS={"x-api-key":"<YOUR_KEY>"}`.

  - q: Why must `OPENAI_MODEL` match the AI Model's name?
    a: The gateway selects the AI Model from the `model` value in each request. A request with a different value doesn't match the AI Model and fails.

---

This guide puts {{site.ai_gateway}} on both sides of an A2A agent. An [AI Agent](/ai-gateway/entities/ai-agent/) receives A2A requests from clients at `/a2a` and forwards them to the agent. When the agent calls an LLM, the request goes to an [AI Model](/ai-gateway/entities/ai-model/) at `/llm`, which authenticates with OpenAI through an [AI Model Provider](/ai-gateway/entities/ai-model-provider/). The gateway holds the API key, so the agent never sees it.

<!-- vale off -->
{% mermaid %}
flowchart LR
  C[A2A client] -->|"message/send to /a2a"| AG
  subgraph GW["{{site.ai_gateway}}"]
    AG["AI Agent<br/>/a2a"]
    AM["AI Model<br/>/llm"]
  end
  AG -->|"A2A request"| A[KongAir agent]
  A -->|"LLM call to /llm/responses"| AM
  AM -->|"OpenAI credentials from the AI Model Provider"| O[OpenAI]
{% endmermaid %}
<!-- vale on -->

{% include md/ai-gateway/v2/a2a-agent-gateway-llm.md %}

## Create an AI Agent entity

Create an [AI Agent](/ai-gateway/entities/ai-agent/) entity that proxies A2A traffic to your upstream agent.

{% entity_examples %}
ai_gateway_agents:
  - ref: kongair-flight-booking-agent
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    display_name: "Kong Air Flight Booking Agent"
    name: kong-air-flight-booking-agent
    type: a2a
    enabled: true
    config:
      url: http://a2a-kongair-agent:10000
      route:
        paths:
          - /a2a
        methods:
          - GET
          - POST
        protocols:
          - http
          - https
        strip_path: true
      logging:
        payloads: true
        max_payload_size: 1048576
      max_request_body_size: 8388608
{% endentity_examples %}


The `ai_gateway_agents` entry references your existing {{site.ai_gateway}} by its `name` (`ai-quickstart`, as set up by the [quickstart script](/ai-gateway/get-started/)), so `kongctl` adds the agent to that gateway instead of creating a new one. Each nested agent still declares its own `ai_gateway` field, pointing at the gateway's ID, to link it to the parent.

## Retrieve the Agent Card

A2A agents describe their capabilities in an Agent Card at `/.well-known/agent-card.json`. Retrieve it through the gateway:

{% validation request-check %}
url: /a2a/.well-known/agent-card.json
status_code: 200
retry: true
{% endvalidation %}

The response shows the agent's capabilities, skills, and supported protocols:

```json
{
  "name": "KongAir OpenAI Agent",
  "version": "1.0.0",
  "description": "An A2A-compatible agent powered by LangGraph and OpenAI that queries KongAir APIs for flights, routes, bookings, and loyalty info.",
  "protocolVersion": "0.3.0",
  "capabilities": {
    "pushNotifications": false,
    "streaming": false
  },
  "defaultInputModes": ["text", "text/plain"],
  "defaultOutputModes": ["text", "text/plain"],
  "preferredTransport": "JSONRPC",
  "url": "http://a2a-agent:10000/",
  "skills": [
    {
      "id": "search_routes",
      "name": "Search KongAir routes",
      "description": "Find KongAir routes between airports.",
      "examples": [
        "Show me routes from SFO to JFK",
        "Find flights from LHR to SFO"
      ],
      "tags": ["kongair", "flights", "travel", "routes"]
    }
  ]
}
```

## Send an A2A request

Send a `message/send` request. The request travels through the AI Agent to the upstream agent, and the agent's LLM call goes back through the AI Model route:

<!-- vale off -->
{% validation request-check %}
url: /a2a/
method: POST
headers:
  - 'Content-Type: application/json'
body:
  jsonrpc: '2.0'
  id: '1'
  method: message/send
  params:
    message:
      kind: message
      messageId: msg-001
      role: user
      parts:
      - kind: text
        text: Show me routes from LHR to SFO
status_code: 200
retry: true
{% endvalidation %}
<!-- vale on -->

A successful response has `status.state` set to `completed`, and the reply is in `artifacts[0].parts[0].text`.

## Validate the traffic path

Check the gateway's access log to confirm that both the A2A request and the agent's LLM calls went through it:

```sh
docker logs --tail 50 kong-ai-quickstart-gateway 2>&1 | grep -E 'POST /(a2a|llm)'
```
{: data-test-step="block" }

The output shows one `POST /a2a/` request from your client, followed by `POST /llm/responses` requests from the agent:

```text
192.168.97.3 - - [17/Dec/2026:08:52:43 +0000] "POST /llm/responses HTTP/1.1" 200 1270 "-" "AsyncOpenAI/Python 3.68.0" kong_request_id: "f61c7e4ded001a5944bd4f064136fd16"
192.168.97.3 - - [17/Dec/2026:08:52:45 +0000] "POST /llm/responses HTTP/1.1" 200 1322 "-" "AsyncOpenAI/Python 3.68.0" kong_request_id: "bdd77814895811600768cc1580d9d420"
192.168.97.1 - - [17/Dec/2026:08:52:45 +0000] "POST /a2a/ HTTP/1.1" 200 384 "-" "curl/8.7.1" kong_request_id: "4d96a01e4fb39e028c921f6358a7b871"
```

The `/llm/responses` requests come from the agent's OpenAI client (`AsyncOpenAI`). The agent doesn't have an OpenAI key, so it can only reach OpenAI through the AI Model.
