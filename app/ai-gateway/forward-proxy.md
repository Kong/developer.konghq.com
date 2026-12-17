---
title: "Forward proxy support"
content_type: reference
layout: reference

description: "Route outbound traffic from {{site.ai_gateway}} Policies through a forward proxy to operate in network-isolated environments without breaking load balancing, streaming, WebSocket, or HTTP/2 client requests."

breadcrumbs:
  - /ai-gateway/

products:
  - ai-gateway

works_on:
  - on-prem
  - konnect

min_version:
  ai-gateway: '2.0'

tags:
  - ai
  - network
  - security

related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: Route AI Model traffic through a forward proxy
    url: /ai-gateway/route-ai-model-traffic-through-a-forward-proxy/
  - text: Route AI MCP Server traffic through a forward proxy
    url: /ai-gateway/route-ai-mcp-server-traffic-through-a-forward-proxy/
---

## What is forward proxy support?

In network-isolated deployments, {{site.ai_gateway}} can't open direct outbound connections to LLM providers or auxiliary services.
Forward proxy support lets you route outbound requests from [AI Models](/ai-gateway/entities/ai-model/) and [AI MCP Servers](/ai-gateway/entities/ai-mcp-server/) through a controlled HTTP forward proxy so that inference traffic, semantic operations, and guardrail checks continue to work behind a strict egress policy.

Set a `proxy` record in the `config` of an AI Model or MCP Server to send its outbound requests through your proxy host.
Existing capabilities such as [load balancing](/ai-gateway/load-balancing/), health checking, [streaming](/ai-gateway/streaming/), WebSocket, and HTTP/2 client requests continue to work.

To try it, see [Route AI Model traffic through a forward proxy](/ai-gateway/route-ai-model-traffic-through-a-forward-proxy/) or [Route AI MCP Server traffic through a forward proxy](/ai-gateway/route-ai-mcp-server-traffic-through-a-forward-proxy/).

## How forward proxy support works

{{site.ai_gateway}} sends three categories of outbound request.
The `proxy` record applies to all three.
Each category uses a different mechanism, depending on where the request originates.

The three request categories are:

<!--vale off-->
{% table %}
columns:
  - title: Category
    key: category
  - title: Description
    key: description
rows:
  - category: Inference
    description: "Requests from clients to LLM providers, proxied by an [AI Model](/ai-gateway/entities/ai-model/) through the {{site.ai_gateway}}. Inference is most of the {{site.ai_gateway}} traffic."
  - category: Identity auth
    description: "Cloud identity authentication issued by provider SDKs. Examples are AWS Bedrock SigV4 signing and Azure and GCP managed identity token acquisition for targets that use managed identity."
  - category: Auxiliary calls
    description: "Direct HTTP calls from the AI Semantic Cache, AI Semantic Prompt Guard, AI Semantic Response Guard, AI Prompt Compressor, AI Sanitizer, AI AWS Guardrails, AI Azure Content Safety, AI Lakera Guard, AI GCP Model Armor, and AI Custom Guardrail Policies to their external services. The services include an embeddings service, AWS Bedrock Guardrails, Azure Content Safety, Lakera, GCP Model Armor, and a configured custom endpoint. For the links to each Policy, see [Supported Policies](#supported-policies)."
{% endtable %}
<!--vale on-->

{{site.ai_gateway}} disables upstream keepalive while the forward proxy is active, so it doesn't reuse inference connections across requests that target different upstream peers.

<!--vale off-->
{% mermaid %}
flowchart LR
  Client --> AIModel
  Client --> Aux
  subgraph Gateway_Group[Kong AI Gateway]
    subgraph Policies[AI Entities]
      AIModel[AI Model]
      Aux[AI MCP Server]
    end
  end
  AIModel -- inference --> Proxy[Forward proxy]
  AIModel -- "identity auth" --> Proxy
  Aux -- "MCP calls" --> Proxy
  Proxy --> LLM[LLM providers]
  Proxy --> CloudAPI[Cloud platform APIs]
  Proxy --> AuxSvc[Upstream MCP]
  style Policies stroke-dasharray: 5 5
{% endmermaid %}
> _Figure 1: Outbound traffic from {{site.ai_gateway}} Policies routed through a forward proxy._
<!--vale on-->

When `proxy` is set on an AI Model or MCP Server entity, every outbound request that entity issues goes through the configured proxy.

## Relationship to the Forward Proxy Advanced plugin

{{site.base_gateway}} also provides the [Forward Proxy Advanced plugin](/plugins/forward-proxy/) for routing non-AI upstream traffic through an intermediary HTTP proxy.
For non-AI services, use that plugin.

The plugin takes over the request before the balancer phase runs.
The plugin works for standard Gateway Services, but not for behavior that {{site.ai_gateway}} depends on, like upstream load balancing, health check reporting, retries, and WebSocket upgrades.

For traffic through an AI Model or MCP Server entity, use the native `proxy` configuration instead.
When `proxy` is set, the balancer phase still runs.
Load balancing keeps working across LLM targets, streaming, real-time API traffic, and HTTP/2 client requests.

## Configure the proxy record

AI Models accept a `proxy` record at the top level of their `config` block.
MCP Servers accept it only when their `type` is `passthrough-listener`.
`conversion-listener` and `listener` type MCP Servers don't support it.
For the fields, see the schema for [AI Models](/ai-gateway/entities/ai-model/#schema-aigateway-model-config-proxy) and [AI MCP Servers](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-config-proxy).

The following rules apply to the record:

- `http_proxy` and `https_proxy` each need both `host` and `port`.
- `auth` needs both `username` and `password`, and at least one of `http_proxy` or `https_proxy` must also be set.

### Supported Policies

You can also configure AI Policies to use your forward proxy by setting the same `proxy` records at the top level of their `config` block.

The following AI Policies are supported:

<!--vale off-->
{% table %}
columns:
  - title: Traffic
    key: traffic
  - title: Policies
    key: policies
  - title: Proxied destination
    key: service
rows:
  - traffic: "Embeddings and semantic operations"
    policies: |
      - [AI Semantic Cache](/ai-gateway/policies/ai-semantic-cache/)
      - [AI Semantic Prompt Guard](/ai-gateway/policies/ai-semantic-prompt-guard/)
      - [AI Semantic Response Guard](/ai-gateway/policies/ai-semantic-response-guard/)
    service: "The configured embeddings service"
  - traffic: "Prompt compression and sanitization"
    policies: |
      - [AI Prompt Compressor](/ai-gateway/policies/ai-prompt-compressor/)
      - [AI Sanitizer](/ai-gateway/policies/ai-sanitizer/)
    service: "The configured `compressor_url` or `sanitizer_url`"
  - traffic: "Guardrail services"
    policies: |
      - [AI AWS Guardrails](/ai-gateway/policies/ai-aws-guardrails/)
      - [AI Azure Content Safety](/ai-gateway/policies/ai-azure-content-safety/)
      - [AI Lakera Guard](/ai-gateway/policies/ai-lakera-guard/)
      - [AI GCP Model Armor](/ai-gateway/policies/ai-gcp-model-armor/)
      - [AI Custom Guardrail](/ai-gateway/policies/ai-custom-guardrail/)
    service: "Managed or custom guardrail service"
{% endtable %}
<!--vale on-->

## Limitations

- The AI Semantic Cache, AI Semantic Prompt Guard, AI Semantic Response Guard, and AI RAG Injector Policies store vectors in Redis or PostgreSQL with pgvector.
  The `proxy` record doesn't apply to these connections, because they use the Redis and PostgreSQL protocols instead of HTTP.
  If they must cross a forward proxy, handle it at the network layer.
- The [AI Request Transformer](/ai-gateway/policies/ai-request-transformer/), [AI Response Transformer](/ai-gateway/policies/ai-response-transformer/), and [AI LLM as a Judge](/ai-gateway/policies/ai-llm-as-judge/) Policies don't accept a `proxy` record.
  They keep their existing flat proxy fields: `http_proxy_host`, `http_proxy_port`, `https_proxy_host`, and `https_proxy_port`.
  They don't expose `auth_username`, `auth_password`, `proxy_scheme`, or `https_verify`, so proxy authentication and HTTPS-scheme proxies are unavailable for their traffic.
