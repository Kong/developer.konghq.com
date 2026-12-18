---
title: "AI MCP Server tool aggregation"
content_type: reference
layout: reference_with_schema
description: Aggregate tools from multiple AI MCP Servers into a single MCP endpoint with a listener.
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
  - /ai-gateway/entities/ai-mcp-server/
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayMCPServer
permalink: /ai-gateway/mcp-servers/tool-aggregation/
products:
  - ai-gateway
works_on:
  - on-prem
  - konnect
tools:
  - konnect-api
  - kongctl
tags:
  - ai
  - mcp
min_version:
  ai-gateway: '2.0'
related_resources:
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: Aggregate MCP tools from multiple AI MCP Server entities
    url: /ai-gateway/aggregate-mcp-tools/
---

## Tool aggregation with upstream-server

You can use a `listener` AI MCP Server to pull tools from multiple `upstream-server` AI MCP Servers and expose them through a single endpoint. The listener discovers and aggregates tools based on entries in its `sources` field, so clients see one unified tool catalog while your services remain independent.

### How aggregation works

1. **Sources connect upstreams to listeners**: Set the listener's top-level [`sources`](#schema-aigateway-mcpserver-sources) field to the immutable `name` of each `upstream-server` (or `conversion-only`) AI MCP Server whose tools it should expose (for example, `sources: [weather-service, catalog-service]`). Every AI MCP Server named in `sources` gets pulled into the aggregation.

   A `conversion-only` source must set `config.route` and define its tool paths without a leading `/`. For more information, see [Tool paths in conversion-only servers](/ai-gateway/mcp-servers/traffic-tools-and-sessions/#tool-paths-in-conversion-only-servers).

2. **Tool discovery**: When an MCP client calls `tools/list`, the listener fetches tool lists from every matching upstream. If an upstream requires authentication, configure [`config.server.tools_list_auth`](#schema-aigateway-mcpserver-config-server-tools-list-auth) with OAuth2 credentials so the listener can fetch its tools.

3. **Tool caching**: Each `upstream-server` caches its tool list for the duration specified by [`config.tools_cache_ttl_seconds`](#schema-aigateway-mcpserver-config-tools-cache-ttl-seconds). Set to `0` to fetch fresh on every client request.

4. **Tool name disambiguation**: If two upstreams expose tools with the same name, the listener prepends the service name to avoid collisions (for example, `weather-service/get-forecast`). Disable this with [`config.server.preserve_upstream_tool_names`](#schema-aigateway-mcpserver-config-server-preserve-upstream-tool-names): true if you're sure names won't collide.

5. **Tool invocation**: When a client calls a tool, the listener routes the request to whichever upstream registered it. From the client's perspective, it's one call to one URL.

<!-- vale off -->
{% mermaid %}
sequenceDiagram
    participant Agent as AI Agent
    participant Kong as {{site.ai_gateway}}
    participant Listener as AI MCP Server
    participant Upstreams as Upstreams<br/>(sources: weather-service, catalog-service)

    note over Agent,Upstreams: Phase 1: Token Validation
    Agent->>Kong: Bearer token
    Kong->>Kong: Validate & exchange token
    Kong->>Listener: Pass request

    note over Agent,Upstreams: Phase 2: Tools List Aggregation
    Agent->>Kong: tools/list
    Kong->>Listener: tools/list
    Listener->>Upstreams: Query all matching upstreams
    Upstreams-->>Listener: Tool lists
    Listener-->>Kong: Merged list
    Kong-->>Agent: Aggregated tools

    note over Agent,Upstreams: Phase 3: Tool Call Routing
    Agent->>Kong: tools/call (tool name)
    Kong->>Listener: Route to upstream
    Listener->>Upstreams: Forward call
    Upstreams-->>Listener: Result
    Listener-->>Kong: Result
    Kong-->>Agent: Tool response
{% endmermaid %}
<!-- vale on -->

> _Figure 1_: This diagram shows how {{site.ai_gateway}} handles requests from an AI agent. It validates the agent's credentials, collects tool definitions from multiple services, and forwards tool calls to the correct upstream.

### Tool-list authentication

By default, the AI MCP Server in `listener` mode connects to upstreams without credentials. If an upstream MCP server requires authentication, configure [`config.server.tools_list_auth`](#schema-aigateway-mcpserver-config-server-tools-list-auth) on the `upstream-server`.

The credential is used only when fetching the upstream's tool list, not for agent requests. Different upstreams can use different credentials, managed centrally by {{site.ai_gateway}}.

This is distinct from [`config.upstream.auth`](/ai-gateway/mcp-servers/upstream-authentication-and-tls/#upstream-authentication), which authenticates the actual tool-call requests forwarded to the upstream service.

<!-- vale off -->
{% table %}
columns:
  - title: Use case
    key: usecase
  - title: Type
    key: type
  - title: Configuration
    key: config
rows:
  - usecase: Your upstream requires a service-to-service OAuth2 token from an identity provider.
    type: "`credentials`"
    config: |
      `token_endpoint`, `client_id`, and `client_secret`. {{site.ai_gateway}} exchanges them for
      a bearer token, caches it, and refreshes it on expiry.
  - usecase: Your upstream validates JWTs directly, without a token exchange step.
    type: "`jwt`"
    config: A pre-signed JWT. {{site.ai_gateway}} presents it as-is when fetching the tool list.
{% endtable %}
<!-- vale on -->

### Per-caller upstream credentials

An `upstream-server` can use [Token Vault](/ai-gateway/mcp-servers/upstream-authentication-and-tls/#token-vault) to authenticate to its upstream, and each one can use a different Token Vault provider.

A caller who hasn't enrolled with an upstream's provider sees that upstream's virtual `authenticate` and `check_authentication_status` tools, prefixed with the upstream's name (for example, `catalog-service/authenticate`), in place of its real tools. Tools from upstreams the caller is enrolled with are served normally.

### Header forwarding

When your upstream services need to enforce their own access controls or apply client-specific logic based on identity, enable [`config.server.forward_client_headers`](#schema-aigateway-mcpserver-config-server-forward-client-headers) on the `listener` or `upstream-server`. This setting passes the original client's headers (authentication tokens, context) so upstreams see the actual client, not just the listener.

## Schema

{% entity_schema %}
