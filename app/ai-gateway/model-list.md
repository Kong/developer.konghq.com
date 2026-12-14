---
title: "Model list in {{site.ai_gateway}}"
content_type: reference
layout: reference

works_on:
  - konnect

products:
  - ai-gateway

breadcrumbs:
  - /ai-gateway/

tags:
  - ai

tools:
  - konnect-api
  - kongctl

min_version:
  ai-gateway: '2.4'

description: "The model list tells coding harnesses such as Claude Code which AI Models they can use through {{site.ai_gateway}}. Covers where the list is served, what it contains, and how to hide an AI Model."

related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/
  - text: AI Agent entity
    url: /ai-gateway/entities/ai-agent/
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: Passthrough format
    url: /ai-gateway/passthrough/
---

A coding harness such as Claude Code requests a list of the [AI Models](/ai-gateway/entities/ai-model/) it can use and shows it in its model picker.
{{site.ai_gateway}} builds this model list from your AI Models, so developers don't maintain model names manually.
The list is on by default and updates when you add or remove an AI Model.

## List paths

The model list is served at the path the harness requests from its base URL.
The path depends on the API format the harness uses:

{% table %}
columns:
  - title: Format
    key: format
  - title: Path
    key: path
rows:
  - format: Anthropic
    path: "`BASE_PATH/v1/models`"
  - format: OpenAI
    path: "`BASE_PATH/models`"
{% endtable %}

`BASE_PATH` is the path the AI Model is declared on, without a trailing slash. If it has none, leave `BASE_PATH` empty, so the paths are `/v1/models` and `/models`.
The list at the root path shows only the AI Models declared on the root path, not every AI Model on the gateway.
For example, an Anthropic-format AI Model declared on `/claude-code` appears at `/claude-code/v1/models`.
An AI Model with both formats appears on both lists, and an AI Model declared on several paths appears on each of them.

To show Claude Code one set of models and OpenCode another, declare them on different paths and point each harness at its path.

The response format follows the request.
A request with an `anthropic-version` header gets the Anthropic format, and any other request gets the OpenAI format.
When both formats share a path, each harness sees only the AI Models in its own format.

## List contents

The model list has one entry for each model alias, which is the name a client sends as `model`.
The aliases are the values in [`config.route.model.values`](/ai-gateway/entities/ai-model/#schema-aigateway-model-config-route-model), or the AI Model name if you don't set any.
Entries are sorted by alias, and an alias that more than one AI Model uses appears once.

The response uses the standard Anthropic or OpenAI list format, matching the request.
Entries carry the alias only, so they don't include prices or other model details.
Only the Anthropic format accepts the `limit`, `after_id`, and `before_id` query arguments.

## Access to the list

The list shows a caller only the AI Models that caller can use:

* The list matches the same hosts and headers and uses the same authentication as the AI Model's routes, so an AI Model on an internal host doesn't appear on the list of a public host. If none of the AI Models on a path require authentication, the list is public.
* [Access rules](/ai-gateway/entities/ai-model/#access-control) and [Access Policy Engine](/ai-gateway/access-policy-engine/) rules apply to the list. A public list shows only AI Models without access rules.

{:.warning}
> **Request-dependent access rules aren't enforced on the list.**
> {{site.ai_gateway}} can't evaluate an access rule that depends on the request, such as one that reads `route.*` or `http.*`, for a list, so it shows that AI Model to every caller.
> To keep it off the list, [hide it](#hide-an-ai-model-from-the-list).

{:.info}
> AI Models that use the [passthrough format](/ai-gateway/passthrough/) don't appear.
>
> If every AI Model on a path uses the passthrough format, {{site.ai_gateway}} doesn't serve a list there and forwards the request to the provider's own model list.
> AI Models in formats other than Anthropic and OpenAI, such as Gemini or Bedrock, don't appear either.

## Hide an AI Model from the list

To keep an AI Model off every list while it keeps serving requests, set `config.listed` to `false`:

```yaml
config:
  listed: false
```

If every AI Model on a path is hidden, the path doesn't have a list.

{:.info}
> You can't turn off lists for a whole gateway.

## Conflicts with an AI Agent or MCP Server

If an enabled [AI Agent](/ai-gateway/entities/ai-agent/) or [AI MCP Server](/ai-gateway/entities/ai-mcp-server/) already serves `GET` requests at a list path, {{site.ai_gateway}} keeps the AI Agent or MCP Server and doesn't serve a list there.
{{site.konnect_short_name}} shows a warning on it that names the path.
To remove the warning, hide every AI Model on that path.

An AI Agent or MCP Server on a broader path, such as `/`, isn't a conflict.
The list's more specific path takes precedence.

## Limitations

* Claude Code ignores any model whose name doesn't contain `claude` or `anthropic`, even though the list includes it.
