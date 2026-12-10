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

description: How {{site.ai_gateway}} serves a list of available AI Models to coding tools such as Claude Code. Covers the lists {{site.konnect_short_name}} creates, the response format, and how access rules and the `listed` setting control what appears.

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

The model list tells a coding tool such as Claude Code which [AI Models](/ai-gateway/entities/ai-model/) it can call through {{site.ai_gateway}}.
When the tool starts, it requests the list from the {{site.ai_gateway}} and shows these models in its model picker.
The picker updates when you add or remove an AI Model, so developers don't maintain model names by hand.

{{site.konnect_short_name}} creates the lists from your AI Models and keeps them current.

Each list contains only the AI Models the caller is allowed to use. It gives you control over what a list contains through the path each AI Model is declared on, the AI Model's [access rules](/ai-gateway/entities/ai-model/#access-control), and the `listed` setting on its targets.

## Where lists are served

Each path that has AI Models declared on it gets its own list, including the root path:

* The root list is at `/v1/models`. It lists the AI Models declared on the root path.
* A list for any other path is at that path followed by `/v1/models`. The list at `/claude-code/v1/models` lists the AI Models declared on `/claude-code`.
* An AI Model declared on several paths appears on the list for each of those paths.

A tool requests the list at its own base address, so where you declare an AI Model decides which tools see it.
To show Claude Code one set of models and OpenCode another, declare them on different paths and point each tool at its path.

## Response format

Every list can be served in Anthropic's format or OpenAI's format.
{{site.ai_gateway}} picks the format for each request, and you can't change it:

{% table %}
columns:
  - title: Request
    key: request
  - title: Format
    key: format
rows:
  - request: Has the `anthropic-version` header, as Claude Code sends
    format: Anthropic
  - request: Doesn't have the `anthropic-version` header, as OpenCode and Cursor send
    format: OpenAI
{% endtable %}

Each response lists only the AI Models that a tool using that format can call.
AI Models in other formats, such as Bedrock or Gemini, don't appear in either response.
The tools that use those formats don't request this list.

Each entry contains only the model alias.

### Passthrough models

AI Models that use the [passthrough format](/ai-gateway/passthrough/) don't appear on the list.
On a path where every AI Model uses the passthrough format, {{site.konnect_short_name}} doesn't create a list.
The request goes to the provider's own model list instead.

## Access and authentication

A request to a list needs a valid credential, whichever sign-in method the gateway uses.
A request without one gets a `401` response instead of a list.

The access rules you set on an AI Model apply to the list too, so a caller sees only the AI Models they can call.
For the rules themselves, see the AI Model entity page.

## Hide a model from the lists

All AI Models are listed by default.
To hide one while it keeps serving requests, set `listed` to `false` in the `config` of its [`targets`](/ai-gateway/entities/ai-model/#schema-aigateway-model-targets).
You can't turn off lists for a whole gateway.

## Conflicts with an AI Agent or AI MCP Server

If an [AI Agent](/ai-gateway/entities/ai-agent/) or [AI MCP Server](/ai-gateway/entities/ai-mcp-server/) answers `GET` at exactly the address of a list, {{site.konnect_short_name}} leaves it in place and doesn't create the list there.
A path pattern that matches the address has the same effect.
{{site.konnect_short_name}} shows a warning on the AI Agent or AI MCP Server that names the address.
The warning doesn't mark the data plane node as incompatible.

A broader path, such as an AI Agent at `/`, doesn't count as a conflict.
{{site.konnect_short_name}} still creates the list.
Requests to the list address reach the list and not the AI Agent at `/`, as with any more specific route.

## Limitations

* Claude Code drops any model whose name doesn't contain `claude` or `anthropic`. The list still includes such models for other tools.
* The list doesn't use Codex's own model catalog format. Codex reads its own catalog and not an OpenAI-format list.
* Entries don't include prices. An AI Model can route to several upstream models at different prices, so it doesn't have a single price.
