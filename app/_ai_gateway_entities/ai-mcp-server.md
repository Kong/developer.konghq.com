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
      [Protected resource metadata](#protected-resource-metadata).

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
      [Upstream authentication](#upstream-authentication).

  - q: How do I give each caller their own credential for an upstream service?
    a: |
      Configure [`config.upstream.auth`](#schema-aigateway-mcpserver-config-upstream) with `type: token_vault`.
      {{site.ai_gateway}} exchanges a short-lived upstream credential for each caller through Token Vault.
      A caller must enroll with the Token Vault provider before it can reach the upstream's real tools.
      See [Token Vault](#token-vault).
  - q: How do I connect to an upstream that requires mTLS or serves a certificate from a private CA?
    a: |
      Set [`config.certificates`](#schema-aigateway-mcpserver-config-certificates) for mTLS, or [`config.ca_certificates`](#schema-aigateway-mcpserver-config-ca-certificates) for a private CA.
      See [Upstream TLS](#upstream-tls).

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

Attach [AI Policies](/ai-gateway/entities/ai-policy/) to AI MCP Servers to enforce rate limits, request/response transformation, logging, and OAuth-based ACL gating. Add them to the [`policies`](#schema-aigateway-mcpserver-policies) field by name or ID. AI Policies run on all MCP traffic through the server, before tool invocation and after ACL checks. Multiple AI Policies can attach to one AI MCP Server, and each runs independently in the request lifecycle. Authenticating AI Consumers isn't handled through the `policies` field; reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) in [`access.auth_strategies`](#schema-aigateway-mcpserver-access) instead. See [Access control](#access-control).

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
    example: "Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) (`key-auth` or `openid-connect`) in [`access.auth_strategies`](#schema-aigateway-mcpserver-access). Advertise [protected resource metadata](#protected-resource-metadata) through `access.metadata` so MCP clients can discover the authorization server."
  - use_case: "Rate limiting"
    example: "Set [`rate_limiting`](#rate-limiting) to cap requests per MCP method or tool.
      Use [Rate Limiting](/ai-gateway/policies/rate-limiting/) or [Rate Limiting Advanced](/ai-gateway/policies/rate-limiting-advanced/) Policy to control MCP request volume per AI Consumer or AI Consumer Group."
  - use_case: "Track all MCP traffic and ACL decisions."
    example: "Enable request and response logging through [AI logging Policies](/ai-gateway/policies/?category=logging) and audit trails."
  - use_case: "Protect sensitive data in tool calls"
    example: "Use the [AI MCP Sanitizer](/ai-gateway/policies/ai-mcp-sanitizer/) Policy (tech preview) to redact PII in `tools/call` arguments and results. Targeting results [changes how some server types stream](/ai-gateway/policies/ai-mcp-sanitizer/#streaming-and-performance-trade-offs)."
  - use_case: "Traffic control"
    example: "Apply [Request Transformer](/ai-gateway/policies/request-transformer/) or [Response Transformer](/ai-gateway/policies/response-transformer/) Policy to modify MCP payloads, or use [ACLs](#acl-tool-control) for fine-grained tool access."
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
      and use relative tool paths. See [Tool paths in conversion-only servers](#tool-paths-in-conversion-only-servers) for more information.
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
      [Tool paths in conversion-only servers](#tool-paths-in-conversion-only-servers).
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
- Write each tool [`path`](#schema-aigateway-mcpserver-tools-path) without a leading `/`, for example `status/{requestId}`. The listener uses a path that starts with `/` as it is, so unless it matches a route, `tools/call` returns `isError: true` with `HTTP call failed with status 404: no Route matched`, even though `tools/list` looks correct.

For an example, see [Aggregate MCP tools](/ai-gateway/aggregate-mcp-tools/).

### Forward proxy support

{% include md/ai-gateway/v2/forward-proxy.md %}

## Tool aggregation with upstream-server

You can use a `listener` AI MCP Server to pull tools from multiple `upstream-server` AI MCP Servers and expose them through a single endpoint. The listener discovers and aggregates tools based on entries in its `sources` field, so clients see one unified tool catalog while your services remain independent.

### How aggregation works

1. **Sources connect upstreams to listeners**: Set the listener's top-level [`sources`](#schema-aigateway-mcpserver-sources) field to the immutable `name` of each `upstream-server` (or `conversion-only`) AI MCP Server whose tools it should expose (for example, `sources: [weather-service, catalog-service]`). Every AI MCP Server named in `sources` gets pulled into the aggregation. A `conversion-only` source must set `config.route` and define its tool paths without a leading `/`. For more information, see [Tool paths in conversion-only servers](#tool-paths-in-conversion-only-servers).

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

By default, the AI MCP Server in `listener` mode connects to upstreams without credentials. If an upstream MCP server requires authentication, configure [`config.server.tools_list_auth`](#schema-aigateway-mcpserver-config-server-tools-list-auth) on the `upstream-server`. The credential is used only when fetching the upstream's tool list, not for agent requests. Different upstreams can use different credentials, managed centrally by {{site.ai_gateway}}.

This is distinct from [`config.upstream.auth`](#upstream-authentication), which authenticates the actual tool-call requests forwarded to the upstream service.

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

An `upstream-server` can use [Token Vault](#token-vault) to authenticate to its upstream, and each one can use a different Token Vault provider. A caller who hasn't enrolled with an upstream's provider sees that upstream's virtual `authenticate` and `check_authentication_status` tools, prefixed with the upstream's name (for example, `catalog-service/authenticate`), in place of its real tools. Tools from upstreams the caller is enrolled with are served normally.

### Header forwarding

When your upstream services need to enforce their own access controls or apply client-specific logic based on identity, enable [`config.server.forward_client_headers`](#schema-aigateway-mcpserver-config-server-forward-client-headers) on the `listener` or `upstream-server`. This setting passes the original client's headers (authentication tokens, context) so upstreams see the actual client, not just the listener.

## Tools

A [tool](#schema-aigateway-mcpserver-tools) maps an MCP tool name to an upstream HTTP endpoint. Each tool needs at minimum a description and an HTTP method. The runtime extracts the host, path, headers, and query from the route configuration, so most tool entries don't need to specify them. Override these on the tool entry only when the route doesn't match the upstream endpoint exactly.

For richer mapping, supply [`request_body`](#schema-aigateway-mcpserver-tools-request-body), [`responses`](#schema-aigateway-mcpserver-tools-responses), and [`parameters`](#schema-aigateway-mcpserver-tools-parameters) specifications in OpenAPI JSON format. The runtime uses them to validate calls and shape upstream HTTP requests.

Tools can also carry MCP-spec [`annotations`](#schema-aigateway-mcpserver-tools-annotations) that hint at tool behavior to clients (for example, whether a tool is read-only, idempotent, or destructive). Annotations don't change runtime behavior; they help clients decide whether to surface a tool, confirm before invocation, or treat it as safe to retry.

[Per-tool ACLs](#schema-aigateway-mcpserver-tools-access) override the MCP Server's [default tool ACLs](#schema-aigateway-mcpserver-access-default-tool-acls). For more information, see [ACL tool control](#acl-tool-control).

## Sessions

Some MCP clients need to maintain state across multiple tool calls such as authentication tokens, conversation context, or request IDs. {{site.ai_gateway}} can manage session state for you in `listener` and `conversion-listener` modes, storing it either encrypted on the client or in Redis. Configure session storage through [`config.server.session`](#schema-aigateway-mcpserver-config-server-session). The `passthrough-listener` mode doesn't manage sessions because state lives entirely on the upstream MCP server.

There are two session strategies:

1. **Client.** Session state is encrypted into the MCP session ID assigned to the client. Requires `secrets` which are encryption keys; the first entry is used for encryption, all entries are used for decryption to support key rotation.
1. **Redis.** Session state is stored in Redis. Configure connection details and authentication in [`config.server.session.redis`](#schema-aigateway-mcpserver-config-server-session-redis).

{% include_cached md/ai-gateway/v2/redis-cloud-auth.md tier='enterprise' %}

Configure how long sessions persist using [`session_ttl`](#schema-aigateway-mcpserver-config-server-session-session-ttl) (default 24 hours) to match your application's needs. If your upstream server already manages state internally, disable {{site.ai_gateway}}'s session management by setting `managed: false`.

{:.info}
> Secrets used in session encryption can be referenced from an [AI Vault](/ai-gateway/entities/ai-vault/).

<!-- FOT ENG REVIEW: confirm how config.server.session interacts with 2026-07-28 clients, which carry no Mcp-Session-Id on the wire, before expanding this note further. -->
{:.warning}
> `config.server.session` manages {{site.ai_gateway}}-level session state and is independent of the MCP's own session mechanism, which `2026-07-28` removes entirely. A `2026-07-28` client carries no `Mcp-Session-Id` on the wire; see [MCP versions](#mcp-versions).

## Connecting to the MCP endpoint

An MCP client such as [Claude Desktop](https://claude.ai/download), Cursor, or [ChatWise](https://chatwise.app/) handles the following details automatically. They matter when testing an AI MCP Server directly, for example with `curl`, or when building a custom MCP client.

**Streamable HTTP handshake**. {{site.ai_gateway}} implements the MCP [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports#streamable-http). A spec-compliant client on `2025-03-26`, `2025-06-18`, or `2025-11-25` performs this sequence before calling tools:

1. Send an `initialize` request to the route configured on [`config.route.paths`](#schema-aigateway-mcpserver-config-route-paths). The response includes an `Mcp-Session-Id` header.
1. Send a `notifications/initialized` notification to the same route.
1. Carry the `Mcp-Session-Id` header on subsequent `tools/list` and `tools/call` requests.

{:.info}
> **`2026-07-28` clients skip the handshake.** There's no `initialize` exchange and no `Mcp-Session-Id`: the client declares its revision on every request through the `MCP-Protocol-Version` header, reconfirmed from `_meta`, and an inbound `Mcp-Session-Id` header is ignored. `server/discover` replaces `initialize` as the way a client fetches server capabilities. See [MCP versions](#mcp-versions).

{:.success}
> **Tool argument naming**.
>
>Tools generated from [`parameters`](#schema-aigateway-mcpserver-tools-parameters) (`conversion-listener`, `conversion-only`) rename `query`, `path`, `header`, and `cookie` args to `{in}_{name}`: `query: q` becomes `query_q`.
> Bodies collapse into a single `body` property. Check `tools/list` before calling `tools/call`.

## Access control

When you expose tools through an AI MCP Server, anyone who can reach the endpoint can attempt to call them unless you gate access to known AI Consumers. To authenticate AI Consumers calling a `conversion-listener`, `listener`, or `passthrough-listener` AI MCP Server, reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) by name or ID in the [`access.auth_strategies`](#schema-aigateway-mcpserver-access) array. This is the same mechanism used by [AI Models](/ai-gateway/entities/ai-model/#access-control) and [AI Agents](/ai-gateway/entities/ai-agent/#access-control). An AI MCP Server accepts up to one AI Auth Strategy reference. The AI MCP Server has its own top-level authentication mechanism, so attaching an authentication AI Policy directly to its [`policies`](#schema-aigateway-mcpserver-policies) field isn't supported; authentication is configured exclusively through AI Auth Strategies. See [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes) for details.

`upstream-server` AI MCP Servers don't accept an `access.auth_strategies` reference. Configure [`config.server.tools_list_auth`](#schema-aigateway-mcpserver-config-server-tools-list-auth) instead to authenticate to the upstream when fetching its tool list; see [Tool-list authentication](#tool-list-authentication). `conversion-only` AI MCP Servers have no `access` field at all, since they never accept incoming MCP traffic directly.

ACLs are evaluated only after the AI Consumer's identity is resolved through this authentication step. For ACL configuration, see [ACL tool control](#acl-tool-control).

If your callers are {{site.identity}} principals and you want to manage access to tools with rules in {{site.konnect_short_name}}, use the [AI Access Policy Engine Policy](/ai-gateway/policies/access-policy-engine/). For a comparison, see [Choose between access control options](/ai-gateway/policies/access-policy-engine/#choose-between-access-control-options).

### Protected resource metadata

If your MCP clients follow the MCP authorization specification's discovery flow, they need to know which authorization server protects your AI MCP Server before they can request a token, or they fail outright instead of prompting the user through an OAuth flow. To support these clients, advertise [OAuth 2.0 Protected Resource Metadata](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) (RFC 9728) through [`access.metadata`](#schema-aigateway-mcpserver-access-metadata) on `conversion-listener`, `listener`, and `passthrough-listener` AI MCP Servers.

Configure `access.metadata` alongside an `openid-connect` [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) in `access.auth_strategies`:

{% table %}
columns:
  - title: Field
    key: field
  - title: Description
    key: description
rows:
  - field: "`resource`"
    description: The protected resource's canonical identifier (a URI).
  - field: "`authorization_servers`"
    description: Issuer URLs of the authorization servers that can issue tokens for this resource. Falls back to the AI Auth Strategy's issuer when omitted.
  - field: "`scopes_supported`"
    description: The OAuth scopes the resource accepts. Falls back to the AI Auth Strategy's configured scopes when omitted.
  - field: "`endpoint`"
    description: The path where {{site.ai_gateway}} serves the metadata document. Added to the AI MCP Server's route automatically.
{% endtable %}

Setting `access.metadata` causes {{site.ai_gateway}} to generate an [AI MCP OAuth2 Policy](/ai-gateway/policies/ai-mcp-oauth2/) configuration from it and the referenced AI Auth Strategy, and apply it to this AI MCP Server's route in place of a plain auth-strategy check. You don't create or attach an AI MCP OAuth2 Policy instance yourself for this. The generated configuration adds OAuth 2.1 resource-server behavior (protected resource metadata serving, token audience validation) that a plain `openid-connect` check alone doesn't provide.

{:.info}
> Generating an AI MCP OAuth2 Policy configuration is the current mechanism for this OAuth 2.1 resource-server behavior. This is also why `access.metadata` requires an `openid-connect` AI Auth Strategy: a future release moves this behavior to native OIDC resource-server support without changing how you configure `access.auth_strategies`.

<!-- FOT ENG REVIEW: confirm the full field-mapping from AI Auth Strategy config to the generated AI MCP OAuth2 configuration against the real materialization logic before expanding this note beyond audience_required/hide_credentials. -->
Two AI Auth Strategy settings carry forward into the generated configuration: `audience_required` controls whether the generated configuration enforces the token's audience against `access.metadata.resource`, and `hide_credentials: false` enables credential passthrough on the generated configuration instead of stripping credentials from the request.

{:.warning}
> `access.metadata` isn't supported with a `key-auth` AI Auth Strategy. `key-auth` credentials can't serve OAuth 2.0 Protected Resource Metadata; combining the two is rejected.

If you omit `access.metadata`, `access.auth_strategies` still authenticates requests on its own, as a plain `key-auth` or `openid-connect` check, without the added OAuth 2.1 resource-server behavior.

## Upstream authentication

{{site.ai_gateway}} provides two authentication levels:

* **Access control and AI Auth Strategies:** Govern who can reach the AI MCP Server.
* **Upstream authentication:** Set with [`config.upstream.auth`](#schema-aigateway-mcpserver-config-upstream). This controls how {{site.ai_gateway}} authenticates itself to external services. By default, {{site.ai_gateway}} proxies these requests without adding credentials.

This applies to the AI MCP Server modes that make requests to an upstream service.
The `aws` upstream authentication type is supported on `passthrough-listener`, `upstream-server`, `conversion-listener`, and `conversion-only`.
A `listener` AI MCP Server has no upstream of its own, since it only aggregates tools from other AI MCP Servers.
`config.upstream.auth` is also distinct from [`config.server.tools_list_auth`](#tool-list-authentication), which only authenticates the one-time fetch of an `upstream-server`'s tool list, not the tool-call requests themselves.

### AWS IAM (SigV4)

Some upstream services don't accept bearer tokens or API keys at all, and only accept requests signed with AWS IAM (SigV4), such as a service fronted by an IAM-protected Amazon API Gateway. For these, set `config.upstream.auth.type` to `aws`.

{{site.ai_gateway}} signs each proxied request using the credentials you provide:

* Static IAM user credentials, `access_key_id` and `secret_access_key`, optionally paired with a `session_token` for temporary credentials
* Environment auto-detection when you omit `access_key_id` and `secret_access_key`, for example, an EC2 instance profile or environment variables
* Role assumption through `assume_role_arn` and `role_session_name`, layered on top of either credential source. Recommended for production use and cross-account access.

Set `region` to override the region. Otherwise, {{site.ai_gateway}} infers it from the environment, and `sts_endpoint_url` to use a custom AWS STS endpoint when assuming a role.

Upstream authentication is independent of client-side `access.auth_strategies`.
For example, clients can authenticate to {{site.ai_gateway}} with OpenID Connect through an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), while {{site.ai_gateway}} signs requests to the upstream with SigV4.

A single `config.upstream.auth` block applies to all tools of the AI MCP Server.
Per-tool `upstream.auth` overrides aren't supported.

### Signing service and region

Set `service` explicitly when the upstream is reached through a custom domain name, such as an Amazon API Gateway custom domain, because the host doesn't identify the AWS service. For example, set `service` to `lambda` for a Lambda function URL.
Set `region` explicitly if the Data Plane environment doesn't provide the region you want to sign for. Otherwise, {{site.ai_gateway}} infers it from the environment.

### Credential sources

{{site.ai_gateway}} uses static credentials (`access_key_id`, `secret_access_key`, and optionally `session_token`) if you set them.
Otherwise, it uses the Data Plane's default AWS credential provider chain.
In either case, you can set `assume_role_arn` to assume a role before signing.

{:.info}
> `secret_access_key` and `session_token` are write-only and [referenceable](/gateway/entities/vault/#how-do-i-reference-secrets-stored-in-a-vault)
> fields. Store them in a vault instead of in plaintext.

```yaml
config:
  url: https://tools.execute-api.us-east-1.amazonaws.com/prod
  upstream:
    auth:
      type: aws
      region: us-east-1
      assume_role_arn: arn:aws:iam::123456789012:role/mcp-tool-access
      role_session_name: kong-ai-gateway
```

The following `conversion-listener` example calls an IAM-protected Amazon API Gateway custom domain.
Clients authenticate to {{site.ai_gateway}} with OpenID Connect through an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), and {{site.ai_gateway}} signs the converted upstream requests with SigV4.
Because a custom domain name doesn't identify the AWS service, the example sets `service` explicitly, along with `region`:

```yaml
type: conversion-listener
access:
  auth_strategies:
    - oidc-strategy
config:
  url: https://api.example.com/prod
  upstream:
    auth:
      type: aws
      service: execute-api
      region: us-east-1
      assume_role_arn: arn:aws:iam::123456789012:role/mcp-tool-access
```


### Token Vault

Some upstream services need to know who is calling, so a shared API key isn't enough. [Token Vault](/identity/token-vault/) gives each caller, whether a user or an agent, its own short-lived credential.

To use the Token Vault, you need to enable it and add external services [providers](/identity/token-vault/#providers/), like GitHub or Slack. After that, the AI MCP Server **Upstream authentication** section displays the available providers you can use in your setup.

This configuration example shows how to set up upstream authentication using the Token Vault:

```yaml
config:
  url: https://mcp.example.com
  upstream:
    auth:
      type: token_vault
      token_vault:
        directory: default
        provider: github
```

Replace the following values:

* `directory`: Your [directory](/identity/directories/) name, default name being `default`.
* `provider`: The [provider](/identity/token-vault/#providers/) to use for authentication, for example, `github`.

When using the Token Vault, {{site.ai_gateway}} checks every request to verify if the user has been enrolled. If the caller (a user or an agent) isn't enrolled in the system, it returns an enrollment URL before approving access to the MCP server.

To avoid checking every request, you can set up a credential caching strategy with Redis.

#### Credential caching

{{site.ai_gateway}} caches exchanged credentials so it doesn't call the Token Vault on every request:

* **Per node (always on).** If a caller sends several requests at once, the gateway makes one credential exchange and shares the result with all of them.
* **Redis (optional).** When you configure Redis, {{site.ai_gateway}} caches credentials in it, encrypted. A caller enrolled through one node gets a cache hit on every other node.

A cached credential lives for 5 minutes or until its own `expires_in`, whichever is shorter.

## Upstream TLS

{% include md/ai-gateway/v2/upstream-tls.md name='AI MCP Server' schema_prefix='schema-aigateway-mcpserver-config' %}

These fields work in every [server mode](#server-modes) that connects to an upstream: `conversion-only`, `conversion-listener`, `passthrough-listener`, and `upstream-server`.
The `listener` mode doesn't accept them, because a listener only aggregates tools from other AI MCP Servers and doesn't connect to an upstream itself.

In the following example, the AI MCP Server presents the `mcp-client-cert` certificate to the upstream and verifies the upstream against the `kongair-internal-root-ca` CA:

```yaml
config:
  url: https://mcp.internal.kongair.com
  certificates:
    - mcp-client-cert
  ca_certificates:
    - kongair-internal-root-ca
```

## Load balancing and failover

<!-- Inferred from the AI Agent schema; the MCP Server schema doesn't publish these fields yet. -->
An AI MCP Server with a single upstream MCP server has a single point of failure.
When the upstream MCP server is slow or its region has an outage, every client of the AI MCP Server is affected.
To avoid this, run the upstream MCP server in more than one place, for example in several regions for latency or data residency, or as a primary with a standby, and define [`config.targets`](#schema-aigateway-mcpserver-config-targets) instead of a single [`config.url`](#schema-aigateway-mcpserver-config-url).
{{site.ai_gateway}} then distributes requests across the targets and stops sending traffic to a target that isn't responding.

Set either `config.url` or `config.targets`. An AI MCP Server can't use both.
AI MCP Servers that use `config.url` continue to work without changes.
Multiple targets apply to replicas of the same backend.
To expose tools from different MCP servers through one endpoint, use [tool aggregation](#tool-aggregation-with-upstream-server) instead.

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
    how: "Use `consistent-hashing` and hash on the `Mcp-Session-Id` header, so every request in a session reaches the same target."
{% endtable %}
<!-- vale on -->

### Choose an algorithm

The balancer algorithm, set in [`config.balancer.algorithm`](#schema-aigateway-mcpserver-config-balancer), determines which target receives each request.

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

### Supported server modes

Multiple targets work in every [server mode](#server-modes) that connects to an upstream: `passthrough-listener`, `conversion-listener`, `conversion-only`, and `upstream-server`.
The `listener` mode doesn't accept targets, because a listener only aggregates tools from other AI MCP Servers and doesn't connect to an upstream itself.
To load balance a `listener` endpoint, add targets to each `upstream-server` or `conversion-only` source that it aggregates.

The upstream behind each target depends on the mode:

- **`passthrough-listener` and `upstream-server`**: each target is a replica of the upstream MCP server.
- **`conversion-listener` and `conversion-only`**: each target is a replica of the REST API that {{site.ai_gateway}} converts into MCP tools.

### Sessions and multiple targets

<!-- INFERRED, NOT CONFIRMED: how Mcp-Session-Id interacts with the balancer, and whether the first request of a session (initialize) can be hashed.
MCP clients on revisions before `2026-07-28` identify a session with the `Mcp-Session-Id` header.
Clients on the `2026-07-28` revision don't use sessions and send no `Mcp-Session-Id`, so there's no session to pin and the following guidance doesn't apply to them. See [MCP versions](#mcp-versions). -->
In `passthrough-listener` and `upstream-server` modes, session state lives on the upstream MCP server, so the replica that created a session must handle every later request in it.
If your upstream replicas keep session state in memory, use `consistent-hashing` with `hash_on_header: Mcp-Session-Id`.
[Session affinity](/ai-gateway/entities/ai-model/#schema-aigateway-model-config-balancer-session-affinity) is available only on AI Models, so use consistent hashing to keep a session on one target.
If your upstream replicas share session state or are stateless, any algorithm works.
If you use a failover target instead of `consistent-hashing`, requests in an existing session reach a replica that doesn't hold the session, and clients must start a new session.

In `conversion-listener` mode, {{site.ai_gateway}} manages [session state](#sessions) and the targets are stateless REST API replicas, so any algorithm works.

### Example

In the following example, a `passthrough-listener` AI MCP Server serves traffic from two regional replicas of an upstream MCP server and keeps a standby in a third region:

{% entity_example %}
type: mcp_server
formats:
  - konnect-api
  - kongctl
  - ui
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

## Rate limiting

The AI MCP Server [`rate_limiting`](#schema-aigateway-mcpserver-rate-limiting) field caps how many requests the server accepts for a specific MCP method or [tool](#tools).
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

```yaml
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
```

{:.info}
> `rate_limiting` applies to all requests that reach the AI MCP Server, regardless of the client.
> To limit requests per AI Consumer or AI Consumer Group, attach a [Rate Limiting](/ai-gateway/policies/rate-limiting/) or [Rate Limiting Advanced](/ai-gateway/policies/rate-limiting-advanced/) Policy.

## ACL tool control

When exposing MCP servers through {{site.ai_gateway}}, you may need granular control over which authenticated [AI Consumers](/ai-gateway/entities/ai-consumer/) can discover and invoke specific tools. The MCP Server's ACL feature lets you define access rules at both the default level (which applies to all tools) and per-tool level (for fine-grained exceptions).

This way, AI Consumers only interact with tools appropriate to their role, while maintaining a complete audit trail of all access attempts. Authentication is handled by an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) (`key-auth` or `openid-connect`) referenced in the AI MCP Server's [`access.auth_strategies`](#schema-aigateway-mcpserver-access) array, and the resolved AI Consumer identity is used for ACL checks. See [Access control](#access-control).

{:.info}
> **ACL in `listener` mode**
>
> `listener` mode supports direct ACL configuration on the MCP Server itself.
>
> To use ACLs with `listener` mode:
> 1. Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) in [`access.auth_strategies`](#schema-aigateway-mcpserver-access) so requests resolve to an authenticated AI Consumer.
> 1. Set ACL fields directly on the listener: [`access.acl_attribute_type`](#schema-aigateway-mcpserver-access-acl-attribute-type), [`access.access_token_claim_field`](#schema-aigateway-mcpserver-access-access-token-claim-field) (when using `oauth_access_token`), [`access.acls`](#schema-aigateway-mcpserver-access-acls) and [`access.default_tool_acls`](#schema-aigateway-mcpserver-access-default-tool-acls) for the default tool ACL, and per-tool [`tools[].access.acls`](#schema-aigateway-mcpserver-tools-access) for tool-specific overrides.
> 1. Configure [AI Consumers](/ai-gateway/entities/ai-consumer/) and [AI Consumer Groups](/ai-gateway/entities/ai-consumer-group/) to match the `allow` and `deny` entries.
>
> ACL behavior:
>
> - `access.acls` and `access.default_tool_acls` are combined into a single default ACL that applies to all tools. The `allow` and `deny` lists from both fields are merged. Neither field is a fallback for the other.
> - `access.acls` doesn't gate the server as a whole. {{site.ai_gateway}} doesn't apply it to the `initialize` handshake, and it isn't a separate check that runs before tool-level rules. It only affects tool discovery (`tools/list`) and tool invocation (`tools/call`).
> - A tool's own `acls` fully overrides the default ACL for that tool.
> - [`sources`](#schema-aigateway-mcpserver-sources) is used for tool aggregation, not for inheriting ACLs from other AI MCP Servers.

### Attribute types

For modes that support server-level ACL configuration (`conversion-listener`, `listener`, `passthrough-listener`, `upstream-server`), two attribute types determine what the AI MCP Server evaluates ACL rules against:

1. **`consumer`** (default). Evaluates against the resolved AI Consumer identity.
1. **`oauth_access_token`**. Evaluates against a claim extracted from the OAuth access token. Set [`access.access_token_claim_field`](#schema-aigateway-mcpserver-access-access-token-claim-field) to a jq filter (for example, `.user.email` for a nested claim). The token is validated by the [`openid-connect` AI Auth Strategy](/ai-gateway/openid-connect/) referenced in [`access.auth_strategies`](#schema-aigateway-mcpserver-access). The strategy goes on this server if it accepts MCP traffic directly (`conversion-listener`, `listener`, `passthrough-listener`), or on the `listener` that aggregates it if this is a `conversion-only` or `upstream-server` AI MCP Server. If [`access.metadata`](#schema-aigateway-mcpserver-access-metadata) is also set, validation happens through the generated AI MCP OAuth2 Policy configuration instead; see [Protected resource metadata](#protected-resource-metadata).

   When evaluating a scope-based ACL rule against a `2026-07-28` client, {{site.ai_gateway}} matches on scope hierarchy: a broader scope granted to the token satisfies a rule naming a narrower one. Earlier protocol revisions keep exact-match comparison between the granted scope and the rule.

`conversion-only` AI MCP Servers have no `access` field of their own, since they never accept incoming MCP traffic directly. They only support per-tool ACLs (via [`tools[].access.acls`](#schema-aigateway-mcpserver-tools-access)), which travel with the tool definition when a `listener` aggregates it.

### Using AI Consumers and Groups in ACLs

When `access.acl_attribute_type` is `consumer`, you can gate access by individual [AI Consumers](/ai-gateway/entities/ai-consumer/) (using username, UUID, or custom ID) or by [AI Consumer Group](/ai-gateway/entities/ai-consumer-group/) membership. This flexibility lets you define rules at the right level: deny a specific user or allow a tier-based group. Each ACL takes either an `allow` list or a `deny` list, not both. The runtime checks the authenticated AI Consumer's identity and group memberships against that list.

### CEL-based ACLs

{% include md/ai-gateway/v2/cel-acls.md entity="AI MCP Server" anchor="#schema-aigateway-mcpserver-access-acls" scope="server-level " %}

A server-level `allow_when` on a `passthrough-listener` gates tool access, not the MCP connection itself.
An AI Consumer that doesn't match can still complete `initialize`, but receives an empty `tools/list` result and HTTP 403 on every `tools/call`.

### How default and per-tool ACLs work

The runtime evaluates access using a two-tier system:

<!-- vale off -->
{% table %}
columns:
  - title: ACL type
    key: field
  - title: Description
    key: description
rows:
  - field: "`access.acls` and `access.default_tool_acls`"
    description: |
      Baseline rules that apply to all tools unless overridden. {{site.ai_gateway}} merges the `allow` and `deny` lists from both fields into one default ACL.
  - field: "`tools[].access.acls`"
    description: |
      When configured, these rules replace the default ACL for that specific tool. The per-tool ACL doesn't inherit or merge with `access.default_tool_acls`. It is an all-or-nothing override.
{% endtable %}
<!-- vale on -->

{:.info}
> If a tool defines its own ACL, the runtime ignores the default ACL (`access.acls` and `access.default_tool_acls`) for that tool:
>
> - Tools with no ACL configuration inherit the default rules (both `allow` and `deny` lists).
> - Tools with an ACL must explicitly list all allowed subjects (even if they were already in the default ACL).

### ACL evaluation logic

Both default and per-tool ACLs use `allow` and `deny` lists. Evaluation follows this order:

1. **Deny list configuration**. If a `deny` list exists and the subject matches any `deny` entry, the request is rejected (`HTTP 403 Forbidden`).
1. **Allow list configuration**. If an `allow` list exists, the subject must match at least one entry; otherwise, the request is denied (`HTTP 403 Forbidden`).
1. **No allow list configuration**. If no `allow` list exists and the subject is not in `deny`, the request is allowed.
1. **No ACL configuration**. If neither list exists, the request is allowed.

All access attempts (allowed or denied) are written to the audit log.

The following table summarizes the possible ACL configurations and their outcomes.

{% table %}
columns:
  - title: Condition
    key: condition
  - title: "Proxied to upstream service?"
    key: proxy
  - title: Response code
    key: response
rows:
  - condition: "Subject matches any `deny` rule"
    proxy: No
    response: HTTP 403 Forbidden
  - condition: "`allow` list exists and subject is not in it"
    proxy: No
    response: HTTP 403 Forbidden
  - condition: "Only `deny` list exists and subject is not in it"
    proxy: Yes
    response: 200
  - condition: "No ACL rules configured"
    proxy: Yes
    response: 200
{% endtable %}

### ACL tool control request flow

The runtime evaluates ACLs for both tool discovery and tool invocation. These are two distinct operations with different behaviors:

**Tool discovery (list tools)**:

1. MCP client requests the list of available tools.
1. The AI Auth Strategy validates the request and identifies the AI Consumer.
1. The runtime loads the AI Consumer's group memberships.
1. The runtime evaluates each tool against `default_tool_acls`.
1. The runtime returns an HTTP 200 response with only the tools the AI Consumer is allowed to access.
1. The runtime logs the discovery attempt.

**Tool invocation**:

1. MCP client invokes a specific tool.
1. The AI Auth Strategy validates the request and identifies the AI Consumer.
1. The runtime loads the AI Consumer's group memberships.
1. The runtime evaluates the tool-specific ACL if it exists, or the default ACL otherwise.
1. The runtime logs the access attempt (allowed or denied).
1. The runtime returns `HTTP 403 Forbidden` if denied, or forwards the request to the upstream MCP server if allowed.

<!-- vale off -->
{% mermaid %}
sequenceDiagram
  participant Client as MCP Client
  participant Gateway as {{site.ai_gateway}}
  participant Auth as AI Auth Strategy
  participant ACL as AI MCP Server (ACL/Audit)
  participant Up as Upstream MCP Server
  participant Log as Audit Sink

  %% ----- List Tools -----
  rect
    note over Client,Gateway: List Tools (Default ACL Scope)
    Client->>Gateway: GET /tools
    Gateway->>Auth: Authenticate
    Auth-->>Gateway: Consumer identity
    Gateway->>ACL: Evaluate scoped default ACL
    ACL-->>Log: Audit entry
    alt If allowed
      Gateway-->>Client: Filtered tool list
    else If denied
      Gateway-->>Client: HTTP 403 Forbidden
    end
  end

  %% ----- Tool Invocation -----
  rect
    note over Client,Up: Tool Invocation (Per-tool ACL)
    Client->>Gateway: POST /tools/{tool}
    Gateway->>Auth: Authenticate
    Auth-->>Gateway: Consumer identity
    Gateway->>ACL: Evaluate per-tool ACL
    ACL-->>Log: Audit entry
    alt If allowed
      Gateway->>Up: Forward request
      Up-->>Gateway: Response
      Gateway-->>Client: Response
    else If denied
      Gateway-->>Client: HTTP 403 Forbidden
    end
  end
{% endmermaid %}
<!-- vale on -->

## Logging and audits

To monitor and troubleshoot MCP traffic, enable logging and audit trails through [`config.logging`](#schema-aigateway-mcpserver-config-logging). You can capture per-request statistics for metrics, full request and response payloads for debugging, and [audit entries](/ai-gateway/ai-audit-log-reference/#ai-mcp-logs) for every ACL decision. Note that payload logging may expose sensitive data. Enable it only when debugging and be careful with retention. [AI MCP Server analytics](/ai-gateway/monitor-ai-llm-metrics/#mcp-traffic-metrics) display in {{site.konnect_short_name}} [Explorer](https://cloud.konghq.com/analytics/explorer) and [Dashboards](https://cloud.konghq.com/analytics/dashboards) alongside other {{site.ai_gateway}} traffic, and export through [OpenTelemetry](/ai-gateway/policies/opentelemetry/reference/).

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
    description: Handling structured output, active notifications on tool changes, and session sharing between instances. The one exception is the `tools changed` notification sent after a caller enrolls through [Token Vault](#token-vault).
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
