---
title: AI MCP Servers
content_type: reference
entities:
  - ai-mcp-server
products:
  - ai-gateway
min_version:
  ai-gateway: '2.0'
permalink: /ai-gateway/entities/ai-mcp-server/
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
description: AI MCP Server entity used by {{site.ai_gateway}} to expose tools and proxy MCP traffic.
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayMCPServer
works_on:
  - on-prem
  - konnect
tools:
  - konnect-api
  - kongctl
related_resources:
  - text: About {{site.ai_gateway}}
    url: /ai-gateway/
  - text: "{{site.ai_gateway}} entities"
    url: /ai-gateway/entities/
  - text: AI Policy entity
    url: /ai-gateway/entities/ai-policy/
  - text: AI Auth Strategy entity
    url: /ai-gateway/entities/ai-auth-strategy/
  - text: Authenticate to a GitHub MCP server with Token Vault and Okta
    url: /ai-gateway/use-token-vault-with-github-mcp-server/
  - text: OpenID Connect authentication with {{site.ai_gateway}} 2.0
    url: /ai-gateway/openid-connect/
  - text: AI Consumer Group entity
    url: /ai-gateway/entities/ai-consumer-group/
  - text: Kong MCP traffic gateway
    url: /mcp/
  - text: MCP version support
    url: /ai-gateway/mcp-version-support/
  - text: AI MCP Sanitizer Policy
    url: /ai-gateway/policies/ai-mcp-sanitizer/
  - text: Model Context Protocol specification
    url: https://modelcontextprotocol.io/
  - text: Map a RESTful API to MCP tools
    url: /ai-gateway/map-api-to-mcp-tools/
  - text: Aggregate MCP tools from multiple AI MCP Server entities
    url: /ai-gateway/aggregate-mcp-tools/
  - text: Catalog MCP servers
    url: /catalog/mcp-servers/
  - text: AI Management roles and permissions
    url: /ai-management/roles-and-permissions/
faqs:
  - q: What happens if a client requests an unsupported protocol revision?
    a: |
      For `2026-07-28` clients, {{site.ai_gateway}} returns `HTTP 400` with the JSON-RPC error code
      `-32022`, listing the revisions the server accepts. This check only applies to `2026-07-28`
      requests; earlier revisions have no equivalent rejection.

  - q: What's the difference between the server types?
    a: |
      `passthrough-listener` proxies MCP traffic to an upstream MCP server without converting tools.
      `conversion-listener` converts a RESTful API into MCP tools and accepts MCP requests on one route path. `conversion-only` converts a RESTful API into MCP tools that a `listener` AI MCP Server
      aggregates by name through its `sources` field, but doesn't accept incoming MCP traffic itself. `listener` aggregates tools from one or more
      `conversion-only` or `upstream-server` AI MCP Servers into a single MCP endpoint. `upstream-server` registers a real
      MCP server into an aggregation pool, dynamically fetching its tools for a `listener` to aggregate.

  - q: Can the same AI Consumer's identity gate access to specific tools?
    a: |
      Yes. Set [`access.default_tool_acls`](#schema-aigateway-mcpserver-access-default-tool-acls) on the AI MCP Server with `allow` and `deny` lists, and override per
      tool through [`tools[].access.acls`](#schema-aigateway-mcpserver-tools-access). A per-tool ACL replaces the default for that tool, it doesn't
      merge.

  - q: How do OAuth-based ACLs differ from AI Consumer-based ACLs?
    a: |
      Set [`access.acl_attribute_type`](#schema-aigateway-mcpserver-access-acl-attribute-type) to `oauth_access_token` and provide [`access.access_token_claim_field`](#schema-aigateway-mcpserver-access-access-token-claim-field) (a jq
      filter, for example `.user.email`). ACLs then evaluate against the claim value extracted from
      the OAuth access token instead of the resolved AI Consumer identity. If [`access.metadata`](#schema-aigateway-mcpserver-access-metadata)
      is also set, {{site.ai_gateway}} generates an [AI MCP OAuth2 Policy](/ai-gateway/policies/ai-mcp-oauth2/)
      configuration for this server's route instead of a plain auth-strategy check. See
      [Protected resource metadata](/ai-gateway/mcp-servers/access-control/#protected-resource-metadata).

  - q: What error code do denied requests return?
    a: |
      `HTTP 403 Forbidden`. Earlier {{site.ai_gateway}} versions returned the JSON-RPC error code
      `INVALID_PARAMS -32602`; from {{site.ai_gateway}} 3.14 onward, denials follow the
      [MCP 2025-11-25 authorization specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization#error-handling).

  - q: How do I authenticate requests to an AI MCP Server?
    a: |
      Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) by name or ID in the AI MCP
      Server's [`access.auth_strategies`](#schema-aigateway-mcpserver-access) array, the same
      way you would for an [AI Model](/ai-gateway/entities/ai-model/#access-control) or
      [AI Agent](/ai-gateway/entities/ai-agent/#access-control). This is supported for `conversion-listener`,
      `listener`, and `passthrough-listener` modes. An AI MCP Server accepts up to one AI Auth Strategy
      reference. The AI MCP Server has its own top-level authentication mechanism, so attaching an
      authentication AI Policy directly to its `policies` field isn't supported.

  - q: Can {{site.ai_gateway}} call an Entra ID-protected upstream MCP server as the end user?
    a: |
      Yes. Configure the OpenID Connect [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) referenced in
      [`access.auth_strategies`](#schema-aigateway-mcpserver-access) to use Entra ID's On-Behalf-Of flow.
      {{site.ai_gateway}} exchanges the caller's Entra ID token for one scoped to the upstream MCP server's
      application and forwards that token instead, so the upstream authorizes the end user rather than a shared
      service identity. This is separate from [`config.upstream.auth`](#schema-aigateway-mcpserver-config-upstream),
      which authenticates {{site.ai_gateway}} itself. See
      [Microsoft Entra ID On-Behalf-Of flow](/ai-gateway/openid-connect/#microsoft-entra-id-on-behalf-of-flow).

  - q: Can I attach a rate-limiting policy to an AI MCP Server?
    a: |
      Yes. Policy configuration such as rate limiting, logging, or request/response transformation goes through
      the [AI Policy entity](/ai-gateway/entities/ai-policy/). Attach Policies to the AI MCP Server through its
      [`policies`](#schema-aigateway-mcpserver-policies) field.

  - q: How do I authenticate to an upstream service that requires AWS IAM (SigV4) signing?
    a: |
      Configure [`config.upstream.auth`](#schema-aigateway-mcpserver-config-upstream) with `type: aws`. {{site.ai_gateway}}
      signs each proxied request using static IAM credentials, environment auto-detection, or an assumed role. This
      is separate from [`access.auth_strategies`](#schema-aigateway-mcpserver-access), which authenticates inbound
      clients, and from [`config.server.tools_list_auth`](#schema-aigateway-mcpserver-config-server-tools-list-auth),
      which only authenticates the one-time fetch of an `upstream-server`'s tool list. See
      [Upstream authentication](/ai-gateway/mcp-servers/upstream-authentication-and-tls/#upstream-authentication).

  - q: How do I give each caller their own credential for an upstream service?
    a: |
      Configure [`config.upstream.auth`](#schema-aigateway-mcpserver-config-upstream) with `type: token_vault`.
      {{site.ai_gateway}} exchanges a short-lived upstream credential for each caller through Token Vault.
      A caller must enroll with the Token Vault provider before it can reach the upstream's real tools.
      See [Token Vault](/ai-gateway/mcp-servers/upstream-authentication-and-tls/#token-vault).
  - q: How do I connect to an upstream that requires mTLS or serves a certificate from a private CA?
    a: |
      Set [`config.certificates`](#schema-aigateway-mcpserver-config-certificates) for mTLS, or [`config.ca_certificates`](#schema-aigateway-mcpserver-config-ca-certificates) for a private CA.
      See [Upstream TLS](/ai-gateway/mcp-servers/upstream-authentication-and-tls/#upstream-tls).

  - q: Can I create an AI MCP Server without the Admin role?
    a: |
      No, creating an AI MCP Server requires the [Admin role](/konnect-platform/teams-and-roles/#ai-gateways) on the {{site.ai_gateway}}. 
      However, you can request one in the {{site.konnect_short_name}} UI by clicking **Request an MCP server**.
      Pick a server from the library, or click **Request a server that isn't listed** and enter the URL of a remote MCP server.
      You don't need credentials for the server. You can also explain what the platform team needs to evaluate the request in the **Why you need it** field.
---

## What is an AI MCP Server?

Create an AI MCP Server to connect AI applications such as [Claude](https://claude.ai/), [Cursor](https://cursor.com/), or [Insomnia](/insomnia/) to your APIs and tools through the standardized [Model Context Protocol](https://modelcontextprotocol.io/). An AI MCP Server acts as a bridge between MCP-compatible clients and your backend systems, allowing you to expose existing APIs as discoverable tools without building custom integrations for each AI client.

Because MCP endpoints run directly on {{site.ai_gateway}}, you don't need to host and scale MCP infrastructure separately. The same authentication, rate limiting, and observability policies you apply to traditional API traffic automatically cover MCP traffic, giving you consistent governance across both HTTP and MCP clients.

{:.warning}
> **Note:** MCP traffic is API-level traffic, not LLM request/response flows. Authenticate MCP traffic through an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) referenced in [`access.auth_strategies`](#schema-aigateway-mcpserver-access), the same as AI Models and AI Agents. Standard API-level policies (rate limiting, logging) still apply to MCP traffic through the [`policies`](#schema-aigateway-mcpserver-policies) field. AI Policies that operate on LLM prompt/response flows, for example, prompt guards or model routing, won't apply here.

## MCP versions

{% include md/ai-gateway/v2/mcp-versions.md %}

For more information, see [MCP version support](/ai-gateway/mcp-version-support/).

### Configure protocol-revision behavior

The following `config.server` fields control protocol-revision behavior:

<!-- vale off -->
{% table %}
columns:
  - title: Field
    key: field
  - title: Modes
    key: modes
  - title: Description
    key: description
rows:
  - field: "[`allowed_versions`](#schema-aigateway-mcpserver-config-server-allowed-versions)"
    modes: "`listener`, `conversion-listener`"
    description: |
      Narrows the protocol revisions this server accepts.
      * When unset, the server accepts every revision {{site.ai_gateway}} implements. 
      * When set, `server/discover` advertises exactly this list, and a `2026-07-28` client declaring a different revision is rejected with `HTTP 400` and JSON-RPC error `-32022`. 
      
      This is not available on `passthrough-listener`, which keeps the base server configuration.
  - field: "[`cache.tools_list`](#schema-aigateway-mcpserver-config-server-cache-tools-list) and [`cache.discover`](#schema-aigateway-mcpserver-config-server-cache-discover)"
    modes: "`listener`, `conversion-listener`"
    description: |
      Caches hints (`ttl_ms` and `cache_scope`) that {{site.ai_gateway}} emits on the `tools/list` and `server/discover` responses it serves. 
      
      `cache_scope: public` is rejected when [`access.default_tool_acls`](#schema-aigateway-mcpserver-access-default-tool-acls) or a tool's own [`access.acls`](#schema-aigateway-mcpserver-tools-access) filters the tool list per subject. Only clients on a revision that defines cache hints (`2026-07-28`) receive them.
  - field: "[`upstream_protocol_version`](#schema-aigateway-mcpserver-config-server-upstream-protocol-version)"
    modes: "`upstream-server`"
    description: |
      Pins the protocol revision {{site.ai_gateway}} speaks to the upstream MCP server. 
      
      * When unset, {{site.ai_gateway}} negotiates a revision through an `initialize` handshake, which is the default. 
      * When set to a fixed revision, {{site.ai_gateway}} reaches an upstream that answers no handshake and mints no session.
{% endtable %}
<!-- vale on -->

## Manage AI MCP Servers

AI MCP Servers can be created and managed through the:

* {{site.konnect_short_name}} UI
* {{site.ai_gateway}} API: `/v1/ai-gateways/{aiGatewayId}/mcp-servers`
* [kongctl](/kongctl/)

{% include md/ai-gateway/v2/view-declarative-config.md entity="AI MCP Server" %}

For configuration examples and step-by-step setup instructions, see [Set up an AI MCP Server](#set-up-an-ai-mcp-server).

What you can do with AI MCP Servers in {{site.konnect_short_name}} depends on your [AI Management role](/ai-management/roles-and-permissions/#mcp-servers):

* Org Admins create, edit, and delete AI MCP Servers.
* Team Managers and Individual Users can view AI MCP Servers and their tools, and request new ones with **Request an MCP server**. On an AI MCP Server's page, the **Connect** section has an example request. To call the AI MCP Server with your own key, see [Use a virtual key](/ai-access-management/virtual-keys/#use-a-virtual-key).
* When [access rules](/ai-gateway/policies/access-policy-engine/) deny a Team Manager or Individual User an AI MCP Server, the **MCP Servers** page shows a lock icon next to it, and the user can [request access](/ai-management/roles-and-permissions/#request-access-to-an-ai-model-or-ai-mcp-server).

After you've created an MCP server, you can [add it to {{site.konnect_catalog}}](/catalog/mcp-servers/).
{{site.konnect_catalog}} gives you a single place to see every MCP server across your organization, so you don't have to track each one down in a separate tool to know what it does or how to connect to it.
You can also use {{site.konnect_catalog}} to identify MCP servers that aren't yet protected by {{site.ai_gateway}}.

## AI MCP Server governance

Attach [AI Policies](/ai-gateway/entities/ai-policy/) to AI MCP Servers to enforce rate limits, request/response transformation, logging, and OAuth-based ACL gating. Add them to the [`policies`](#schema-aigateway-mcpserver-policies) field by name or ID. AI Policies run on all MCP traffic through the server, before tool invocation and after ACL checks. Multiple AI Policies can attach to one AI MCP Server, and each runs independently in the request lifecycle.

Authenticating AI Consumers isn't handled through the `policies` field; reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) in [`access.auth_strategies`](#schema-aigateway-mcpserver-access) instead. See [Access control](/ai-gateway/mcp-servers/access-control/#access-control).

You can also attach AI Policies at the [AI Consumer](/ai-gateway/entities/ai-consumer/) level for per-client enforcement.

Attach [AI Policies](/ai-gateway/entities/ai-policy/) to your AI MCP Server for common governance scenarios:

<!-- vale off -->
{% table %}
columns:
  - title: Use case
    key: use_case
  - title: Policy
    key: example
rows:
  - use_case: "Secure MCP endpoints with AI Consumer identity or OAuth tokens"
    example: "Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) (`key-auth` or `openid-connect`) in [`access.auth_strategies`](#schema-aigateway-mcpserver-access). Advertise [protected resource metadata](/ai-gateway/mcp-servers/access-control/#protected-resource-metadata) through `access.metadata` so MCP clients can discover the authorization server."
  - use_case: "Rate limiting"
    example: "Set [`rate_limiting`](#rate-limiting) to cap requests per MCP method or tool.
      Use [Rate Limiting](/ai-gateway/policies/rate-limiting/) or [Rate Limiting Advanced](/ai-gateway/policies/rate-limiting-advanced/) Policy to control MCP request volume per AI Consumer or AI Consumer Group."
  - use_case: "Track all MCP traffic and ACL decisions."
    example: "Enable request and response logging through [AI logging Policies](/ai-gateway/policies/?category=logging) and audit trails."
  - use_case: "Protect sensitive data in tool calls"
    example: "Use the [AI MCP Sanitizer](/ai-gateway/policies/ai-mcp-sanitizer/) Policy (tech preview) to redact PII in `tools/call` arguments and results. Targeting results [changes how some server types stream](/ai-gateway/policies/ai-mcp-sanitizer/#streaming-and-performance-trade-offs)."
  - use_case: "Traffic control"
    example: "Apply [Request Transformer](/ai-gateway/policies/request-transformer/) or [Response Transformer](/ai-gateway/policies/response-transformer/) Policy to modify MCP payloads, or use [ACLs](/ai-gateway/mcp-servers/access-control/#acl-tool-control) for fine-grained tool access."
{% endtable %}
<!-- vale on -->

## Server modes

{{site.ai_gateway}} supports five server modes for different integration patterns: exposing REST APIs as discoverable MCP tools, proxying requests to existing MCP servers with added authentication and observability, or aggregating tools from multiple sources into a single endpoint. Select the mode that fits your use case using the [`type`](#schema-aigateway-mcpserver-type) field. Regardless of mode, {{site.ai_gateway}} generates [MCP observability metrics](/ai-gateway/monitor-ai-llm-metrics/#mcp-traffic-metrics) for all traffic through the server.

<!-- vale off -->
{% table %}
columns:
  - title: Use case
    key: usecase
  - title: Integration pattern
    key: pattern
  - title: Description
    key: description
  - title: Mode
    key: mode
rows:
  - usecase: |
      You already operate an MCP server and want {{site.ai_gateway}} to act as an authenticated,
      observable entrypoint. Common for third-party or internally hosted MCP services exposed
      through {{site.ai_gateway}}.
    pattern: Existing MCP server
    description: |
      Listens for incoming MCP requests and proxies them to an upstream MCP server without
      converting tools.
    mode: "`passthrough-listener`"
  - usecase: |
      Make an existing REST API available to MCP clients directly through {{site.ai_gateway}}.
      Common for services that both define and handle their own tools.
    pattern: Generate from REST API
    description: |
      Converts RESTful API paths into MCP tools and accepts incoming MCP requests on the route
      path. Tools are defined directly on the MCP Server and an optional server block applies.
      Supports session identifiers set by authentication services for cookie-based
      authentication.
    mode: "`conversion-listener`"
  - usecase: |
      Define reusable tool specifications without serving them yourself. Suitable for teams that
      maintain a shared library of tool definitions for one or more `listener` MCP Servers.
      Good for APIs you don't own or can't modify.
    pattern: Generate from REST API and feeds aggregate
    description: |
      Converts RESTful API paths into MCP tools but does not accept incoming MCP requests.
      Since a `conversion-only` AI MCP Server has no `config.server` block, a `listener` AI MCP Server
      references it directly by its immutable `name` in the listener's
      [`sources`](#schema-aigateway-mcpserver-sources) field. This mode must be used together with one or
      more AI MCP Servers configured with `listener` mode. Set [`config.route`](#schema-aigateway-mcpserver-config-route)
      and use relative tool paths. See [Tool paths in conversion-only servers](/ai-gateway/mcp-servers/traffic-tools-and-sessions/#tool-paths-in-conversion-only-servers) for more information.
    mode: "`conversion-only`"
  - usecase: |
      A single MCP endpoint that aggregates tools from multiple `conversion-only` or
      `upstream-server` MCP Servers. Typical in multi-service or multi-team environments that
      expose a unified MCP interface. One `listener` per aggregated endpoint.
    pattern: Aggregate
    description: |
      Similar to `conversion-listener`, but binds tools from one or more `conversion-only` or
      `upstream-server` MCP Servers instead of defining its own. List the immutable `name` of each
      source MCP Server in the listener's [`sources`](#schema-aigateway-mcpserver-sources) field.
      Merges all matching tools into one list and routes each tool call to the correct backend.
      A `conversion-only` source must set `config.route` and use relative tool paths. See
      [Tool paths in conversion-only servers](/ai-gateway/mcp-servers/traffic-tools-and-sessions/#tool-paths-in-conversion-only-servers).
    mode: "`listener`"
  - usecase: |
      Expose an existing upstream MCP server's tools alongside others through a single `listener`
      endpoint. The listener aggregates every AI MCP Server listed in its `sources` field, so
      adding a new upstream is just adding its name to that list.
    pattern: Existing MCP server and feeds aggregate
    description: |
      Registers a real MCP server into an aggregation pool and tells the `listener` MCP Server
      "this backend has tools, go fetch them." Dynamically fetches and caches its tool list, then
      pairs with a `listener` MCP Server that lists its `name` in
      [`sources`](#schema-aigateway-mcpserver-sources). Supports optional OAuth2 authentication to
      fetch tool lists from the upstream. This mode must be used together with one or more AI MCP
      Servers configured with `listener` mode.
    mode: "`upstream-server`"
{% endtable %}
<!-- vale on -->

In the {{site.konnect_short_name}} UI, the **New** dropdown menu on the **MCP Servers** page has two options:

* **MCP server** creates a server that clients connect to. Its **Connection** sets the mode: **Passthrough** for `passthrough-listener`, **Interface** for `listener`, and **From API** for `conversion-listener`.
* **Tool source** creates a server that provides tools to an **Interface** server. Its **Source** sets the mode: **MCP server** for `upstream-server`, and **API** for `conversion-only`.

When you create a **Passthrough** server or an **MCP server** tool source, you can click **Browse library** next to the **Upstream URL** field to connect a third-party MCP server.
{{site.konnect_short_name}} fills in the display name and the upstream URL, and you can change both afterwards.

{:.info}
> `allowed_versions` and `cache` only apply to `listener` and `conversion-listener` modes. `passthrough-listener` keeps the base server configuration and doesn't accept either field; `upstream-server` instead accepts `upstream_protocol_version`. See [MCP versions](#mcp-versions).

## Explore AI MCP Server topics

The following pages cover specific areas of AI MCP Server configuration in more detail.

{% html_tag type="div" css_classes="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" %}
{% icon_card icon="server.svg" title="Traffic, tools, and sessions" cta_url="/ai-gateway/mcp-servers/traffic-tools-and-sessions/" %}
{% icon_card icon="network.svg" title="Tool aggregation" cta_url="/ai-gateway/mcp-servers/tool-aggregation/" %}
{% icon_card icon="lock.svg" title="Access control" cta_url="/ai-gateway/mcp-servers/access-control/" %}
{% icon_card icon="key.svg" title="Upstream authentication and TLS" cta_url="/ai-gateway/mcp-servers/upstream-authentication-and-tls/" %}
{% icon_card icon="load-balance.svg" title="Load balancing and failover" cta_url="/ai-gateway/mcp-servers/load-balancing-and-failover/" %}
{% endhtml_tag %}

## Rate limiting

The AI MCP Server [`rate_limiting`](#schema-aigateway-mcpserver-rate-limiting) field caps how many requests the server accepts for a specific MCP method or [tool](/ai-gateway/mcp-servers/traffic-tools-and-sessions/#tools).
For example, you can limit a tool to a set number of requests per second and per day, or limit all `tools/call` requests per minute so a retrying agent can't call tools thousands of times.

{:.warning}
> The `rate_limiting` field is supported only in `conversion-listener` and `passthrough-listener` modes.
> Other [server modes](#server-modes) reject it.

Each limit follows these rules:

- It targets either an MCP method or a tool name, not both.
- Each combination of target and window can appear only once.
- You can set several windows for the same target, for example per second and per day.

If a limit breaks any of these rules, the {{site.konnect_short_name}} API rejects the AI MCP Server configuration with a `400` error that points to the invalid entry, for example `rate_limiting.limits[1]`.

A request counts against every limit it matches.
For example, a `tools/call` request for a tool counts against both a `tools/call` limit and a limit on that tool.

Each {{site.ai_gateway}} data plane node keeps its own counters and enforces the limits independently.

When an MCP client's request exceeds a limit, the AI MCP Server rejects it with an HTTP `429` status and a JSON-RPC error with code `-32023`.

The following example limits a tool per second and per day, and limits all `tools/call` requests per minute:

{% entity_example %}
type: mcp_server
data:
  display_name: KongAir Flight Search MCP Server
  name: kongair-flight-search-mcp
  type: passthrough-listener
  config:
    url: https://flight-search.internal.kongair.com
    route:
      paths:
        - /kongair-flight-search
  rate_limiting:
    limits:
      - tool: search_flights
        limit: 10
        window_size: 1
      - tool: search_flights
        limit: 1000
        window_size: 86400
      - method: tools/call
        limit: 100
        window_size: 60
{% endentity_example %}

{:.info}
> `rate_limiting` applies to all requests that reach the AI MCP Server, regardless of the client.
> To limit requests per AI Consumer or AI Consumer Group, attach a [Rate Limiting](/ai-gateway/policies/rate-limiting/) or [Rate Limiting Advanced](/ai-gateway/policies/rate-limiting-advanced/) Policy.

## Logging and audits

To monitor and troubleshoot MCP traffic, enable logging and audit trails through [`config.logging`](#schema-aigateway-mcpserver-config-logging). You can capture per-request statistics for metrics, full request and response payloads for debugging, and [audit entries](/ai-gateway/ai-audit-log-reference/#ai-mcp-logs) for every ACL decision.

Payload logging may expose sensitive data. Enable it only when debugging and be careful with retention.

[AI MCP Server analytics](/ai-gateway/monitor-ai-llm-metrics/#mcp-traffic-metrics) display in {{site.konnect_short_name}} [Explorer](https://cloud.konghq.com/analytics/explorer) and [Dashboards](https://cloud.konghq.com/analytics/dashboards) alongside other {{site.ai_gateway}} traffic, and export through [OpenTelemetry](/ai-gateway/policies/opentelemetry/reference/).

## Scope of support

The AI MCP Server runtime supports MCP operations and upstream interactions, while certain advanced features and non-HTTP protocols are not supported. The following table summarizes what is supported and what is outside the supported scope.

<!-- vale off -->
{% feature_table %}
item_title: Features
columns:
  - title: Description
    key: description
  - title: Supported
    key: supported

features:
  - title: "Protocol"
    description: Handling latest streamable HTTP with HTTP and HTTPS upstreams
    supported: true
  - title: "OpenAPI operations"
    description: Mapping MCP calls to upstream HTTP operations based on the OpenAPI schema
    supported: true
  - title: "JSON format"
    description: Handling standard JSON request and response bodies
    supported: true
  - title: "Form-encoded data"
    description: Handling `application/x-www-form-urlencoded`
    supported: true
  - title: "SNI routing"
    description: Converting SNI-only routes
    supported: false
  - title: "Form and XML data"
    description: Handling formats such as multipart/form-data or XML
    supported: false
  - title: "Advanced MCP features"
    description: Handling structured output, active notifications on tool changes, and session sharing between instances. The one exception is the `tools changed` notification sent after a caller enrolls through [Token Vault](/ai-gateway/mcp-servers/upstream-authentication-and-tls/#token-vault).
    supported: false
  - title: "Non-HTTP protocols"
    description: Handling WebSocket and gRPC upstreams
    supported: false
  - title: "AI Guardrails"
    description: Applying content safety guardrails to MCP AI requests and responses. For PII protection, see the [AI MCP Sanitizer Policy](/ai-gateway/policies/ai-mcp-sanitizer/).
    supported: false
{% endfeature_table %}
<!-- vale on -->

## Set up an AI MCP Server

The following example creates a `conversion-listener` AI MCP Server that exposes [Swagger's Petstore API](https://petstore3.swagger.io/) through two MCP tools: `get-pets-by-status` and `get-pet-by-id`.

{:.info}
> This example requires a local instance of the Petstore API. Start one with Docker:
>
> ```sh
> docker run -d \
>   --name swagger-petstore \
>   -p 8080:8080 \
>   swaggerapi/petstore3:latest
> ```

{% entity_example %}
type: mcp_server
data:
  display_name: Petstore API
  name: petstore-mcp
  type: conversion-listener
  enabled: true
  policies: []
  access:
    acl_attribute_type: consumer
    acls:
      allow: []
    default_tool_acls:
      deny: []
  config:
    url: http://host.docker.internal:8080/api/v3
    route:
      paths:
        - /petstore
    logging:
      payloads: false
    server:
      timeout: 60000
  tools:
    - name: get-pets-by-status
      description: Find pets by status
      method: GET
      path: /petstore/pet/findByStatus
      parameters:
        - name: status
          in: query
          required: true
          schema:
            type: string
            enum:
              - available
              - pending
              - sold
          description: Status value to filter pets by
    - name: get-pet-by-id
      description: Get a pet by ID
      method: GET
      path: /petstore/pet/{petId}
      parameters:
        - name: petId
          in: path
          required: true
          schema:
            type: integer
          description: ID of the pet to retrieve
{% endentity_example %}

## Schema

{% entity_schema %}