---
title: "AI MCP Server traffic, tools, and sessions"
content_type: reference
layout: reference_with_schema
description: How MCP traffic flows through an AI MCP Server, how tools map to upstream endpoints, and how sessions and the MCP endpoint handshake work.
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
  - /ai-gateway/entities/ai-mcp-server/
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayMCPServer
permalink: /ai-gateway/mcp-servers/traffic-tools-and-sessions/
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
  - text: MCP version support
    url: /ai-gateway/mcp-version-support/
  - text: Map a RESTful API to MCP tools
    url: /ai-gateway/map-api-to-mcp-tools/
---

## How MCP traffic flows

For `conversion-listener`, `conversion-only`, and `listener` modes, the runtime converts MCP requests into HTTP calls and wraps the responses back in MCP format:

1. Accepts an MCP request from a client.
1. Parses the MCP tool call and matches it to a tool definition.
1. Converts the call into a standard HTTP request.
1. Sends the request to the upstream service.
1. Wraps the HTTP response in MCP format and returns it to the client.

For `passthrough-listener` mode, the runtime proxies MCP traffic directly to the upstream MCP server without conversion.

<!-- vale off -->
{% mermaid %}
sequenceDiagram
    participant Client as MCP Client
    participant Gateway as {{site.ai_gateway}}<br>(MCP Server)
    participant Upstream as Upstream Service

    Client->>Gateway: MCP request (tool invocation)
    activate Gateway
    Gateway->>Gateway: Parse MCP payload
    Gateway->>Gateway: Map to HTTP endpoint
    Gateway->>Upstream: HTTP request
    deactivate Gateway
    activate Upstream
    Upstream-->>Gateway: HTTP response
    deactivate Upstream
    activate Gateway
    Gateway->>Gateway: Convert to MCP format
    Gateway-->>Client: MCP response
    deactivate Gateway
{% endmermaid %}
<!-- vale on -->

{:.info}
> Pings from MCP clients are included in the total request count for an {{site.ai_gateway}}
> instance, in addition to requests made to the MCP server itself.

### Tool paths in conversion-only servers

A `listener` AI MCP Server runs each tool call of a `conversion-only` source through the Kong router, at the route of the `conversion-only` server plus the tool `path`. When a listener serves a `conversion-only` server:

- Set [`config.route`](#schema-aigateway-mcpserver-config-route) on the `conversion-only` server. Without it, the data plane can't compile the configuration and stops syncing.
- Write each tool [`path`](#schema-aigateway-mcpserver-tools-path) without a leading `/`, for example `status/{requestId}`.

  The listener uses a path that starts with `/` as it is, so unless it matches a route, `tools/call` returns `isError: true` with `HTTP call failed with status 404: no Route matched`, even though `tools/list` looks correct.

For an example, see [Aggregate MCP tools](/ai-gateway/aggregate-mcp-tools/).

### Forward proxy support

{% include md/ai-gateway/v2/forward-proxy.md %}

## Tools

A [tool](#schema-aigateway-mcpserver-tools) maps an MCP tool name to an upstream HTTP endpoint. Each tool needs at minimum a description and an HTTP method. The runtime extracts the host, path, headers, and query from the route configuration, so most tool entries don't need to specify them. Override these on the tool entry only when the route doesn't match the upstream endpoint exactly.

For richer mapping, supply [`request_body`](#schema-aigateway-mcpserver-tools-request-body), [`responses`](#schema-aigateway-mcpserver-tools-responses), and [`parameters`](#schema-aigateway-mcpserver-tools-parameters) specifications in OpenAPI JSON format. The runtime uses them to validate calls and shape upstream HTTP requests.

Tools can also carry MCP-spec [`annotations`](#schema-aigateway-mcpserver-tools-annotations) that hint at tool behavior to clients (for example, whether a tool is read-only, idempotent, or destructive). Annotations don't change runtime behavior; they help clients decide whether to surface a tool, confirm before invocation, or treat it as safe to retry.

[Per-tool ACLs](#schema-aigateway-mcpserver-tools-access) override the MCP Server's [default tool ACLs](#schema-aigateway-mcpserver-access-default-tool-acls). For more information, see [ACL tool control](/ai-gateway/mcp-servers/access-control/#acl-tool-control).

## Sessions

Some MCP clients need to maintain state across multiple tool calls such as authentication tokens, conversation context, or request IDs. {{site.ai_gateway}} can manage session state for you in `listener` and `conversion-listener` modes, storing it either encrypted on the client or in Redis.

Configure session storage through [`config.server.session`](#schema-aigateway-mcpserver-config-server-session). The `passthrough-listener` mode doesn't manage sessions because state lives entirely on the upstream MCP server.

There are two session strategies:

1. **Client.** Session state is encrypted into the MCP session ID assigned to the client. Requires `secrets` which are encryption keys; the first entry is used for encryption, all entries are used for decryption to support key rotation.
1. **Redis.** Session state is stored in Redis. Configure connection details and authentication in [`config.server.session.redis`](#schema-aigateway-mcpserver-config-server-session-redis).

{% include_cached md/ai-gateway/v2/redis-cloud-auth.md tier='enterprise' %}

Configure how long sessions persist using [`session_ttl`](#schema-aigateway-mcpserver-config-server-session-session-ttl) (default 24 hours) to match your application's needs. If your upstream server already manages state internally, disable {{site.ai_gateway}}'s session management by setting `managed: false`.

{:.info}
> Secrets used in session encryption can be referenced from an [AI Vault](/ai-gateway/entities/ai-vault/).

<!-- FOT ENG REVIEW: confirm how config.server.session interacts with 2026-07-28 clients, which carry no Mcp-Session-Id on the wire, before expanding this note further. -->
{:.warning}
> `config.server.session` manages {{site.ai_gateway}}-level session state and is independent of the MCP's own session mechanism, which `2026-07-28` removes entirely. A `2026-07-28` client carries no `Mcp-Session-Id` on the wire; see [MCP versions](/ai-gateway/entities/ai-mcp-server/#mcp-versions).

## Connecting to the MCP endpoint

An MCP client such as [Claude Desktop](https://claude.ai/download), Cursor, or [ChatWise](https://chatwise.app/) handles the following details automatically. They matter when testing an AI MCP Server directly, for example with `curl`, or when building a custom MCP client.

**Streamable HTTP handshake**. {{site.ai_gateway}} implements the MCP [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports#streamable-http). A spec-compliant client on `2025-03-26`, `2025-06-18`, or `2025-11-25` performs this sequence before calling tools:

1. Send an `initialize` request to the route configured on [`config.route.paths`](#schema-aigateway-mcpserver-config-route-paths). The response includes an `Mcp-Session-Id` header.
1. Send a `notifications/initialized` notification to the same route.
1. Carry the `Mcp-Session-Id` header on subsequent `tools/list` and `tools/call` requests.

{:.info}
> **`2026-07-28` clients skip the handshake.** There's no `initialize` exchange and no `Mcp-Session-Id`: the client declares its revision on every request through the `MCP-Protocol-Version` header, reconfirmed from `_meta`, and an inbound `Mcp-Session-Id` header is ignored. `server/discover` replaces `initialize` as the way a client fetches server capabilities. See [MCP versions](/ai-gateway/entities/ai-mcp-server/#mcp-versions).

{:.success}
> **Tool argument naming**.
>
>Tools generated from [`parameters`](#schema-aigateway-mcpserver-tools-parameters) (`conversion-listener`, `conversion-only`) rename `query`, `path`, `header`, and `cookie` args to `{in}_{name}`: `query: q` becomes `query_q`.
> Bodies collapse into a single `body` property. Check `tools/list` before calling `tools/call`.

## Schema

{% entity_schema %}
