---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
description: 'Send {{site.ai_gateway}} request and response logs to a UDP server. Covers custom log fields, log sanitization, and supported scopes.'
categories:
  - logging
tags:
  - logging
  - udp
  - ai
search_aliases:
  - udp-log
  - udp
  - logging
related_resources:
  - text: AI Policy entity
    url: /ai-gateway/entities/ai-policy/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/
  - text: AI Agent entity
    url: /ai-gateway/entities/ai-agent/
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: AI Consumer entity
    url: /ai-gateway/entities/ai-consumer/
  - text: "{{site.ai_gateway}} logs"
    url: /ai-gateway/ai-logs/
  - text: File Log Policy
    url: /ai-gateway/policies/file-log/
  - text: HTTP Log Policy
    url: /ai-gateway/policies/http-log/
  - text: TCP Log Policy
    url: /ai-gateway/policies/tcp-log/
---

The UDP Log [AI Policy](/ai-gateway/entities/ai-policy/) sends a log entry for every request to a UDP server that you run, such as a log collector.
Use it to ship request and response data, including token usage and cost for [AI Models](/ai-gateway/entities/ai-model/), into your own logging pipeline.

{{site.ai_gateway}} sends each entry as one JSON datagram after it sends the response to the client.
Clients get their responses whether or not the UDP server receives the entry.

## Connect to a UDP server

Set [`config.host`](/ai-gateway/policies/udp-log/reference/#schema--config-host) and [`config.port`](/ai-gateway/policies/udp-log/reference/#schema--config-port) to the address of your UDP server.

UDP doesn't use connections or confirm delivery.
When nothing listens on the port, {{site.ai_gateway}} still sends the entries and doesn't report an error.
To send entries over a connection, use the [TCP Log Policy](/ai-gateway/policies/tcp-log/) instead.

## Process errors

{% include md/ai-gateway/v2/policies/process-errors.md %}

Failures to send logs appear in the process error file. For example:

* `could not connect to <host>:<port>: [cosocket] DNS resolution failed`: the host name doesn't resolve.
* `could not send data to <host>:<port>: message too long`: the log entry is larger than a UDP datagram can carry.

## Log format

{% include /md/ai-gateway/v2/policies/logging/log-format.md %}

Each entry also includes data that depends on what the request targeted:

* For an [AI Model](/ai-gateway/entities/ai-model/), the `ai.proxy` object holds token usage, cost, and latency.
  It also holds the request and response payloads when payload logging is enabled on the AI Model.
* For an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/), the entry has an `ai.mcp` object.
  It includes the request and response payloads when payload logging is enabled on the AI MCP Server.
* For an [AI Consumer](/ai-gateway/entities/ai-consumer/), the entry has a `consumer` object.

The `service` and `route` objects in a log entry describe objects that {{site.ai_gateway}} creates internally for each entity.
Don't build alerts or parsers that depend on these objects.

### Log format definitions

{% include /md/ai-gateway/v2/policies/logging/json-object-log.md %}

## Custom fields by Lua

Use [`config.custom_fields_by_lua`](/ai-gateway/policies/udp-log/reference/#schema--config-custom-fields-by-lua) to add, change, or remove fields in each log entry.
Each key is a field name, and each value is a Lua snippet that returns the field's value.
A snippet that returns `nil` removes the field.

A dot (`.`) in a key creates a nested field.
For example, `c.d: "return 2"` produces `{"c": {"d": 2}}`.
To keep the dot as part of a flat field name, escape it with a backslash: `a\.b` produces a single field named `a.b`.

The Lua code runs in a sandbox, and the `untrusted_lua` property controls its restrictions.
The default `strict` setting allows snippets that read request headers or return constant values.
For details, see the [`untrusted_lua`](/ai-gateway/configuration/#untrusted-lua) property.

## Log sanitization

Use [`config.log_sanitization`](/ai-gateway/policies/udp-log/reference/#schema--config-log-sanitization) to redact sensitive data before {{site.ai_gateway}} sends the entry.
Log sanitization requires {{site.ai_gateway}} 2.3 or later.

Set [`enabled`](/ai-gateway/policies/udp-log/reference/#schema--config-log-sanitization-enabled) to `true` to turn on redaction.
{{site.ai_gateway}} ignores the other `log_sanitization` settings while `enabled` is `false`.
Redacted values appear as `********`.

When you enable sanitization, {{site.ai_gateway}} redacts Authorization, API key, and consumer identifier headers by default.
{{site.ai_gateway}} leaves other headers, such as `Cookie`, unchanged.
You can extend what {{site.ai_gateway}} redacts:

* [`body_json_paths`](/ai-gateway/policies/udp-log/reference/#schema--config-log-sanitization-body-json-paths): JSONPath expressions that select fields in the logged request and response payloads, for example `$.messages[*].content`.
* [`body_patterns`](/ai-gateway/policies/udp-log/reference/#schema--config-log-sanitization-body-patterns): regular expressions that redact every match in the payloads.
* [`redact_headers`](/ai-gateway/policies/udp-log/reference/#schema--config-log-sanitization-redact-headers): extra header names to redact.

`body_json_paths` and `body_patterns` apply to payloads, so they only have an effect on entries that contain payloads.
Enable payload logging on the AI Model or AI MCP Server to log them.

## Scopes

Apply the UDP Log Policy globally to log all {{site.ai_gateway}} traffic.
Attach it to an AI Model, an [AI Agent](/ai-gateway/entities/ai-agent/), an AI MCP Server, or an AI Consumer to log only that entity's traffic.
For details about how scopes work, see [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes).

* **Global scope:** the policy logs every request.
  The logged requests include those that {{site.ai_gateway}} rejects before they reach the upstream, such as authentication failures (`401`), and requests that match no entity (`404`).
* **AI Consumer scope:** the policy logs only requests that authenticate as that AI Consumer.
  {{site.ai_gateway}} skips requests that fail authentication.
* **Entity scopes:** an AI Model or AI Consumer with its own UDP Log Policy is logged by that policy only.
  The global UDP Log Policy logs all other requests.

## Limitations

The UDP Log Policy doesn't support [AI Consumer Group](/ai-gateway/entities/ai-consumer-group/) scope.
The control plane rejects the configuration.
