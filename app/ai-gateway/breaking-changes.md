---
title: "{{site.ai_gateway}} breaking changes and deprecations"
content_type: reference
layout: reference

breadcrumbs:
  - /ai-gateway/

products:
  - ai-gateway

works_on:
  - on-prem
  - konnect

tags:
  - upgrade
  - versioning

description: "Review {{site.ai_gateway}} version breaking changes and deprecations before upgrading."

related_resources:
  - text: "{{site.ai_gateway}} changelog"
    url: /ai-gateway/changelog/
  - text: "{{site.ai_gateway}} version support policy"
    url: /ai-gateway/version-support-policy/
  - text: "Data plane version compatibility"
    url: /ai-gateway/data-plane-version-compatibility/
  - text: "Configure {{site.ai_gateway_name}} on-prem"
    url: /ai-gateway/configure-on-prem/
---

Before upgrading, review any configuration or breaking changes in the version you're upgrading to and prior versions that
affect your current installation.

{:.warning}
> This page describes changes in terms of the {{site.konnect_short_name}} entities and Policies you configure.
> In the runtime, Policies are implemented as plugins, which is the terminology the [changelog](/ai-gateway/changelog/) uses.
> Where a change applies only to a self-hosted runtime, the section says so.

## 2.4.x breaking changes

Review the [changelog](/ai-gateway/changelog/#2-4-0) for all the changes in this release.

### 2.4.2

Breaking changes in the 2.4.2 release.

#### AI Rate Limiting Advanced keeps usage by policy position

Each [AI Rate Limiting Advanced](/ai-gateway/policies/ai-rate-limiting-advanced/) policy
 keeps its usage by its place in the `config.policies` list. Known issues are the following:

* If you add a policy in the middle of the list, remove one, or change their order, the policies that move can pick up another policy's usage or start again at 0.
To avoid this, add new policies at the end of the list.
* Limits in the same policy that use the same window share one count.
For example, if a policy has a `total_tokens` limit and a `cost` limit with the same window, every token also counts toward the cost limit, so users can get `429` responses too early.
Give each limit its own window, or put it in a separate policy.

Before you change your policies, wait until all data plane nodes run 2.4.2 and have handled at least one request that matches a policy.
If you change them earlier, consumers can lose the usage they had in 2.4.0 or 2.4.1.

### 2.4.0

Breaking changes in the 2.4.0 release.

#### Streaming AI Custom Policies are enabled by default

Data planes accept streamed [AI Custom Policies](/ai-gateway/entities/ai-custom-policy/) without any extra configuration.
The `custom_plugin_streaming_enabled` setting now defaults to `on` instead of `off`, so the `/custom-plugins` Admin API is available by default.

If you set `KONG_CUSTOM_PLUGIN_STREAMING_ENABLED=on` to use streaming mode in an earlier version, you can remove it.
To keep the previous behavior, set `custom_plugin_streaming_enabled = off`.

#### AI MCP Server route names

The default name of the route that an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/) generates changes from `SERVER_NAME-route` to `SERVER_NAME`.
For an AI MCP Server named `dev`, the route is now named `dev` instead of `dev-route`.

Renaming the route regenerates the DB-less route ID and the IDs of the Policies scoped to it, which has three one-time effects when you upgrade:

* Redis-backed MCP sessions stored under the previous Policy IDs stop resolving, so clients start a new session.
* Current rate limit windows reset.
* {{site.ai_gateway}} replaces notification streams and remote clients that are keyed by Policy ID.

We recommend upgrading during a period of low traffic, because clients holding a Redis-backed session have to reconnect.

#### AI Model pricing partials removed

Self-hosted runtimes price each target from its own configuration rather than from a shared pricing partial.
The `ai-proxy-advanced` plugin no longer registers a `config.pricing` partial, and a configuration that includes a `pricing` block fails validation as an unknown field.
The `pricing` partial type is also gone from the `/schemas/partials` and `/partials` endpoints.

Running `kong migrations up` deletes existing pricing partial rows, the links between those partials and their plugins, and the `pricing` field of any `ai-proxy-advanced` configuration.
Record the rates you want to keep before you migrate.

Cost resolution now depends on the `dynamic_pricing` setting:

* When `dynamic_pricing` is `on`, which is the default, {{site.ai_gateway}} prices a target that sets `model.options` pricing fields from those fields, and prices every other target from the [price catalog](/ai-cost-management/price-catalog/).
* When `dynamic_pricing` is `off`, {{site.ai_gateway}} prices targets from `model.options` pricing fields when they're present.

This change applies only to a self-hosted runtime where you write plugin configuration directly.
On {{site.konnect_short_name}}, the cost fields already live on an [AI Model](/ai-gateway/entities/ai-model/) target, so there's nothing to migrate.
For more information, see [Model cost management](/ai-gateway/model-cost-management/) and [Configure {{site.ai_gateway_name}} on-prem](/ai-gateway/configure-on-prem/).

#### Known issues in 2.4.0

**AI Rate Limiting Advanced: Redis-backed calendar windows reset after upgrading to 2.4.0.**
After upgrading from 2.3.2 to 2.4.0, some [AI Rate Limiting Advanced](/ai-gateway/policies/ai-rate-limiting-advanced/) policies that track a calendar-based window (for example, a monthly budget that resets on a fixed day) in Redis report 0% consumption, even though the window isn't due to reset.
If you use a calendar-based window with Redis, record each consumer's budget consumption before you upgrade to 2.4.0, so you can restore it if the counter resets.
To fix this, upgrade to 2.4.2, which keeps the usage from earlier versions when you upgrade.

**AI Rate Limiting Advanced: changing a policy's `match` conditions resets usage.**
In 2.4.0 and 2.4.1, when you change the `config.policies.match` conditions of an [AI Rate Limiting Advanced](/ai-gateway/policies/ai-rate-limiting-advanced/) policy (for example, to add a consumer to `values`), the usage of every consumer the policy already tracks goes back to 0 or to an old count.
A consumer that the policy was blocking with `429` responses can send requests again until it reaches the limit.
To fix this, upgrade to 2.4.2.
2.4.2 also brings back two older issues, described in [AI Rate Limiting Advanced keeps usage by policy position again](#ai-rate-limiting-advanced-keeps-usage-by-policy-position-again).

### Deprecations in 2.4.0

The following features still work in 2.4.0 and will be removed in a later release.

{% table %}
columns:
  - title: Deprecated feature
    key: deprecated
  - title: Removal
    key: removal
  - title: Replacement
    key: replacement
rows:
  - deprecated: "[Llama provider](/ai-gateway/ai-providers/llama/) (`type: llama2`)"
    removal: "3.0.0"
    replacement: |
      Choose a provider based on the target's `format`:
      <br><br>
      * `ollama`: Use the [Ollama provider](/ai-gateway/ai-providers/ollama/).
      * `openai`: Use the [OpenAI provider](/ai-gateway/ai-providers/openai/) with `upstream_url` set, or the [vLLM provider](/ai-gateway/ai-providers/vllm/).
      * `raw`: No replacement provider.
  - deprecated: "`ai-proxy` plugin"
    removal: "After 2.5"
    replacement: "Configure an [AI Model](/ai-gateway/entities/ai-model/) entity, which generates the `ai-proxy-advanced` plugin."
  - deprecated: "[AI Rate Limiting Advanced](/ai-gateway/policies/ai-rate-limiting-advanced/) `config.custom_cost_count_function` and `config.request_prompt_count_function`"
    removal: "3.0.0"
    replacement: |
      {{site.ai_gateway}} ignores both fields in 2.4.0.
      To limit against the cost figure {{site.ai_gateway}} calculates for each request, set a limit's strategy to `cost`.
  - deprecated: "`text_source` on the AI guardrail [Policies](/ai-gateway/policies/?category=ai)"
    removal: "3.0.0"
    replacement: |
      Use `message_selection` to choose which parts of the conversation are guarded and the window of each.
      A Policy that still sets `text_source` guards the same text it guarded before.
{% endtable %}
