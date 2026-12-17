---
title: "AI MCP Server access control"
content_type: reference
layout: reference_with_schema
description: Authenticate callers, advertise OAuth protected resource metadata, and control tool access with ACLs on an AI MCP Server.
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
  - /ai-gateway/entities/ai-mcp-server/
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayMCPServer
permalink: /ai-gateway/mcp-servers/access-control/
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
  - text: AI Auth Strategy entity
    url: /ai-gateway/entities/ai-auth-strategy/
  - text: AI Consumer Group entity
    url: /ai-gateway/entities/ai-consumer-group/
  - text: Access Policy Engine
    url: /ai-gateway/access-policy-engine/
---

## Access control

When you expose tools through an AI MCP Server, anyone who can reach the endpoint can attempt to call them unless you gate access to known AI Consumers.

To authenticate AI Consumers calling a `conversion-listener`, `listener`, or `passthrough-listener` AI MCP Server, reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) by name or ID in the [`access.auth_strategies`](#schema-aigateway-mcpserver-access) array. This is the same mechanism used by [AI Models](/ai-gateway/entities/ai-model/#access-control) and [AI Agents](/ai-gateway/entities/ai-agent/#access-control). An AI MCP Server accepts up to one AI Auth Strategy reference.

The AI MCP Server has its own top-level authentication mechanism, so attaching an authentication AI Policy directly to its [`policies`](#schema-aigateway-mcpserver-policies) field isn't supported. Authentication is configured exclusively through AI Auth Strategies. See [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes) for details.

`upstream-server` AI MCP Servers don't accept an `access.auth_strategies` reference. Configure [`config.server.tools_list_auth`](#schema-aigateway-mcpserver-config-server-tools-list-auth) instead to authenticate to the upstream when fetching its tool list. See [Tool-list authentication](/ai-gateway/mcp-servers/tool-aggregation/#tool-list-authentication).

`conversion-only` AI MCP Servers have no `access` field at all, since they never accept incoming MCP traffic directly.

ACLs are evaluated only after the AI Consumer's identity is resolved through this authentication step. For ACL configuration, see [ACL tool control](#acl-tool-control).

If your callers are {{site.identity}} principals and you want to manage access to tools with rules in {{site.konnect_short_name}}, use the [Access Policy Engine](/ai-gateway/access-policy-engine/). For a comparison, see [Choose between access control options](/ai-gateway/access-policy-engine/#choose-between-access-control-options).

### Protected resource metadata

If your MCP clients follow the MCP authorization specification's discovery flow, they need to know which authorization server protects your AI MCP Server before they can request a token, or they fail outright instead of prompting the user through an OAuth flow.

To support these clients, advertise [OAuth 2.0 Protected Resource Metadata](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) (RFC 9728) through [`access.metadata`](#schema-aigateway-mcpserver-access-metadata) on `conversion-listener`, `listener`, and `passthrough-listener` AI MCP Servers.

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

Setting `access.metadata` causes {{site.ai_gateway}} to generate an [AI MCP OAuth2 Policy](/ai-gateway/policies/ai-mcp-oauth2/) configuration from it and the referenced AI Auth Strategy, and apply it to this AI MCP Server's route in place of a plain auth-strategy check.

You don't create or attach an AI MCP OAuth2 Policy instance yourself for this. The generated configuration adds OAuth 2.1 resource-server behavior (protected resource metadata serving, token audience validation) that a plain `openid-connect` check alone doesn't provide.

{:.info}
> Generating an AI MCP OAuth2 Policy configuration is the current mechanism for this OAuth 2.1 resource-server behavior. This is also why `access.metadata` requires an `openid-connect` AI Auth Strategy: a future release moves this behavior to native OIDC resource-server support without changing how you configure `access.auth_strategies`.

<!-- FOT ENG REVIEW: confirm the full field-mapping from AI Auth Strategy config to the generated AI MCP OAuth2 configuration against the real materialization logic before expanding this note beyond audience_required/hide_credentials. -->
Two AI Auth Strategy settings carry forward into the generated configuration: `audience_required` controls whether the generated configuration enforces the token's audience against `access.metadata.resource`, and `hide_credentials: false` enables credential passthrough on the generated configuration instead of stripping credentials from the request.

{:.warning}
> `access.metadata` isn't supported with a `key-auth` AI Auth Strategy. `key-auth` credentials can't serve OAuth 2.0 Protected Resource Metadata; combining the two is rejected.

If you omit `access.metadata`, `access.auth_strategies` still authenticates requests on its own, as a plain `key-auth` or `openid-connect` check, without the added OAuth 2.1 resource-server behavior.

## ACL tool control

When exposing MCP servers through {{site.ai_gateway}}, you may need granular control over which authenticated [AI Consumers](/ai-gateway/entities/ai-consumer/) can discover and invoke specific tools. The MCP Server's ACL feature lets you define access rules at both the default level (which applies to all tools) and per-tool level (for fine-grained exceptions).

This way, AI Consumers only interact with tools appropriate to their role, while maintaining a complete audit trail of all access attempts.

Authentication is handled by an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) (`key-auth` or `openid-connect`) referenced in the AI MCP Server's [`access.auth_strategies`](#schema-aigateway-mcpserver-access) array, and the resolved AI Consumer identity is used for ACL checks. See [Access control](#access-control).

{:.info}
> **ACL in `listener` mode**
>
> `listener` mode supports direct ACL configuration on the MCP Server itself.
>
> To use ACLs with `listener` mode:
> 1. Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) in [`access.auth_strategies`](#schema-aigateway-mcpserver-access) so requests resolve to an authenticated AI Consumer.
> 1. Set ACL fields directly on the listener:
>    - [`access.acl_attribute_type`](#schema-aigateway-mcpserver-access-acl-attribute-type)
>    - [`access.access_token_claim_field`](#schema-aigateway-mcpserver-access-access-token-claim-field) (when using `oauth_access_token`)
>    - [`access.acls`](#schema-aigateway-mcpserver-access-acls) and [`access.default_tool_acls`](#schema-aigateway-mcpserver-access-default-tool-acls) for the default tool ACL
>    - Per-tool [`tools[].access.acls`](#schema-aigateway-mcpserver-tools-access) for tool-specific overrides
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
1. **`oauth_access_token`**. Evaluates against a claim extracted from the OAuth access token. Set [`access.access_token_claim_field`](#schema-aigateway-mcpserver-access-access-token-claim-field) to a top-level claim name (for example, `groups`) or to a jq filter that starts with `.` (for example, `.user.email` for a nested claim).

   The token is validated by the [`openid-connect` AI Auth Strategy](/ai-gateway/openid-connect/) referenced in [`access.auth_strategies`](#schema-aigateway-mcpserver-access).

   The strategy goes on this server if it accepts MCP traffic directly (`conversion-listener`, `listener`, `passthrough-listener`), or on the `listener` that aggregates it if this is a `conversion-only` or `upstream-server` AI MCP Server.

   If [`access.metadata`](#schema-aigateway-mcpserver-access-metadata) is also set, validation happens through the generated AI MCP OAuth2 Policy configuration instead; see [Protected resource metadata](#protected-resource-metadata).

   When evaluating a scope-based ACL rule against a `2026-07-28` client, {{site.ai_gateway}} matches on scope hierarchy: a broader scope granted to the token satisfies a rule naming a narrower one. Earlier protocol revisions keep exact-match comparison between the granted scope and the rule.

`conversion-only` AI MCP Servers have no `access` field of their own, since they never accept incoming MCP traffic directly. They only support per-tool ACLs (via [`tools[].access.acls`](#schema-aigateway-mcpserver-tools-access)), which travel with the tool definition when a `listener` aggregates it.

### Access token claim values

When `access.acl_attribute_type` is `oauth_access_token`, {{site.ai_gateway}} reads [`access.access_token_claim_field`](#schema-aigateway-mcpserver-access-access-token-claim-field) from the validated access token and turns the claim value into one or more ACL subjects.
The same rules apply to `access.default_tool_acls`, to per-tool ACLs (`tools[].access.acls`), and to `tools/list` filtering.

#### Claim lookup

How {{site.ai_gateway}} reads the field depends on its first character:

* If the value starts with `.`, {{site.ai_gateway}} runs it as a [jq](https://jqlang.org/) filter against the token claims. For example, `.user.email` reads a nested claim.
* Otherwise, {{site.ai_gateway}} reads the top-level claim with that exact name. For example, `groups` reads the `groups` claim.

A jq filter must produce exactly one output.
Filters that emit several outputs, such as `.groups[]`, aren't supported: the request fails with `401 Unauthorized` and the log contains `failed to decode jq result`.
To match on each element of an array, return the array itself (for example, `.groups`) instead of iterating over it.

If the claim is a JSON array encoded as a string, for example `"groups": "[\"admin\",\"dev\"]"`, use `fromjson` in the filter to decode it into an array:

```yaml
access:
  acl_attribute_type: oauth_access_token
  access_token_claim_field: ".groups | fromjson"
```

With this filter, `admin` and `dev` each match the ACL as separate subjects.
Use `fromjson` only when the claim is a string. If the claim is already an array, the filter fails and the request returns `401 Unauthorized`.

#### Claim value types

The type of the claim value determines how {{site.ai_gateway}} builds subjects from it:

<!-- vale off -->
{% table %}
columns:
  - title: Claim value
    key: value
  - title: Subjects
    key: subjects
  - title: Result
    key: result
rows:
  - value: "Array of strings, numbers, or booleans, for example `[\"admin\", \"dev\"]`"
    subjects: "Each element is a separate subject. Elements aren't split on whitespace, so `[\"platform team\", \"dev\"]` gives the subjects `platform team` and `dev`. This also applies to an array that a jq filter returns, such as `.groups | fromjson`."
    result: Evaluated against the ACL.
  - value: "String, for example `\"platform team\"`"
    subjects: |
      The whole string is one subject. {{site.ai_gateway}} doesn't split strings on whitespace, so the ACL must list `platform team` exactly. A string that contains a JSON array, such as `"[\"admin\",\"dev\"]"`, is also one opaque subject unless you decode it with `fromjson`.
    result: Evaluated against the ACL.
  - value: Number or boolean
    subjects: "Converted to a string, for example `42` or `true`, and used as one subject."
    result: Evaluated against the ACL.
  - value: Missing top-level claim
    subjects: None
    result: "`401 Unauthorized`, logged as `claim field not found`."
  - value: "A jq filter that returns `null`, for example `.user.email` when `user` is missing"
    subjects: None
    result: "`401 Unauthorized`."
  - value: "Empty array, an array with only `null` elements, or an empty object `{}`"
    subjects: None
    result: "`401 Unauthorized`, logged as `no valid subjects found in claim`."
  - value: Non-empty object
    subjects: None
    result: "`401 Unauthorized`, logged as `object type claims are not supported for ACL`."
  - value: Array that contains objects or arrays
    subjects: None
    result: "`401 Unauthorized`, logged as `nested object/array in claim array is not supported`."
{% endtable %}
<!-- vale on -->

A `401` means {{site.ai_gateway}} couldn't build subjects from the claim, so it never evaluated the ACL.
A `403` means it evaluated the ACL and the subjects didn't pass.
This applies to `tools/list` too: if the claim can't be read, `tools/list` returns `401 Unauthorized`; if the claim is read but no tool passes the ACL, `tools/list` returns HTTP 200 with an empty tool list (`{"result":{"tools":[]}}`).

When a claim yields several subjects, {{site.ai_gateway}} checks each of them against the ACL as described in [ACL evaluation logic](#acl-evaluation-logic).

### Using AI Consumers and Groups in ACLs

When `access.acl_attribute_type` is `consumer`, you can gate access by individual [AI Consumers](/ai-gateway/entities/ai-consumer/) (using username, UUID, or custom ID) or by [AI Consumer Group](/ai-gateway/entities/ai-consumer-group/) membership. This flexibility lets you define rules at the right level: deny a specific user or allow a tier-based group.

Each ACL takes either an `allow` list or a `deny` list, not both. The runtime checks the authenticated AI Consumer's identity and group memberships against that list.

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

A request can carry several subjects, for example an AI Consumer and its AI Consumer Groups, or each element of an access token claim array.
The deny list blocks the request if any subject matches it, and the allow list admits the request if any subject matches it.
Deny takes precedence: if one subject is in the `deny` list and another is in the `allow` list, the request is rejected with `HTTP 403 Forbidden`.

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
1. The runtime returns an HTTP 200 response with only the tools the AI Consumer is allowed to access. If no tool passes the ACL, the list is empty. Denied tools are left out of the list; `tools/list` doesn't return `403`.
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
    Gateway-->>Client: HTTP 200, filtered tool list (empty if no tool is allowed)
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

## Schema

{% entity_schema %}
