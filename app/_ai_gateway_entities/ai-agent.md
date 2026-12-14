---
title: AI Agents
content_type: reference
entities:
  - ai-agent
products:
  - ai-gateway
min_version:
  ai-gateway: '2.0'
permalink: /ai-gateway/entities/ai-agent/
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
description: AI Agent entity used by {{site.ai_gateway}} for A2A and HTTP agent configurations.
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayAgent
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
  - text: A2A protocol specification
    url: https://a2aproject.github.io/A2A/
  - text: Set up a {{site.identity}} auth server for AI Agent authentication
    url: /ai-gateway/set-up-kong-identity-for-a2a/
  - text: Route A2A agent traffic through {{site.ai_gateway}}
    url: /ai-gateway/get-started-with-ai-agent/
  - text: AI Management roles and permissions
    url: /ai-management/roles-and-permissions/

faqs:
  - q: What's the difference between an `a2a` AI Agent and an `http` AI Agent?
    a: |
      An `a2a` AI Agent applies Agent-to-Agent protocol awareness (JSON-RPC and REST binding detection,
      agent-card URL rewriting, structured A2A telemetry) to traffic flowing to an upstream agent.
      An `http` AI Agent is a generic HTTP route to an upstream agent without A2A-specific processing.
      Use `a2a` when the upstream speaks the A2A protocol and you want observability tied to A2A
      task and message semantics.

  - q: Does the AI Agent entity modify request routing or aggregate responses?
    a: |
      No. The runtime behind an AI Agent operates as a transparent proxy. It detects A2A requests,
      records telemetry, and rewrites agent-card URLs to the gateway address. It does not change
      routing decisions, merge responses, or hold task state on behalf of clients.

  - q: Why is the agent-card URL rewritten?
    a: |
      A2A clients use agent-card responses (at `/.well-known/agent-card.json`) to discover where to
      send subsequent requests. Rewriting the [`url`](#schema-aigateway-agent-config-url) field, and any `additionalInterfaces[].url`
      fields on the agent card response, to the {{site.ai_gateway}} address means clients route follow-up traffic through the
      gateway instead of bypassing it. The rewrite honors `X-Forwarded-*` headers when the gateway
      sits behind a load balancer.

  - q: How does streaming work?
    a: |
      Server-sent events (`Content-Type: text/event-stream`) pass through chunk-by-chunk without
      buffering. The runtime counts SSE events, captures time-to-first-byte, and extracts task state
      from the final event for analytics. Latency is preserved.

  - q: How do I limit which AI Consumers can reach an AI Agent?
    a: |
      Set the [`access.acls`](#schema-aigateway-agent-access) field on the AI Agent with an allow list or a deny list. Each entry is a string that
      references an AI Consumer, AI Consumer Group, or Authenticated Group by name.

  - q: How do I authenticate requests to an AI Agent?
    a: |
      Reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) by name or id in the AI Agent's
      [`access.auth_strategies`](#schema-aigateway-agent-access) array, the same field used on AI Models. An AI Agent
      accepts up to one AI Auth Strategy reference. The AI Agent has its own top-level authentication
      mechanism, so attaching an authentication AI Policy directly to its `policies` field isn't supported.

  - q: How do I attach AI Policies to an AI Agent?
    a: |
      Configuration that applies to the AI Agent goes through the [AI Policy entity](/ai-gateway/entities/ai-policy/).
      Attach AI Policies to the AI Agent through its [`policies`](#schema-aigateway-agent-policies) field.

  - q: How do I authenticate to an upstream agent that requires AWS IAM (SigV4) signing?
    a: |
      Configure [`config.upstream.auth`](#schema-aigateway-agent-config-upstream) with `type: aws`. {{site.ai_gateway}}
      signs each proxied request using static IAM credentials, environment auto-detection, or an assumed role. This
      is separate from [`access.auth_strategies`](#schema-aigateway-agent-access), which authenticates inbound
      clients rather than outbound requests to the upstream agent. See [Upstream authentication](#upstream-authentication).

  - q: How do I connect to an upstream agent that requires mTLS or serves a certificate from a private CA?
    a: |
      Set [`config.certificates`](#schema-aigateway-agent-config-certificates) for mTLS, or [`config.ca_certificates`](#schema-aigateway-agent-config-ca-certificates) for a private CA.
      Both fields apply to `a2a` and `http` AI Agents.
      See [Upstream TLS](#upstream-tls).

---

## What is an AI Agent?

When you want to centrally manage agent routing, control access, and gain observability over agent traffic, use the AI Agent entity to expose upstream agents through {{site.ai_gateway}}. {{site.ai_gateway}}:

- Acts as a central point of contact for A2A clients
- Rewrites agent-card URLs so clients route through the gateway (not directly to agents)
- Enforces access controls via Access Control Lists (ACLs)
- Emits structured telemetry tied to agent operations.

The AI Agent entity supports two types: `a2a` for AI Agents that speak the [Agent-to-Agent protocol](https://a2aproject.github.io/A2A/), and `http` for standard HTTP AI Agents. See the [AI Agent types](#ai-agent-types) section for protocol-specific behavior and configuration guidance.

## Manage AI Agents

AI Agents can be created and managed through:

* {{site.konnect_short_name}} UI
* {{site.ai_gateway}} API: `/v1/ai-gateways/{aiGatewayId}/agents`
* [kongctl](/kongctl/)

{% include md/ai-gateway/v2/view-declarative-config.md entity="AI Agent" %}

For configuration examples and step-by-step setup instructions, see the following [Set up an AI Agent](#set-up-an-ai-agent) section.

What you can do with AI Agents in {{site.konnect_short_name}} depends on your [AI Management role](/ai-management/roles-and-permissions/#agents):

* Org Admins create, edit, and delete AI Agents.
* Team Managers and Individual Users can view AI Agents and request new ones with **Request an agent**. On an AI Agent's page, the **Connect** section has an example request. To call the AI Agent with your own key, see [Use a virtual key](/ai-access-management/virtual-keys/#use-a-virtual-key).

## AI Agent types

Choose an AI Agent type based on your upstream and observability needs. The [`type`](#schema-aigateway-agent-type) controls how requests are processed:

<!-- vale off -->
{% table %}
columns:
  - title: Type
    key: type
  - title: Use case
    key: use_case
rows:
  - type: "`a2a`"
    use_case: "Agents that speak the [Agent-to-Agent protocol](https://a2aproject.github.io/A2A/). {{site.ai_gateway}} applies protocol awareness, detects A2A requests (JSON-RPC and REST bindings), rewrites agent-card URLs to the gateway address, emits structured A2A telemetry, and extracts task metadata for analytics. Use when you want full observability tied to A2A semantics."
  - type: "`http`"
    use_case: "Standard HTTP agent endpoints. Requests pass through transparently as a generic HTTP proxy without A2A-specific processing. Use for upstream agents that don't implement A2A or when you need simple transparent proxying without protocol-aware behavior."
{% endtable %}
<!-- vale on -->

## Use cases for AI Agents

Common use cases for exposing agents through {{site.ai_gateway}}:

<!-- vale off -->
{% table %}
columns:
  - title: Use case
    key: use_case
  - title: Description
    key: description
rows:
  - use_case: "Observability and telemetry"
    description: "Emit structured A2A telemetry and extract task metadata for analytics. Track agent performance, request patterns, and error rates tied to A2A task semantics. Use for production agent deployments where visibility into agent traffic is critical. See [Logging and observability](#logging-and-observability) for details on telemetry collection and OpenTelemetry integration."
  - use_case: "Authentication and access control"
    description: "Require agents to authenticate clients through an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), using the `openid-connect` or `key-auth` auth strategy, before routing requests. Restrict which [AI Consumers](/ai-gateway/entities/ai-consumer/) or [AI Consumer Groups](/ai-gateway/entities/ai-consumer-group/) can reach specific agents via ACLs."
  - use_case: "Rate limiting"
    description: "Enforce per-agent or per-consumer rate limits to prevent overload and manage agent resource usage. Use [AI Rate Limiting Advanced](/ai-gateway/policies/ai-rate-limiting-advanced/) to set token or request quotas per consumer."
  - use_case: "Policy enforcement"
    description: "Attach [AI Policies](/ai-gateway/entities/ai-policy/) to agents for request transformation, PII detection, input validation, and request logging. Layer security and governance controls on agent traffic."
  - use_case: "Centralized discovery"
    description: "Provide A2A clients with a single, stable gateway endpoint (via agent-card URL rewriting) instead of having them discover and connect directly to agent instances."
  - use_case: "AWS-native upstream agents"
    description: "Authenticate to upstream agents that only accept AWS IAM (SigV4) signed requests, such as an agent hosted on Amazon Bedrock AgentCore Runtime or fronted by an IAM-protected Amazon API Gateway, using [`config.upstream.auth`](#schema-aigateway-agent-config-upstream). See [Upstream authentication](#upstream-authentication)."
  - use_case: "Regional replicas and failover"
    description: |
      Run the same agent in more than one region or availability zone and expose it as a single AI Agent.
      {{site.ai_gateway}} spreads requests across the replicas and sends them only to replicas that respond.
      See [Load balancing and failover](#load-balancing-and-failover).
{% endtable %}
<!-- vale on -->

## How A2A traffic flows

When an Agent has type `a2a`, proxied traffic is processed in four phases:

1. **Access**. Detects whether the request is an A2A operation (JSON-RPC or REST binding). This starts an [OpenTelemetry span](/ai-gateway/llm-open-telemetry/#a2a-span-attributes), and records the request body for payload logging if that's enabled.
1. **Header filter**. Detects streaming responses (`Content-Type: text/event-stream`) and records time to first byte. Buffers agent-card responses for URL rewriting.
1. **Body filter**. Streams SSE chunks through to the client without buffering. Buffers non-streaming responses to extract task metadata. Rewrites agent-card URLs to the gateway address. Emits analytics at end of response.
1. **Log**. Finalizes the OpenTelemetry span with task state, task ID, and any error information.

Non-A2A traffic, and traffic to `http` Agents, is proxied without these steps.

## Routing configuration

Beyond the [`url`](#schema-aigateway-agent-config-url) field, AI Agents can define HTTP routing rules through [`config.route`](#schema-aigateway-agent-config-route). This allows you to match requests by method, path, host, and other HTTP patterns. Use [`route`](#schema-aigateway-agent-config-route) when you need fine-grained control over which traffic reaches the AI Agent. If only a URL is needed, the [`url`](#schema-aigateway-agent-config-url) field is simpler.

<!-- vale off -->
{% mermaid %}
sequenceDiagram
    autonumber
    participant Client as A2A Client
    participant Gateway as {{site.ai_gateway}}<br>(Agent)
    participant Agent as Upstream A2A Agent

    Client->>Gateway: A2A request (JSON-RPC or REST)
    Note over Gateway: Detect A2A binding and method<br>Start OTel span (if logging enabled)

    Gateway->>Agent: Proxied request<br>(Accept-Encoding removed if logging enabled)

    alt Streaming response (SSE)
        Agent-->>Gateway: text/event-stream chunks
        Note over Gateway: Pass through each chunk<br>Count SSE events, track TTFB
        Gateway-->>Client: SSE chunks (unchanged)
        Note over Gateway: On final chunk:<br>Extract task state, set analytics
    else Non-streaming response
        Agent->>Gateway: JSON response
        Note over Gateway: Buffer response<br>Extract task metadata
        Gateway->>Client: Response (unchanged)
    end

    Note over Gateway: Finish OTel span<br>Emit ai.a2a metrics to log plugins
{% endmermaid %}
<!-- vale on -->

## Core A2A protocol elements

A2A defines the communication elements between agents. The {{site.ai_gateway}} runtime surfaces data tied to these elements in log output and OpenTelemetry spans for `a2a` Agents.

{% table %}
columns:
  - title: Element
    key: element
  - title: Description
    key: description
  - title: Purpose
    key: purpose
rows:
  - element: Agent Card
    description: A JSON metadata document describing an agent's identity, capabilities, endpoint, skills, and authentication requirements.
    purpose: Enables clients to discover agents and understand how to interact with them.
  - element: Task
    description: A stateful unit of work initiated by an agent, with a unique ID and defined lifecycle.
    purpose: Tracks long-running operations and supports multi-turn interactions.
  - element: Message
    description: A single turn of communication between a client and an agent, containing content and a role (`user` or `agent`).
    purpose: Conveys instructions, context, questions, answers, or status updates that are not formal artifacts.
  - element: Part
    description: The fundamental content container (for example, `TextPart`, `FilePart`, `DataPart`) used within messages and artifacts.
    purpose: Provides flexibility for agents to exchange different content types within messages and artifacts.
  - element: Artifact
    description: A tangible output generated by an agent during a task (for example, a document, image, or structured data).
    purpose: Carries the concrete output of a task in a structured, retrievable form.
{% endtable %}

### Protocol detection

A2A traffic is auto-detected per request and non-A2A traffic passes through without overhead.

#### REST binding

Detection anchors to the end of the request path, so any prefix added by the route is ignored. For example, both `/v1/message:send` and `/api/agents/v1/message:send` match `SendMessage`:

<!-- vale off -->
{% table %}
columns:
  - title: HTTP method
    key: method
  - title: Path suffix
    key: path
  - title: A2A operation
    key: operation
  - title: Canonical method
    key: canonical
rows:
  - method: "`POST`"
    path: "`/v1/message:send`"
    operation: SendMessage
    canonical: "`message/send`"
  - method: "`POST`"
    path: "`/v1/message:stream`"
    operation: SendStreamingMessage
    canonical: "`message/stream`"
  - method: "`GET`"
    path: "`/.well-known/agent-card.json`"
    operation: GetAgentCard
    canonical: "`agent/getCard`"
  - method: "`GET`"
    path: "`/v1/extendedAgentCard`"
    operation: GetExtendedAgentCard
    canonical: "`agent/getExtendedAgentCard`"
  - method: "`GET`"
    path: "`/v1/tasks/{id}`"
    operation: GetTask
    canonical: "`tasks/get`"
  - method: "`GET`"
    path: "`/v1/tasks`"
    operation: ListTasks
    canonical: "`tasks/list`"
  - method: "`POST`"
    path: "`/v1/tasks/{id}:cancel`"
    operation: CancelTask
    canonical: "`tasks/cancel`"
  - method: "`POST`"
    path: "`/v1/tasks/{id}:subscribe`"
    operation: SubscribeToTask
    canonical: "`tasks/resubscribe`"
  - method: "`POST`"
    path: "`/v1/tasks`"
    operation: ListTasks
    canonical: "`tasks/list`"
{% endtable %}
<!-- vale on -->

The canonical method name is what appears in OpenTelemetry span attributes and log output.

#### JSON-RPC binding

Detected by the `"jsonrpc"` field in the request body, combined with a recognized A2A method name or an `A2A-Version` request header. Recognized methods include `message/send`, `message/stream`, `tasks/get`, `tasks/list`, `tasks/cancel`, `tasks/resubscribe`, the `tasks/pushNotificationConfig/*` family, and `agent/getExtendedAgentCard`.

A request carrying an `A2A-Version` header is treated as JSON-RPC even if the method isn't in the recognized list. When an unknown method is accepted this way, the `method` field in log output is recorded as `"unknown"` to bound metric cardinality. The OpenTelemetry span's `kong.a2a.operation` attribute still receives the actual method name.

### Agent-card URL rewriting

When an upstream agent returns an agent card, the runtime rewrites the [`url`](#schema-aigateway-agent-config-url) field, and any `additionalInterfaces[].url` fields, to the {{site.ai_gateway}} address. A2A clients then discover the gateway as the canonical endpoint instead of contacting the upstream directly. The rewrite uses `X-Forwarded-*` headers to construct the correct scheme, host, and port when the gateway is deployed behind a load balancer or reverse proxy.

## Logging and observability

For `a2a` type AI Agents, {{site.ai_gateway}} automatically emits structured A2A telemetry to track agent performance, debug issues, and monitor A2A traffic patterns. This telemetry flows to {{site.konnect_short_name}} analytics, logging plugins, and OpenTelemetry for full visibility into agent operations, with no separate toggle required.

The telemetry data is emitted into the `ai.a2a` namespace (consumed by {{site.konnect_short_name}} analytics and logging AI Policies) and creates a `kong.a2a` child span when you've configured [{{site.base_gateway}} tracing](/gateway/tracing/). For the canonical metric and attribute list, see [A2A metrics](/ai-gateway/ai-otel-metrics/#a2a-metrics).

{:.info}
> For `a2a` type Agents, the runtime removes the `Accept-Encoding` request header before forwarding
> to the upstream. This prevents compressed responses that the runtime can't parse for metadata
> extraction.

Payload logging additionally captures request and response bodies. Payloads are truncated at the configured payload size limit.

{:.warning}
> Payload logging may expose sensitive data. Only enable it when you're prepared to handle
> request and response bodies in your logging pipeline.

You can view A2A analytics in {{site.konnect_short_name}} Explorer and Dashboards through the [Agentic usage analytics](/observability/explorer/?tab=agentic-usage#metrics) view.

### Log output fields

{% include md/ai-gateway/v2/log-output-fields.md %}

### OpenTelemetry span attributes

For `a2a` type Agents, when {{site.base_gateway}} tracing is configured, the runtime creates a `kong.a2a` child span with the following attributes:

{% include md/ai-gateway/v2/otel-span-attributes.md %}

## Access control

To restrict which AI Consumers or teams can reach a specific agent, use ACLs. The [`access.acls`](#schema-aigateway-agent-access) field defines either an `allow` or a `deny` list of identities that can access the agent. Each entry references an [AI Consumer](/ai-gateway/entities/ai-consumer/), [AI Consumer Group](/ai-gateway/entities/ai-consumer-group/), or Authenticated Group by name. An Authenticated Group is a dynamic group representing all consumers authenticated via a specific OAuth2 scope or claim. Access is enforced before traffic reaches the upstream agent.

For per-request authentication and identity validation, reference an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) in the [`access.auth_strategies`](#schema-aigateway-agent-access) array, the same way you would for an [AI Model](/ai-gateway/entities/ai-model/#access-control). The AI Agent has its own top-level authentication mechanism: you configure the authentication through AI Auth Strategies. See [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes) for details.

An AI Agent accepts up to one AI Auth Strategy reference. ACLs are evaluated only after the AI Consumer's identity is resolved through this authentication step.

### CEL-based ACLs

{% include md/ai-gateway/v2/cel-acls.md entity="AI Agent" anchor="#schema-aigateway-agent-access" %}

## Upstream authentication

Access control and AI Auth Strategies govern who can reach the AI Agent. Separately, [`config.upstream.auth`](#schema-aigateway-agent-config-upstream) controls how {{site.ai_gateway}} authenticates itself to the upstream agent. By default, {{site.ai_gateway}} proxies requests without adding credentials.

Some upstream agents don't accept bearer tokens or API keys at all, and only accept requests signed with AWS IAM (SigV4), such as an agent hosted on [Amazon Bedrock AgentCore Runtime](https://aws.amazon.com/bedrock/agentcore/) or fronted by an IAM-protected Amazon API Gateway. For these, set `config.upstream.auth.type` to `aws`.

{{site.ai_gateway}} signs each proxied request using the credentials you provide:

* Static IAM user credentials, `access_key_id` and `secret_access_key`, optionally paired with a `session_token` for temporary credentials.
Environment auto-detection when you omit `access_key_id` and `secret_access_key`, for example, an EC2 instance profile or environment variables.
* Role assumption through `assume_role_arn` and `role_session_name`, layered on top of either credential source. Recommended for production use and cross-account access.

Set `region` to override the region. Otherwise, {{site.ai_gateway}} infers from the environment, and `sts_endpoint_url` to use a custom AWS STS endpoint when assuming a role.

{:.info}
> `secret_access_key` and `session_token` are write-only and [referenceable](/gateway/entities/vault/#how-do-i-reference-secrets-stored-in-a-vault)
> fields. Store them in a vault instead of in plaintext.

```yaml
config:
  url: https://agent.execute-api.us-east-1.amazonaws.com/prod
  upstream:
    auth:
      type: aws
      region: us-east-1
      assume_role_arn: arn:aws:iam::123456789012:role/agent-access
      role_session_name: kong-ai-gateway
```

`config.upstream` is available regardless of the AI Agent's [`type`](#schema-aigateway-agent-type); it applies to `a2a` and `http` Agents alike.

## Upstream TLS

{% include md/ai-gateway/v2/upstream-tls.md name='AI Agent' schema_prefix='schema-aigateway-agent-config' %}

These fields apply to both `a2a` and `http` AI Agents.

In the following example, the AI Agent presents the `agent-client-cert` certificate to the upstream and verifies the upstream against the `kongair-internal-root-ca` CA:

```yaml
config:
  url: https://booking-agent.internal.kongair.com
  certificates:
    - agent-client-cert
  ca_certificates:
    - kongair-internal-root-ca
```

## Load balancing and failover

An AI Agent with a single upstream agent has a single point of failure.
When the upstream agent is slow or its region has an outage, every client of the AI Agent is affected.
To avoid this, run the upstream agent in more than one place, for example in several regions for latency or data residency, or as a primary with a standby, and define [`config.targets`](#schema-aigateway-agent-config-targets) instead of a single [`config.url`](#schema-aigateway-agent-config-url).
{{site.ai_gateway}} then distributes requests across the targets and stops sending traffic to a target that isn't responding.

Set either `config.url` or `config.targets`. An AI Agent can't use both.
AI Agents that use `config.url` continue to work without changes.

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
    how: "Add one target for each replica and use `round-robin`. Give each target a [`weight`](#schema-aigateway-agent-config-targets) that reflects its capacity, for example `100` for a large region and `50` for a smaller one."
  - goal: "Roll out a new version gradually"
    how: "Add the current and the new deployment as targets and give the new one a small weight, such as `90` and `10`. Raise the weight as you gain confidence."
  - goal: "Keep a standby for outages"
    how: "Set `failover: true` on the standby target. It receives traffic only when all regular targets are unavailable."
  - goal: "Send each client to the fastest replica"
    how: "Use `lowest-latency` so {{site.ai_gateway}} sends requests to the target with the lowest response time."
  - goal: "Keep a session on the same replica"
    how: "Use `consistent-hashing` and hash on a header that identifies the session or user, so repeated requests reach the same target."
{% endtable %}
<!-- vale on -->

### Choose an algorithm

The balancer algorithm, set in [`config.balancer.algorithm`](#schema-aigateway-agent-config-balancer), determines which target receives each request.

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
    use: "Long-running agent tasks and streaming responses, where some requests keep a connection open much longer than others. New requests go to the target with the fewest open connections."
  - algorithm: "`lowest-latency`"
    use: "Replicas in different regions, where the closest or least busy one should serve most traffic."
  - algorithm: "`consistent-hashing`"
    use: "Upstream agents that keep session state in memory. Requests with the same value in the [`hash_on_header`](#schema-aigateway-agent-config-balancer-hash-on-header) header always go to the same target."
{% endtable %}
<!-- vale on -->

[Session affinity](/ai-gateway/entities/ai-model/#schema-aigateway-model-config-balancer-session-affinity) is available only on AI Models, so use `consistent-hashing` to keep requests on one target for an AI Agent.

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

### Example

In the following example, the AI Agent serves traffic from two regional replicas, with a larger share going to the US region, and keeps a standby in a third region:

{% entity_example %}
type: agent
formats:
  - konnect-api
data:
  display_name: KongAir Flight Booking Agent
  name: kongair-flight-booking-agent
  type: a2a
  config:
    targets:
      - address: booking-agent-us.internal.kongair.com:443
        weight: 100
      - address: booking-agent-eu.internal.kongair.com:443
        weight: 50
      - address: booking-agent-standby.internal.kongair.com:443
        failover: true
    balancer:
      algorithm: round-robin
    route:
      paths:
        - /kongair-flight-booking
{% endentity_example %}

## Attach AI Policies

To enforce security, transformation, or governance controls on agent traffic (for example, request validation, PII detection, request logging), attach [AI Policies](/ai-gateway/entities/ai-policy/) to the agent. Add policy names or IDs to the AI Agent's [`policies`](#schema-aigateway-agent-policies) field. Multiple AI Policies can attach to one AI Agent; each runs independently in the request lifecycle.

For available policy types and configuration, see the [AI Policy entity](/ai-gateway/entities/ai-policy/) reference.

## Set up an Agent

Before creating an AI Agent with access restrictions, create an AI Consumer Group to reference in [`access.acls`](#schema-aigateway-agent-access).
This example references a group named `internal-teams`. See [Set up an AI Consumer Group](/ai-gateway/entities/ai-consumer-group/#set-up-an-ai-consumer-group) to create it, or substitute the name of your own AI Consumer, AI Consumer Group, or Authenticated Group in `access.acls.allow`.

The following example creates an `a2a` Agent that proxies traffic to an upstream A2A agent at `https://booking-agent.internal.kongair.com`, with access restricted to the `internal-teams` Consumer Group.

{:.info}
> This example proxies to a placeholder upstream at `https://booking-agent.internal.kongair.com`. Substitute the URL of your own running A2A agent in [`config.url`](#schema-aigateway-agent-config-url). Because this Agent has `type: a2a`, requests must use the A2A JSON-RPC envelope (`jsonrpc: "2.0"`, `id`, `method: "message/send"`, `params.message` with `kind` and `messageId`). A flat `{"message": {...}}` body without that envelope is rejected by the upstream agent itself (for example, `"Invalid Request: jsonrpc must be 2.0"`), not by {{site.ai_gateway}}.

{% entity_example %}
type: agent
data:
  display_name: KongAir Flight Booking Agent
  name: kongair-flight-booking-agent
  type: a2a
  access:
    acls:
      allow:
        - internal-teams
  policies: []
  config:
    url: https://booking-agent.internal.kongair.com
    route:
      paths:
        - /kongair-flight-booking
    logging:
      payloads: false
      max_payload_size: 1048576
{% endentity_example %}

## Schema

{% entity_schema %}
