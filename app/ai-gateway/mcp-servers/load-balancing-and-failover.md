---
title: "AI MCP Server load balancing and failover"
content_type: reference
layout: reference_with_schema
description: Distribute AI MCP Server traffic across multiple upstream targets and fail over when a target is unavailable.
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
  - /ai-gateway/entities/ai-mcp-server/
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayMCPServer
permalink: /ai-gateway/mcp-servers/load-balancing-and-failover/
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
---

## Load balancing and failover

An AI MCP Server with a single upstream MCP server has a single point of failure.
When the upstream MCP server is slow or its region has an outage, every client of the AI MCP Server is affected.

To avoid this, run the upstream MCP server in more than one place, for example in several regions for latency or data residency, or as a primary with a standby, and define [`config.targets`](#schema-aigateway-mcpserver-config-targets) instead of a single [`config.url`](#schema-aigateway-mcpserver-config-url).
{{site.ai_gateway}} then distributes requests across the targets and stops sending traffic to a target that isn't responding.

Set either `config.url` or `config.targets`. An AI MCP Server can't use both.
AI MCP Servers that use `config.url` continue to work without changes.
Multiple targets apply to replicas of the same backend.
To expose tools from different MCP servers through one endpoint, use [tool aggregation](/ai-gateway/mcp-servers/tool-aggregation/#tool-aggregation-with-upstream-server) instead.

Common reasons to use multiple targets:

<!-- vale off -->
{% table %}
columns:
  - title: Goal
    key: goal
  - title: How to configure it
    key: how
rows:
  - goal: "Spread load across regional replicas"
    how: "Add one target for each replica and use `round-robin`. Give each target a [`weight`](#schema-aigateway-mcpserver-config-targets) that reflects its capacity, for example `100` for a large region and `50` for a smaller one."
  - goal: "Roll out a new version gradually"
    how: "Add the current and the new deployment as targets and give the new one a small weight, such as `90` and `10`. Raise the weight as you gain confidence."
  - goal: "Keep a standby for outages"
    how: "Set `failover: true` on the standby target. It receives traffic only when all regular targets are unavailable."
  - goal: "Send each client to the fastest replica"
    how: "Use `lowest-latency` so {{site.ai_gateway}} sends requests to the target with the lowest response time."
  - goal: "Keep an MCP session on the same replica"
    how: "Use `consistent-hashing` and hash on a header that the client sends on every request, including `initialize`, such as a client or user identifier. Don't hash on `Mcp-Session-Id`."
{% endtable %}
<!-- vale on -->

### Choose an algorithm

The balancer algorithm, set in [`config.balancer.algorithm`](#schema-aigateway-mcpserver-config-balancer), determines which target receives each request.

For a general description of each algorithm and its considerations, see [Load balancing algorithms](/ai-gateway/load-balancing/#load-balancing-algorithms). AI MCP Servers support `round-robin`, `least-connections`, `lowest-latency`, and `consistent-hashing`. The other algorithms described there apply only to AI Models.

<!-- vale off -->
{% table %}
columns:
  - title: Algorithm
    key: algorithm
  - title: Best for
    key: use
rows:
  - algorithm: "`round-robin`"
    use: "Replicas with similar capacity. Requests rotate across the targets, taking each target's `weight` into account."
  - algorithm: "`least-connections`"
    use: "Long-running tool calls and streaming responses, where some requests keep a connection open much longer than others. New requests go to the target with the fewest open connections."
  - algorithm: "`lowest-latency`"
    use: "Replicas in different regions, where the closest or least busy one should serve most traffic."
  - algorithm: "`consistent-hashing`"
    use: "Upstream MCP servers that keep session state in memory. Requests with the same value in the [`hash_on_header`](#schema-aigateway-mcpserver-config-balancer-hash-on-header) header always go to the same target."
{% endtable %}
<!-- vale on -->

### Failover targets

A failover target is a backup that you mark with `failover: true`.
{{site.ai_gateway}} uses failover targets only when every regular target is unavailable.
Failover targets aren't supported with `consistent-hashing`, because that algorithm must keep a given hash value on a fixed target.
At least one target must be a regular target, so you can't mark every target as a failover target.

### Target health

Targets use a fixed health check that you can't customize.
{{site.ai_gateway}} marks a target as unavailable after three failed connection attempts and stops sending traffic to it.
Requests that reach a target before it is marked can fail.
Traffic then goes to the remaining regular targets, or to the failover targets when no regular target is left.

### Supported server modes

Multiple targets work in every [server mode](/ai-gateway/entities/ai-mcp-server/#server-modes) that connects to an upstream: `passthrough-listener`, `conversion-listener`, `conversion-only`, and `upstream-server`.

The `listener` mode doesn't accept targets, because a listener only aggregates tools from other AI MCP Servers and doesn't connect to an upstream itself.
To load balance a `listener` endpoint, add targets to each `upstream-server` or `conversion-only` source that it aggregates.

The upstream behind each target depends on the mode:

- **`passthrough-listener` and `upstream-server`**: each target is a replica of the upstream MCP server.
- **`conversion-listener` and `conversion-only`**: each target is a replica of the REST API that {{site.ai_gateway}} converts into MCP tools.

### Sessions and multiple targets

MCP clients on revisions before `2026-07-28` identify a session with the `Mcp-Session-Id` header.
Clients on the `2026-07-28` revision don't use sessions and send no `Mcp-Session-Id`, so there's no session to pin and the following guidance doesn't apply to them. See [MCP versions](/ai-gateway/entities/ai-mcp-server/#mcp-versions).

In `passthrough-listener` and `upstream-server` modes, session state lives on the upstream MCP server, so the replica that created a session must handle every later request in it.

If your upstream replicas keep session state in memory, use `consistent-hashing` with a `hash_on_header` header that the client sends on every request, including the first `initialize` request, such as a client or user identifier.
Don't hash on `Mcp-Session-Id`.

The `initialize` request doesn't carry a session ID yet, so the balancer sends every new session to the same replica, and the later requests of a session are hashed onto any replica, including one that doesn't hold the session.
[Session affinity](/ai-gateway/entities/ai-model/#schema-aigateway-model-config-balancer-session-affinity) is available only on AI Models, so use consistent hashing to keep a session on one target.

If your upstream replicas share session state or are stateless, any algorithm works.
If you use a failover target instead of `consistent-hashing`, requests in an existing session reach a replica that doesn't hold the session, and clients must start a new session.

In `conversion-listener` mode, {{site.ai_gateway}} manages [session state](/ai-gateway/mcp-servers/traffic-tools-and-sessions/#sessions) and the targets are stateless REST API replicas, so any algorithm works.

### Example

In the following example, a `passthrough-listener` AI MCP Server serves traffic from two regional replicas of an upstream MCP server and keeps a standby in a third region:

{% entity_example %}
type: mcp_server
data:
  display_name: KongAir Flight Search MCP Server
  name: kongair-flight-search-mcp
  type: passthrough-listener
  config:
    targets:
      - address: flight-search-us.internal.kongair.com:443
        weight: 100
      - address: flight-search-eu.internal.kongair.com:443
        weight: 50
      - address: flight-search-standby.internal.kongair.com:443
        failover: true
    balancer:
      algorithm: round-robin
    route:
      paths:
        - /kongair-flight-search
{% endentity_example %}

## Schema

{% entity_schema %}
