---
title: AI Models
content_type: reference
entities:
  - ai-model
products:
  - ai-gateway
min_version:
  ai-gateway: '2.0'
permalink: /ai-gateway/entities/ai-model/
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
description: AI Models registered with the {{site.ai_gateway}}.
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayModel
works_on:
  - on-prem
  - konnect
tools:
  - konnect-api
  - kongctl
related_resources:
  - text: About {{site.ai_gateway}}
    url: /ai-gateway/
  - text: "{{site.ai_gateway}} providers"
    url: /ai-gateway/ai-providers/
  - text: Load balancing
    url: /ai-gateway/load-balancing/
  - text: AI Model Provider entity
    url: /ai-gateway/entities/ai-model-provider/
  - text: AI Auth Strategy entity
    url: /ai-gateway/entities/ai-auth-strategy/
  - text: OpenID Connect authentication with {{site.ai_gateway}} 2.0
    url: /ai-gateway/openid-connect/
  - text: AI Policy entity
    url: /ai-gateway/entities/ai-policy/
  - text: "{{site.ai_gateway}} entities"
    url: /ai-gateway/entities/
  - text: AI Consumer Group entity
    url: /ai-gateway/entities/ai-consumer-group/
  - text: AI Management roles and permissions
    url: /ai-management/roles-and-permissions/
faqs:
  - q: What's the difference between an AI Model entity and an AI Policy entity?
    a: |
      An AI Model entity is the first-class {{site.ai_gateway}} entity you declare through the {{site.konnect_short_name}} API and UI.
      It defines routing, capabilities, and load balancing. An AI Policy is a reusable configuration that adds behavior (like caching or guardrails) to an AI Model or other entity.
      You declare each separately and reference AI Policies in AI Model configurations.

  - q: What happens when I update an AI Model?
    a: |
      {{site.ai_gateway}} deletes the AI Model's derived primitives and recreates them from the updated entity state, all within a single database transaction.
      On failure, the transaction rolls back and no partial state is written.

  - q: Can I apply the same configuration to multiple AI Models?
    a: |
      Yes, by referencing the same AI Policy in each AI Model configuration. See [AI Policy entity](/ai-gateway/entities/ai-policy/) for details.

  - q: How do I limit which AI Consumers can reach an AI Model?
    a: |
      Set the [`access.acls`](#schema-aigateway-model-access) field on the AI Model with an allow list or a deny list.
      Each entry is a string that references an AI Consumer, AI Consumer Group, or Authenticated Group by name.

  - q: Does the AI Model entity store AI Model Provider credentials?
    a: |
      No. AI Model Provider credentials live on the [AI Model Provider entity](/ai-gateway/entities/ai-model-provider/) and are materialized into the underlying primitives at AI Model creation time.
      Updating an AI Model Provider propagates the credential change to all AI Models that reference it.

  - q: Can a client override the model name from the request body?
    a: |
      By default, no. Clients must send the `name` of the AI Model in the `model` field, not the upstream model name. A request with any other value fails.
      To accept a client-side alias, configure [`config.route.model`](/ai-gateway/entities/ai-model/#schema-aigateway-model-config-route-model) with a routing rule. Clients can then send the alias value in the request body, a header, or the path instead of the AI Model name. See [Request routing rules](#request-routing-rules) for details and examples.

  - q: Can a client override `temperature`, `top_p`, or `top_k` from the request?
    a: |
      Yes. Values for `temperature`, `top_p`, and `top_k` in the request take precedence over the per-target configuration declared on [`targets[].config`](#schema-aigateway-model-targets).

  - q: Which algorithm does `lowest-latency` use to pick the fastest target?
    a: |
      Exponentially Weighted Moving Average (EWMA). EWMA continuously updates with every response, weighting recent observations more heavily, so older latencies decay over time but still contribute. There is no fixed learning-phase window.

  - q: Does the load balancer keep probing slower targets after picking a winner?
    a: |
      Yes. EWMA ensures every target continues to receive a small share of traffic (typically 0.1% to 5%, depending on the latency gap). This ongoing probing lets the load balancer adapt if a previously slower target becomes faster.

---

## What is an AI Model?

The AI Model entity gives clients a single endpoint for one or more upstream LLMs through {{site.ai_gateway}}. Callers don't need to know which AI Provider or model handles the request. Use AI Models to:
* [Expose multiple LLM providers](#targets) behind one endpoint
* [Load-balance traffic](#load-balancing) across them
* [Add observability](#logging-and-observability) to model traffic
* [Attach policies](#attach-ai-policies) for security and transformation

An AI Model declares which capabilities it exposes (like `generate` or `embeddings`), which upstream LLM models it routes to via [AI Model Providers](/ai-gateway/entities/ai-model-provider/), and how requests are distributed and logged. Consumer authentication is configured through [AI Auth Strategies](/ai-gateway/entities/ai-auth-strategy/) on the model.

## Manage AI Models

AI Models can be created and managed through:

* {{site.konnect_short_name}} UI
* {{site.ai_gateway}} API: `/v1/ai-gateways/{aiGatewayId}/models`
* [kongctl](/kongctl/)

{% include md/ai-gateway/v2/view-declarative-config.md entity="AI Model" %}

For configuration examples and step-by-step setup instructions, see [Set up an AI Model](#set-up-an-ai-model).

What you can do with AI Models in {{site.konnect_short_name}} depends on your [AI Management role](/ai-management/roles-and-permissions/#models):

* Org Admins create, edit, and delete AI Models.
* Team Managers and Individual Users can view AI Models and request new ones with **Request a model**. On an AI Model's page, the **Connect** section has an example request. To call the AI Model with your own key, see [Use a virtual key](/ai-access-management/virtual-keys/#use-a-virtual-key).
* When [access rules](/ai-gateway/policies/access-policy-engine/) deny a Team Manager or Individual User an AI Model, the **Models** page shows a lock icon next to it, and the user can [request access](/ai-management/roles-and-permissions/#request-access-to-an-ai-model-or-ai-mcp-server).

## How it works

At request time, the AI Model mediates traffic between clients and upstream AI Provider APIs:

1. Translates between the request and response format chosen for the AI Model and the upstream AI Provider's native format.
1. Resolves upstream connection coordinates (protocol, host, port, path, HTTP method) from the selected target and its [AI Model Provider](/ai-gateway/entities/ai-model-provider/), unless the target is a self-hosted model.
1. Authenticates to the upstream LLM service using credentials stored on the [AI Model Provider](/ai-gateway/entities/ai-model-provider/) entity.
1. Decorates the upstream request with per-target configuration (for example, temperature or token-limit overrides) declared on [`targets[].config`](#schema-aigateway-model-targets).
1. Records usage statistics (tokens, cost, latency) for attached log AI Policies, and optionally the full request and response when payload logging is enabled.
1. Fulfills requests to self-hosted models using the supported native format transformations.

A single AI Model can expose multiple upstream AI Providers behind a consistent client-facing format, so callers don't change their request shape when the underlying AI Provider changes.

## Model lifecycle

When you create or update an AI Model, {{site.ai_gateway}} provisions the necessary runtime resources and applies the configuration atomically. Credentials are sourced from the [AI Model Provider](/ai-gateway/entities/ai-model-provider/) entity that the AI Model's [`targets`](#schema-aigateway-model-targets) reference at model creation time. If you update the AI Model Provider's credentials later, those changes automatically propagate to all AI Models that use it.

An AI Model is a managed entity. {{site.ai_gateway}} owns its runtime configuration. Direct modifications through other APIs are not supported. To change an AI Model's configuration, update the AI Model entity directly.

## Capabilities

When you expose an AI Model, you choose which AI capabilities it provides through the [`capabilities`](#schema-aigateway-model-capabilities) field. The [`type`](#schema-aigateway-model-type) you select determines which capabilities are available:

* **`model` type**: for synchronous request/response workloads. Available capabilities: `generate`, `agentic`, `embeddings`, `audio/speech`, `audio/transcription`, `audio/translation`, `image`, `video`, `realtime`, `rerank`, `decisions`.
* **`api` type**: for asynchronous batch processing. Available capabilities: `batches`, `files`, `skills`.

The `decisions` capability works with the default `openai` format on OpenAI and Azure OpenAI, and with the native `typesafe` format on TypeSafe AI and Fireworks AI. See [Configure an OpenAI Decisions model](/ai-gateway/ai-providers/openai/#configure-an-openai-decisions-model) for the OpenAI request shape.

Not every LLM service supports every capability. The set of capabilities you can declare on an AI Model depends on what the AI Model Provider in [`targets`](#schema-aigateway-model-targets) exposes. See [{{site.ai_gateway}} providers](/ai-gateway/ai-providers/) for per-provider details.

<!-- vale off -->
{% table %}
columns:
  - title: Capability
    key: capability
  - title: Default OpenAI path
    key: path
  - title: Description
    key: description
rows:
  - capability: "`generate`"
    path: "`/chat/completions`, `/completions`"
    description: Text generation and conversational responses from generative models.
  - capability: "`agentic`"
    path: "`/assistants`, `/responses`"
    description: Persistent tool-using agents with state management and metadata.
  - capability: "`embeddings`"
    path: "`/embeddings`"
    description: Vector representations for semantic search and similarity matching.
  - capability: "`audio/speech`"
    path: "`/audio/speech`"
    description: Text-to-speech synthesis.
  - capability: "`audio/transcription`"
    path: "`/audio/transcriptions`"
    description: Speech-to-text conversion.
  - capability: "`audio/translation`"
    path: "`/audio/translations`"
    description: Audio translation between languages.
  - capability: "`image`"
    path: "`/images/generations`, `/images/edits`"
    description: Generate or edit images from text prompts.
  - capability: "`video`"
    path: "`/videos`"
    description: Generate videos from text prompts.
  - capability: "`realtime`"
    path: "`/realtime`"
    description: Bidirectional WebSocket streaming for low-latency interactive sessions.
  - capability: "`rerank`"
    path: "`/rerank`"
    description: Rank documents by relevance to a query.
  - capability: "`batches`"
    path: "`/batches`"
    description: Asynchronous bulk LLM requests for long workloads.
  - capability: "`files`"
    path: "`/files`"
    description: File uploads for long documents and structured input.
  - capability: "`skills`"
    path: "`/skills`"
    description: Create, manage, and download reusable skill bundles hosted with the provider.
{% endtable %}
<!-- vale on -->

### Expose all capabilities

To expose every capability that the AI Model's [`type`](#schema-aigateway-model-type) and providers support, set `capabilities` to `["*"]`. You don't have to list each capability, and new capabilities that a later release adds are included automatically.

* A `model` type AI Model exposes all `model` capabilities.
* An `api` type AI Model exposes only `batches` and `files`. The `skills` capability is never selected by `*` and must be listed explicitly.
* Capabilities that the provider doesn't support, or that the data plane version doesn't support, are omitted.
* If you list other values next to `*`, they are ignored.

An empty or absent `capabilities` list still exposes no capabilities. You must set `*` explicitly.

{:.warning}
> A wildcard AI Model can create many routes. For example, an AI Model with `capabilities: ["*"]` and `formats: [{type: "*"}]` on an OpenAI provider creates approximately 25 routes. These routes use every path under the AI Model's base path, and they can conflict with an AI MCP Server or AI Agent that uses the same path.

## Request and response formats

By default, AI Models expose all endpoints using OpenAI-compatible format. {{site.ai_gateway}} provides a single, standardized interface across all providers, so you can swap providers (OpenAI, Anthropic, self-hosted, etc.) without changing client code or integration logic.

The [`formats`](#schema-aigateway-model-formats) array lets you control the request and response format. Each entry has a `type` that selects the format. The default `openai` format translates upstream provider responses into the OpenAI shape, so clients use one API format regardless of provider.

If you need the provider's native format instead, set [`formats[].type`](#schema-aigateway-model-formats-type) to a non-OpenAI value. The AI Model passes requests upstream without conversion, while {{site.ai_gateway}} continues to provide analytics, logging, and cost calculation. You can also customize the endpoint paths through [`config.route.paths`](#schema-aigateway-model-config-route-paths) if needed.

<!-- vale off -->
{% table %}
columns:
  - title: Format
    key: format
  - title: Provider
    key: provider
  - title: Native capabilities
    key: capabilities
rows:
  - format: "`openai`"
    provider: All supported providers (default)
    capabilities: Translates between OpenAI request and response shapes and the upstream provider format.
  - format: "`anthropic`"
    provider: "[Anthropic](/ai-gateway/ai-providers/anthropic/#supported-native-llm-formats-for-anthropic)"
    capabilities: Messages, batch processing, skills management.
  - format: "`bedrock`"
    provider: "[Amazon Bedrock](/ai-gateway/ai-providers/bedrock/#supported-native-llm-formats-for-amazon-bedrock)"
    capabilities: Converse, RAG (RetrieveAndGenerate), reranking, async invocation.
  - format: "`cohere`"
    provider: "[Cohere](/ai-gateway/ai-providers/cohere/#supported-native-llm-formats-for-cohere)"
    capabilities: Reranking.
  - format: "`gemini`"
    provider: "[Gemini](/ai-gateway/ai-providers/gemini/#supported-native-llm-formats-for-gemini) (Standard and Enterprise)"
    capabilities: Content generation, embeddings, batches, file uploads, reranking, long-running predictions.
  - format: "`huggingface`"
    provider: "[Hugging Face](/ai-gateway/ai-providers/huggingface/#supported-native-llm-formats-for-hugging-face)"
    capabilities: Text generation, streaming.
  - format: "`typesafe`"
    provider: "[TypeSafe AI](/ai-gateway/ai-providers/typesafe/#supported-native-llm-formats-for-typesafe-ai)"
    capabilities: "Decisions (native format required)."
  - format: "`passthrough`"
    provider: Any upstream
    capabilities: Forwards request and response bodies byte-for-byte, without parsing or transformation.
{% endtable %}
<!-- vale on -->

When a native format is set, only the corresponding provider is supported with its specific APIs.

### Expose all formats

To accept every API format, set `formats` to `[{type: "*"}]`. Combined with [`capabilities: ["*"]`](#expose-all-capabilities), the AI Model listens on every {{site.ai_gateway}} endpoint:

```yaml
capabilities: ["*"]
formats:
  - type: "*"
```

The `*` format has the following behavior:

* It selects every format in the preceding table except `passthrough`, which can't be combined with other formats. Formats that the data plane version doesn't support are omitted. For example, `typesafe` is selected only if you're running {{site.ai_gateway}} 2.2 or later.
* If you list other formats next to `*`, they are ignored.
* An absent or empty `formats` list still defaults to `openai`.
* Your provider must support the formats that `*` selects. A provider might not support every format.

### Use multiple formats

An AI Model can list more than one format. It then exposes the capabilities of each format, so clients can call the same AI Model with different API shapes. For example, the following AI Model serves all capabilities for both the `openai` and `cohere` formats:

```yaml
capabilities: ["*"]
formats:
  - type: openai
  - type: cohere
```

If you set explicit capabilities, a capability that no listed format supports is rejected. A capability that only some of the listed formats serve is exposed for those formats only.

When two formats serve the same path, for example `realtime` on `/realtime` for `openai` and `gemini`, the AI Model keeps the endpoint of the `openai` format. If you list formats and capabilities explicitly, you get a routing conflict warning for the endpoint that is omitted.

### Passthrough

If your upstream exposes a format {{site.ai_gateway}} doesn't recognize, set `formats[].type` to `passthrough`. Request and response bodies are forwarded byte-for-byte, without `Content-Type` enforcement or schema validation.

Passthrough keeps upstream provider authentication, AI Consumer identity, request-count rate limiting, and logging. For more information, see [Passthrough format in {{site.ai_gateway}}](/ai-gateway/passthrough/).

## Targets

An AI Model is a virtual model: it exposes a single [`config.route`](#schema-aigateway-model-config-route) configuration and one set of capabilities, then distributes requests across one or more concrete upstream models declared in its [`targets`](#schema-aigateway-model-targets) array. Each entry represents a single upstream model instance with one URL.

For each target, you provide the upstream model name (for example, `gpt-4o`) and reference the AI Model Provider to use by its `name`. Each target can also apply settings such as [`temperature`](#schema-aigateway-target-config-temperature), [`max_tokens`](#schema-aigateway-target-config-max-tokens), [`input_cost`](#schema-aigateway-target-config-input-cost), and [`output_cost`](#schema-aigateway-target-config-output-cost). For providers with cache, context-window, or service-tier pricing, a target also accepts `cache_read_cost`, `cache_write_cost`, `cache_write_cost_list`, `context_window_factor`, and `service_tier_factor`. See [Model cost management](/ai-gateway/model-cost-management/) for how these fields combine to calculate a request's cost.

There's no separate target entity or endpoint. Targets are managed only as nested data inside an AI Model, through the same AI Model API surface used to create, update, and delete the parent. Adding, removing, or modifying a target is an update to the AI Model itself.

## Load balancing

An AI Model routes to a single target by default. You can add more than one target when you want redundancy, fallback between providers, or cost and latency optimization. When you have multiple targets, configure [`config.balancer`](#schema-aigateway-model-config-balancer) to distribute requests according to a load balancing algorithm.

When an AI Model has more than one target, the [load balancer](#schema-aigateway-model-config-balancer) sits between the virtual model and its targets, distributing requests according to `config.balancer`. For algorithm details, selection guidance, and tuning, see [Load balancing](/ai-gateway/load-balancing/).

### Algorithms

The [`algorithm`](#schema-aigateway-model-config-balancer-algorithm) field lets you choose how to distribute requests across target models based on your priorities. Select a strategy to optimize for cost, latency, even distribution, or failover behavior.


<!-- vale off -->
{% table %}
columns:
  - title: Algorithm
    key: algorithm
  - title: Behavior
    key: behavior
rows:
  - algorithm: "`round-robin`"
    behavior: Weighted traffic distribution across targets.
  - algorithm: "`consistent-hashing`"
    behavior: Sticky sessions based on header values.
  - algorithm: "`least-connections`"
    behavior: Route to backends with spare capacity.
  - algorithm: "`lowest-latency`"
    behavior: Route to the fastest-responding model.
  - algorithm: "`lowest-usage`"
    behavior: Route based on token counts or cost.
  - algorithm: "`semantic`"
    behavior: Route based on prompt-to-model similarity.
  - algorithm: "`priority`"
    behavior: Tiered failover across model groups.
{% endtable %}
<!-- vale on -->

### Session affinity

Session affinity ([`config.balancer.session_affinity`])(#schema-aigateway-model-config-balancer-session-affinity)  ensures conversations continue to use the same model instead of switching to a new model based on load balancing settings. 
This preserves provider prompt-cache savings while allowing the configured [algorithm](#algorithms) to determine where new conversations should be routed and handles failover. 
You can use session affinity with every algorithm except consistent hashing. 
It doesn't require clients to send a session header.

For a multi-node data plane, store affinity state in a Redis Datastore so any node can serve the conversation. For use cases, storage guidance, and limitations, see [Session affinity](/ai-gateway/load-balancing/#session-affinity). To try it, see [Keep conversations on one AI Model target with session affinity](/ai-gateway/use-session-affinity/).

### Retry and fallback

To add redundancy and failover, the load balancer supports configurable retries, timeouts, and failover to different targets when one is unavailable. Fallback works across targets with any supported format, so you can mix providers freely (for example, OpenAI and Mistral). For configuration details, see [Retry and fallback configuration](/ai-gateway/load-balancing/#retry-and-fallback).

{:.info}
> Client errors don't trigger failover. To fail over on additional error types, set
> [`failover_criteria`](#schema-aigateway-model-config-balancer-failover-criteria) to include HTTP codes
> like `http_429` or `http_502`, and `non_idempotent` for POST requests.

### Forward proxy support

{% include md/ai-gateway/v2/forward-proxy.md %}

### Health check and circuit breaker

To improve reliability under sustained failures, the load balancer includes a circuit breaker. When a target reaches the failure threshold set by [`max_fails`](#schema-aigateway-model-config-balancer-max-fails), the load balancer stops routing requests to it until the [`fail_timeout`](#schema-aigateway-model-config-balancer-fail-timeout) period elapses. For behavior examples and tuning, see [Circuit breaker](/ai-gateway/load-balancing/#health-check-and-circuit-breaker).

### Vector store

To route requests based on semantic similarity and keep similar requests on the same model instance, you can use a vector store. This is useful for caching consistency, routing to specialized model variants, or matching requests against historical patterns.

A vector store holds numerical representations (embeddings) of requests and responses so the runtime can match new requests against stored vectors. It powers the [`semantic`](#schema-aigateway-model-config-balancer-algorithm) algorithm and any similarity-matching workflow on the AI Model. Configure storage through [`config.balancer.vectordb`](#schema-aigateway-model-config-balancer-vectordb) by selecting a `type`:

{% table %}
columns:
  - title: Type
    key: type
  - title: Connection details
    key: details
rows:
  - type: "`redis`"
    details: "Connects to Redis with Vector Similarity Search (VSS), AWS MemoryDB for Redis, or Valkey. {{site.ai_gateway}} auto-detects Valkey from the server name field and uses the Valkey-specific driver."
  - type: "`pgvector`"
    details: "Connects to PostgreSQL with the pgvector extension."
{% endtable %}

For deeper background on vector storage and similarity matching, see [Embedding-based similarity matching](/ai-gateway/semantic-similarity/).

### Embeddings

Configure an embedding model to enable semantic routing. This lets {{site.ai_gateway}} route requests based on meaning and content similarity rather than just cost or latency. For example, route domain-specific queries to specialized providers or keep similar requests on the same provider for consistency.

Set [`config.balancer.embeddings`](#schema-aigateway-model-config-balancer-embeddings) to reference an AI Model Provider and embedding model name. Supported provider types: `azure`, `bedrock`, `gemini`, `huggingface`, `mistral`, `ollama`, `openai`. The embedding model also powers the `semantic` load balancing algorithm.

## Templating

The AI Model resolves runtime values from request data using placeholder substitution. This lets you select the target model dynamically per request, route to per-deployment Azure endpoints, or fan out to multiple providers from a single AI Model.

Substitution applies to the [`name`](#schema-aigateway-model-targets-name) of each target model and to any per-target [`config`](#schema-aigateway-model-targets-config) option. Three placeholders are available:

* `$(headers.header_name)`: the value of a request header.
* `$(uri_captures.path_parameter_name)`: the value of a captured URI path parameter.
* `$(query_params.query_parameter_name)`: the value of a query string parameter.

For examples of using templating, consult the {{site.ai_gateway}} documentation and API reference.

## Request routing rules

By default, applications or services making requests to the AI Model endpoint must specify the `name` of the AI Model in the `model` field. If you want to allow them to use a different name, for abstraction, stability, or to hide implementation details, configure [`config.route.model`](#schema-aigateway-model-config-route-model) with a routing rule.

`config.route.model` accepts one of the following match strategies:

* [`body_param`](#schema-aigateway-model-config-route-model): matches a value in the request body, indexed by property name (for example, `body_param: model`).
* [`header_param`](#schema-aigateway-model-config-route-model): matches a value in the request headers, indexed by header name.
* [`path_param`](#schema-aigateway-model-config-route-model): matches a value present in the request path, indexed by path parameter name.

Each strategy pairs with a [`values`](#schema-aigateway-model-config-route-model) array (limited to one value) listing the alias that routes to this AI Model. When a routing rule is set, clients can send the alias value (in the body, a header, or the path, depending on the strategy chosen) instead of the upstream model name. This is useful when you want to decouple your client API from upstream provider changes. For example, you could expose an alias like `production-chat-model` while swapping the underlying upstream model from `gpt-4o` to `claude-3-sonnet` without your clients noticing.

When [`config.route.model`](#schema-aigateway-model-config-route-model) isn't set, {{site.ai_gateway}} creates a default model selector using the AI Model's name and format.

## Access control

To limit which teams or applications can call an AI Model, use the [`access.acls`](#schema-aigateway-model-access) field to set an allow list or a deny list. Reference [AI Consumers](/ai-gateway/entities/ai-consumer/) (individual applications), [AI Consumer Groups](/ai-gateway/entities/ai-consumer-group/) (teams), or Authenticated Groups (all consumers authenticated via a specific OAuth2 scope or claim) by name.
For how an `openid-connect` AI Auth Strategy turns a token claim into Authenticated Groups, see [Authenticated groups claim](/ai-gateway/openid-connect/#authenticated-groups-claim).

If your callers are {{site.identity}} principals and you want to manage access rules in {{site.konnect_short_name}} instead of on each AI Model, use the [Access Policy Engine](/ai-gateway/access-policy-engine/). For a comparison, see [Choose between access control options](/ai-gateway/access-policy-engine/#choose-between-access-control-options).

To control how consumers authenticate before their access is evaluated, configure the [`access.auth_strategies`](#schema-aigateway-model-access-auth-strategies) array with one or more [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) references. Each AI Model supports one `key-auth` auth strategy and one [`openid-connect`](/ai-gateway/openid-connect/) auth strategy simultaneously.

{:.info}
> AI Models in a {{site.ai_gateway}} that use OIDC and have the same route match conditions must reference the same `openid-connect` AI Auth Strategy.
> To use different `openid-connect` AI Auth Strategies on one base path, add a route rule, such as [`config.route.headers`](#schema-aigateway-model-config-route-headers).
>
> For more information, see [OIDC token authentication](/ai-gateway/entities/ai-auth-strategy/#oidc-token-authentication).

### CEL-based ACLs

{% include md/ai-gateway/v2/cel-acls.md entity="AI Model" anchor="#schema-aigateway-model-access" %}

## Claude Code with developer subscriptions

{{ site.claude_code }} developers who sign in with their own Claude subscription can use the same base URL as developers on company-paid Claude models.
Each group uses its own set of AI Models and its own `openid-connect` AI Auth Strategy.
Route header rules on the subscription AI Models keep the two sets apart.
For the steps, see [Serve Claude subscriptions and company Claude models on one {{site.ai_gateway}} base URL](/ai-gateway/use-claude-subscriptions-with-ai-gateway/).

## Model list

The model list shows coding harnesses such as Claude Code which AI Models they can use through {{site.ai_gateway}}.
Set `config.listed` to `false` to keep an AI Model off the list while it keeps serving requests.
For the paths, contents, and access behavior, see [Model list](/ai-gateway/model-list/).

## Attach AI Policies

Attach an AI Policy to an AI Model to add security, observability, governance, rate limiting, and cost optimization to all requests through that model. For example, you can add guardrails ([AI Prompt Guard](/ai-gateway/policies/ai-prompt-guard/), [AI Lakera Guard](/ai-gateway/policies/ai-lakera-guard/)), enable [logging and metrics](/ai-gateway/policies/?category=logging), audit and [compliance controls](/ai-gateway/policies/ai-sanitizer/), cache responses, or [rate-limit](/ai-gateway/policies/ai-rate-limiting-advanced/) LLM traffic.

Reference AI Policies through the [`policies`](#schema-aigateway-model-policies) field, which accepts AI Policy names or IDs. You can attach multiple AI Policies to a single AI Model; each applies independently, and the same AI Policy type can be attached with different configurations.

### AI Policy execution order

Authentication happens through the AI Model's assigned [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/).
AI Policies attached to an AI Model run only after authentication succeeds, regardless of their [priority](/ai-gateway/entities/ai-policy/#ai-policy-priority). 
If the request fails authentication, they don't run.
This differs from a global AI Policy, which can run before authentication.
If an AI Policy must run before authentication, apply it globally.
For more information, see [Scopes and authentication](/ai-gateway/entities/ai-policy/#scopes-and-authentication).

## Upstream proxy configuration

When your data plane sits behind a corporate firewall or security boundary, configure a forward proxy to route all outbound AI provider requests through your organization's proxy. This is required when direct internet access is restricted and all external traffic must pass through a bastion host or inspection gateway.

Use the [`config.proxy`](#schema-aigateway-model-config-proxy) object to specify the proxy endpoint with [`http_proxy`](#schema-aigateway-model-config-proxy-http-proxy) or [`https_proxy`](#schema-aigateway-model-config-proxy-https-proxy), and optionally add [`auth`](#schema-aigateway-model-config-proxy-auth) credentials if the proxy requires authentication. Use [`no_proxy`](#schema-aigateway-model-config-proxy-no-proxy) to bypass the proxy for specific hosts that are already inside your trusted network.

## Logging and observability

{{site.ai_gateway}} automatically records token consumption, request latency, and per-provider costs for every AI Model, with no separate toggle required. This data flows into {{site.konnect_short_name}} analytics and any attached logging AI Policies, letting you monitor API spend, identify slow providers, and audit which AI Models drive the most usage.

Optionally enable [`payloads`](#schema-aigateway-model-config-logging-payloads) to capture full request and response bodies. This is useful for debugging model responses, auditing sensitive operations, or replaying requests.

{:.warning}
> Payload logging may expose sensitive data in your logging destination. Only enable it when your logging pipeline is prepared to handle request and response bodies, and verify that logging destinations comply with your data residency and privacy policies.

For response streaming behavior, see [Streaming](/ai-gateway/streaming/).

## Set up an AI Model

Before creating an AI Model, first create an AI Model Provider to store credentials for the upstream LLM service.

The following example:
* Creates an OpenAI Model that exposes the `generate` capability, routed through a single OpenAI Provider, with token usage logging enabled.
* References a provider named `my-openai-account`. Either see [Set up an AI Model Provider](/ai-gateway/entities/ai-model-provider/#set-up-an-ai-model-provider) to create it, or substitute the name of your own AI Model Provider in `targets[].provider`.

{:.info}
> This AI Model proxies client requests to `/v1/chat/completions`. The base path `/v1` comes from [`config.route.paths`](#schema-aigateway-model-config-route-paths), and `/chat/completions` is appended by the `generate` capability automatically.

{% entity_example %}
type: model
data:
  display_name: my-gpt-4o
  name: my-gpt-4o
  type: model
  capabilities:
    - generate
  formats:
    - type: openai
  policies: []
  targets:
    - name: gpt-4o
      provider: my-openai-account
      config:
        type: openai
  config:
    route:
      paths:
        - /v1
      model:
        body_param: model
        values:
          - my-gpt-4o
    logging:
      payloads: false
{% endentity_example %}

{:.info}
> Because [`config.route.model`](#schema-aigateway-model-config-route-model) is set here with `body_param: model`, requests through this AI Model must send `"model": "my-gpt-4o"` (the alias) in the request body instead of the upstream target name (`gpt-4o`). Sending the upstream target name instead of the alias fails.

### Set up an AI Model with API capabilities

You can also configure an AI Model entity with `api` type capabilities: `skills`, `batches`, and `files`. API capabilities are set on a dedicated AI Model, separate from any `model`-type AI Model handling synchronous capabilities like `generate`.

The following example set's up an AI Model to provide the `skills` capability. The Skills API only supports native format passthrough for each provider. This means an OpenAI target must use `formats: [{type: openai}]`, and an Anthropic target must use `formats: [{type: anthropic}]`. Mixing providers within a single Skills AI Model, or pairing a provider with a skill in another's native format, is not supported.

{:.info}
> `targets[].name` is still required by the schema, but Skills requests don't select a model, so any placeholder value works.

For OpenAI formats run:

{% entity_example %}
type: model
data:
  display_name: my-openai-skills
  name: my-openai-skills
  type: api
  capabilities:
    - skills
  formats:
    - type: openai
  policies: []
  targets:
    - name: openai-skills
      provider: my-openai-account
      config:
        type: openai
  config:
    route:
      paths:
        - /openai
{% endentity_example %}

For Anthropic formats run:

{% entity_example %}
type: model
data:
  display_name: my-anthropic-skills
  name: my-anthropic-skills
  type: api
  capabilities:
    - skills
  formats:
    - type: anthropic
  policies: []
  targets:
    - name: anthropic-skills
      provider: my-anthropic-account
      config:
        type: anthropic
  config:
    route:
      paths:
        - /anthropic
{% endentity_example %}

## Schema

{% entity_schema %}
