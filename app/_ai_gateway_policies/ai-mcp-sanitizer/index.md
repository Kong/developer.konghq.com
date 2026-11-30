---
title: 'AI MCP Sanitizer'
name: 'AI MCP Sanitizer'
publisher: kong-inc
icon: ai-mcp-sanitizer.png
description: 'Detect and redact personally identifiable information (PII) in MCP tool call arguments and results.'
min_version:
  ai-gateway: '2.4'
works_on:
  - konnect
products:
  - ai-gateway
content_type: plugin
tech_preview: true
categories:
  - ai
tags:
  - ai
  - mcp
  - dlp
  - security
related_resources:
  - text: AI PII Sanitizer Policy
    url: /ai-gateway/policies/ai-sanitizer/
  - text: AI MCP Server
    url: /ai-gateway/entities/ai-mcp-server/
  - text: AI Policy
    url: /ai-gateway/entities/ai-policy/
  - text: MCP version support
    url: /ai-gateway/mcp-version-support/
  - text: Model Context Protocol specification
    url: https://modelcontextprotocol.io/
---

The AI MCP Sanitizer Policy detects and redacts personally identifiable information (PII) in [Model Context Protocol (MCP)](/ai-gateway/mcp/) `tools/call` traffic on {{site.ai_gateway}}.
It can sanitize the arguments an agent sends to a tool, the result a tool returns, or both.

MCP tools often front systems of record such as CRMs, ticketing tools, and medical or financial databases, where arguments and results routinely contain PII.
The [AI PII Sanitizer Policy](/ai-gateway/policies/ai-sanitizer/) processes only chat-completion bodies. MCP traffic uses JSON-RPC params and result structures, so the Policy can't protect it.
The AI MCP Sanitizer Policy adds PII sanitization to MCP traffic proxied by an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/).

The Policy uses the same [PII service](#ai-pii-anonymizer-service), PII categories, custom patterns, and blocking options as the AI PII Sanitizer Policy.
If you already use that Policy, the connection and detection settings work the same way.
Recovery has a restriction on MCP traffic. See [Recover redacted values](#recover-redacted-values).

## Use cases

Use the AI MCP Sanitizer Policy in the following situations:

{% table %}
columns:
  - title: Problem to solve
    key: situation
  - title: Typical scenario
    key: example
  - title: What to configure
    key: config
rows:
  - situation: Customer data goes into a third-party tool.
    example: "An agent puts a customer's Social Security number into the arguments of a CRM or ticketing tool call."
    config: "Target `tool_arguments` so the tool server receives redacted values."
  - situation: A system of record returns sensitive records.
    example: "A tool returns a medical or financial record, and you don't want that record in the LLM context."
    config: "Target `tool_results` so the agent receives a sanitized result."
  - situation: A call must not proceed if it contains PII.
    example: "A tool must never receive or return PII, and a redacted call isn't acceptable."
    config: "Set [`block_if_detected`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-block-if-detected) to `true` to [reject the call](#block-instead-of-redact) instead of redacting it."
  - situation: Your data includes identifiers that the built-in categories don't cover.
    example: "Your systems use employee IDs in the format `EMP-123456`."
    config: "Add [`custom_patterns`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-custom-patterns) with a regular expression for the identifier, and include `custom` in [`anonymize`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-anonymize)."
  - situation: A tool must work with placeholders, but the agent needs the real values back.
    example: "The tool returns a placeholder it received in the arguments, and the agent needs the original value to continue."
    config: "Set [`recover_redacted`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-recover-redacted) to `true` to [restore the original values](#recover-redacted-values) in the tool result."
{% endtable %}

## What gets sanitized

The Policy sanitizes the `tools/call` method only.
It doesn't sanitize other MCP methods, such as `resources/read` or `prompts/get`.

You choose what to sanitize with [`sanitize_targets`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-sanitize-targets).
Each target names a location in the MCP protocol instead of an abstract direction:

{% table %}
columns:
  - title: Target
    key: target
  - title: Direction
    key: direction
rows:
  - target: "`tool_arguments`"
    direction: "The `tools/call` request, from {{site.ai_gateway}} to the tool server"
  - target: "`tool_results`"
    direction: "The `tools/call` response, from the tool server through {{site.ai_gateway}} to the calling agent"
{% endtable %}

You can enable either target, or both.
The default is `tool_arguments`.

{{site.ai_gateway}} sanitizes only the fields that contain user data:

* **Sanitized:** string values in the tool call arguments, the user data in `params.inputResponses` (the answers a client sends back when a tool server asks for more input during a multi round-trip call), `text` entries in `result.content[]`, string values in `result.structuredContent`, and a `result` that is itself a string.
  The `tool_arguments` target covers the arguments and `params.inputResponses`. The `tool_results` target covers the result.
  When a `text` entry holds a JSON document, {{site.ai_gateway}} sanitizes the string values in the document and leaves the field names and numbers unchanged.
* **Not sanitized:** the tool name, JSON-RPC envelope fields such as `jsonrpc` and `id`, the keys and `requestState` of `params.inputResponses`, `result.isError`, `result._meta`, and `result.content[]` entries of type `image` or `audio`.
  {{site.ai_gateway}} also doesn't sanitize `resource` entries, including the text they contain. See [Limitations](#limitations).

Rewriting tool names and protocol fields would break tool dispatch, access control, and protocol negotiation.
Skipping `image` and `audio` content avoids sending large binary payloads to the PII service unnecessarily.

## Choose what to sanitize

Choose targets based on which direction of the tool call includes PII and whether you need streaming:

* **Sanitize only `tool_arguments`** if your agents send user data to a third-party tool and you need to keep streaming.
  When `recover_redacted` is `false`, this target doesn't hold responses, so the [streaming changes](#streaming-and-performance-trade-offs) don't apply.
  You must set `recover_redacted` to `false` explicitly, because it defaults to `true` and enabling it also holds the result.
  The default configuration (`tool_arguments` with `recover_redacted: true`) therefore triggers the streaming changes.
* **Sanitize only `tool_results`** if your tools return records from a system of record, such as a CRM or a medical database, and you want to keep that data out of the LLM context.
  {{site.ai_gateway}} forwards the arguments to the tool server unchanged.
  Set [`recover_redacted`](#recover-redacted-values) to `false`.
* **Sanitize both** if user data goes to the tool and the tool returns PII too.
  Set [`recover_redacted`](#recover-redacted-values) to `false`.
  The streaming changes apply because `tool_results` is targeted.

## How it works

The AI MCP Sanitizer Policy sanitizes a `tools/call` request and its result in the following order:

1. A client sends a `tools/call` request to the AI MCP Server.
1. {{site.ai_gateway}} authorizes the request and applies rate limiting.
   {{site.ai_gateway}} rejects a request that fails either check before it calls the PII service.
1. If `tool_arguments` is targeted, the Policy sends the argument text to the PII service and replaces each value with its sanitized version.
1. {{site.ai_gateway}} forwards the sanitized request to the tool server.
1. If `tool_results` is targeted, {{site.ai_gateway}} holds the complete result from the tool server.
   The Policy sends the result text to the PII service.
   {{site.ai_gateway}} then returns the sanitized result to the agent.

{% mermaid %}
sequenceDiagram
    autonumber
    participant Agent as MCP client
    participant Kong as AI MCP Server
    participant PII as PII service
    participant Tool as MCP tool server

    Agent->>Kong: tools/call request
    Kong->>Kong: Authorize and rate limit
    Kong->>PII: Send argument text (tool_arguments)
    PII->>Kong: Return sanitized text
    Kong->>Tool: Forward sanitized request
    Tool->>Kong: Return result
    Kong->>PII: Send result text (tool_results)
    PII->>Kong: Return sanitized text
    Kong->>Agent: Return sanitized result
{% endmermaid %}

{:.info}
> {{site.ai_gateway}} never sanitizes the authentication tools that it handles itself, because their arguments are credentials and not user PII.

### Supported server types

The Policy works with the [`passthrough-listener`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-type), [`listener`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-type), and [`conversion-listener`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-type) AI MCP Server types.
It handles both JSON and SSE-framed responses, and re-frames sanitized SSE responses automatically.

## Streaming and performance trade-offs

Sanitizing a tool result requires the complete result before {{site.ai_gateway}} sends any of it to the agent.
The PII service scores text as a whole, and a placeholder can't replace bytes that {{site.ai_gateway}} has already sent.
For that reason, targeting `tool_results` changes how a [`passthrough-listener`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-type) server proxies traffic.
{{site.ai_gateway}} buffers a streamed `tools/call` response and sends it as one body.
For an upstream that streams a response incrementally, time to first byte becomes time to last byte.
An SSE response that contains one complete message isn't affected.

A [`conversion-listener`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-type) server calls its upstream API the same way with or without result sanitization.

Enabling `recover_redacted` also requires {{site.ai_gateway}} to hold the result, so the same buffering applies.

Removing `tool_results` from `sanitize_targets` and disabling `recover_redacted` restores the previous behavior.
A configuration that targets only `tool_arguments` without recovery doesn't change streaming behavior.
{{site.ai_gateway}} never buffers long-lived streams, such as `subscriptions/listen` and GET-initiated SSE.

{:.warning}
> Each sanitized call adds at least one round trip to the PII service.
> Load test the PII service with your largest and most deeply nested tool payloads before you enable the Policy in production.

## Block instead of redact

When `block_if_detected` is `true` and the PII service finds sensitive data to anonymize, {{site.ai_gateway}} rejects the call instead of redacting it:

* For `tool_arguments`, the agent receives a JSON-RPC error and {{site.ai_gateway}} doesn't send the request to the tool server.
* For `tool_results`, {{site.ai_gateway}} replaces the result with a JSON-RPC error.

Both cases return the same error: code `1004` and the message `Request blocked: PII detected`.
The error uses the format and HTTP status that match the client's [MCP protocol revision](/ai-gateway/mcp-version-support/).
For protocol revision `2026-07-28`, the HTTP status is `400`.
For earlier revisions, the JSON-RPC error is returned in a `200` response.

The [`rejection_mode`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-rejection-mode) setting controls the `error.data` field of the error.
It doesn't change the HTTP status on MCP traffic:

{% table %}
columns:
  - title: Value
    key: value
  - title: "`error.data`"
    key: data
rows:
  - value: "`stealth`"
    data: Omitted. The call is still blocked.
  - value: "`none` (default)"
    data: "Includes `pii_count` and `identified_pii_types`."
  - value: "`verbose`"
    data: "Includes `pii_count`, `identified_pii_types`, and `plugin` (set to `ai-mcp-sanitizer`)."
{% endtable %}

If [`continue_on_detection`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-continue-on-detection) is `true`, {{site.ai_gateway}} doesn't block the call or the result, even when `block_if_detected` is `true`.
{{site.ai_gateway}} still records the detection in the [logs](#logging-and-analytics).

## Recover redacted values

When [`recover_redacted`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-recover-redacted) is `true`, the tool server receives placeholders instead of the original values.
If the tool returns a placeholder in its result, {{site.ai_gateway}} restores the original value before it sends the result to the agent.
The `recover_redacted` setting is `true` by default.

Recovery applies to values that the Policy redacted in `tool_arguments`.
{{site.ai_gateway}} rejects a configuration that enables `recover_redacted` when `sanitize_targets` includes `tool_results`, because recovery would put the original values back into the sanitized result.
When `recover_redacted` is `false`, the agent receives the placeholders that the tool returns.

## Error handling

The AI MCP Sanitizer Policy uses [`stop_on_error`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-stop-on-error) to decide what happens when the PII service is unreachable, returns a non-200 response, or returns a malformed response.
When `stop_on_error` is `true`, {{site.ai_gateway}} fails the call with a JSON-RPC error with code `1007` and the message `Blocked: sanitization could not be completed`.
The error uses the format and HTTP status that match the client's [MCP protocol revision](/ai-gateway/mcp-version-support/).
For protocol revision `2026-07-28`, the HTTP status is `500`.
For earlier revisions, the JSON-RPC error is returned in a `200` response.
When `stop_on_error` is `false`, the call continues without sanitization.
A PII service answer that has fewer entries than {{site.ai_gateway}} sent is discarded as a whole and handled the same way, so {{site.ai_gateway}} never applies a partly sanitized result.

`stop_on_error` covers only the call to the PII service. {{site.ai_gateway}} always handles the following cases the same way, whatever `stop_on_error` is set to:

* A tool response that isn't JSON-RPC, such as plain text, is sanitized as text.
  A tool response that isn't text is relayed unchanged.
* {{site.ai_gateway}} sanitizes each result in a tool response that contains more than one result.
* A JSON or SSE response that has no `result`, such as an error that the MCP server returns or a notification, is relayed to the caller unchanged.
  {{site.ai_gateway}} doesn't sanitize the error message.

## Differences from the AI PII Sanitizer Policy

The AI MCP Sanitizer Policy shares most settings with the AI PII Sanitizer Policy.
The following table lists the settings that differ:

{% table %}
columns:
  - title: Setting
    key: setting
  - title: AI PII Sanitizer
    key: sanitizer
  - title: AI MCP Sanitizer
    key: mcp
rows:
  - setting: Targeting
    sanitizer: "`sanitization_mode`: `INPUT`, `OUTPUT`, or `BOTH`"
    mcp: "[`sanitize_targets`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-sanitize-targets): `tool_arguments`, `tool_results`, or both"
  - setting: "`allow_all_conversation_history`"
    sanitizer: Supported
    mcp: Not available. Conversation history is an LLM concept.
  - setting: "[`message_selection`](/ai-gateway/policies/ai-sanitizer/reference/#schema--config-message-selection) and [`chunking`](/ai-gateway/policies/ai-sanitizer/reference/#schema--config-chunking)"
    sanitizer: Supported
    mcp: Not available.
  - setting: "[`recover_redacted`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-recover-redacted)"
    sanitizer: Can be `true` with any targeting.
    mcp: Must be `false` when `sanitize_targets` includes `tool_results`.
  - setting: "[`redact_logged_original_text`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-redact-logged-original-text)"
    sanitizer: Not available.
    mcp: Masks `original_text` in the logged `sanitized_items`.
{% endtable %}

{:.info}
> `INPUT`, `OUTPUT`, and `BOTH` are ambiguous on MCP traffic, because an AI MCP Server is both a server to the agent and a client of the tool server. `sanitize_targets` names the protocol location instead.

## Scopes

Attach the AI MCP Sanitizer Policy to an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/) by adding the Policy name to the server's [`policies`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-policies) field.
You can also attach the Policy globally.
{{site.ai_gateway}} rejects it on any other entity, such as a model, consumer, or agent.
For details about how scopes work, see [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes).

## AI PII Anonymizer service

{% include /md/ai-gateway/v2/policies/pii-service.md policy_name="AI MCP Sanitizer" %}

## Logging and analytics

The AI MCP Sanitizer Policy adds sanitization details to the MCP logs.

{% include md/ai-gateway/v2/mcp-sanitizer-logs.md %}

## Configuration notes

* [`anonymize`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-anonymize) must contain at least one value.
  The default is `all_and_credentials`.
* If `anonymize` includes `custom`, you must set [`custom_patterns`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-custom-patterns).
  Each pattern needs a [`name`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-custom-patterns-name) and a [`regex`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-custom-patterns-regex).
* [`sanitize_targets`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-sanitize-targets) must contain at least one target.
  The default is `tool_arguments`.
* [`recover_redacted`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-recover-redacted) must be `false` when `sanitize_targets` includes `tool_results`.

## Limitations

* The Policy doesn't sanitize `resource` entries in `result.content[]`.
  An embedded resource can contain plain text, and {{site.ai_gateway}} sends that text to the agent unchanged.
* Recovery replaces every occurrence of a placeholder string in the result, including a placeholder that the tool server generated on its own.
* {{site.ai_gateway}} doesn't validate the [`regex`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-custom-patterns-regex) of a [custom pattern](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-custom-patterns) when you save the configuration.
  A pattern that the PII service can't use fails when a call is processed, and [`stop_on_error`](/ai-gateway/policies/ai-mcp-sanitizer/reference/#schema--config-stop-on-error) decides what happens next.
* If you enable `payloads` in the AI MCP Server's [`config.logging`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-config-logging), the logs contain the original tool call arguments. See [Logging and analytics](#logging-and-analytics).
