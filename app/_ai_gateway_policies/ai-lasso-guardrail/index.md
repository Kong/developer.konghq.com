---
title: 'Lasso Security AI Guardrail Policy'
name: 'Lasso Security AI Guardrail Policy'

publisher: lasso-security

min_version:
  ai-gateway: '2.2'
third_party: true
works_on:
  - on-prem
  - konnect

products:
  - ai-gateway

content_type: plugin

description: 'Scan prompts and completions with Lasso Security and block or mask them inline, as an {{site.ai_gateway}} custom policy.'

categories:
  - ai
  - security

tags:
  - ai
  - security

search_aliases:
  - lasso
  - lasso security
  - ai-lasso-guardrail
  - guardrail
  - prompt injection

related_resources:
  - text: Lasso Security
    url: https://www.lasso.security
  - text: Lasso policy source code
    url: https://github.com/lasso-security/kong-ai-lasso-guardrail
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/
  - text: Custom policies
    url: /ai-gateway/custom-policies/
  - text: Streaming custom plugins
    url: /custom-plugins/streaming-plugins/

support_url: https://github.com/lasso-security/kong-ai-lasso-guardrail

icon: lasso-security.png
---

The Lasso Security AI Guardrail Policy sends each prompt that passes through an [AI Model](/ai-gateway/entities/ai-model/) to [Lasso Security](https://www.lasso.security) for classification, and can send each completion too.
When Lasso flags a violation, the policy blocks the request or masks the sensitive text before the LLM or the client receives it.

You register it as a **streaming [custom policy](/ai-gateway/custom-policies/)** from a `schema.lua` file and a `handler.lua` file.
{{site.konnect_short_name}} stores both files and streams them to every data plane, so the data plane runs the stock {{site.ai_gateway}} image.

Benefits of using the Lasso Security AI Guardrail Policy:

- **Prompt injection and jailbreak detection**: Lasso classifies each prompt before it reaches the model, and the policy rejects flagged prompts with a status code you choose.
- **Data leakage prevention**: With `masking` turned on, the policy redacts PII and secrets in the request or response body, and the conversation continues without them.
- **Full conversation context**: The policy forwards the structured `messages` and `tools` arrays, so Lasso sees roles, tool definitions, and the whole conversation.
- **Both directions**: The policy scans prompts in the access phase and, optionally, completions in the response phase.
- **Per-user and per-agent visibility**: The policy forwards a user ID, a session ID, and agent details.
  The Lasso console groups findings by user, conversation, and agent.
- **Fail open by default**: If Lasso is slow or unavailable, traffic keeps flowing.
  An invalid API key always returns an error, so a bad key can't turn the guardrail off without anyone noticing.

## How it works

The policy runs in the access phase at priority `772` to scan the prompt.
When [`config.guard_response`](/ai-gateway/policies/ai-lasso-guardrail/reference/#schema--config-guard-response) is `true`, it also runs in the response phase to scan the completion.
In each phase, it builds a classification request from the OpenAI-format body and posts it to the Lasso API: `/classify` to detect, or `/classifix` to detect and mask.

<!--vale off-->
{% mermaid %}
sequenceDiagram
    autonumber
    participant Client
    participant policy as Lasso Guardrail Policy
    participant Lasso as Lasso Security API
    participant AIGW as {{site.ai_gateway}}<br/>native routing
    participant LLM

    Client->>policy: Send AI request
    policy->>Lasso: POST /classify or /classifix
    Lasso-->>policy: Findings and masked messages

    alt Finding with action BLOCK
        policy-->>Client: 400 Request blocked by Lasso guardrail
    else Finding with action AUTO_MASKING and masking on
        policy->>AIGW: Forward the request with masked content
    else No violation, or alert-only finding
        policy->>AIGW: Forward the request unchanged
    end

    AIGW->>LLM: Forward to the model's provider
    LLM-->>AIGW: Completion

    opt guard_response is on
        AIGW->>policy: Buffered completion
        policy->>Lasso: POST /classify or /classifix
        Lasso-->>policy: Findings
        policy-->>AIGW: Block, mask, or pass the completion
    end

    AIGW-->>Client: Return response
{% endmermaid %}
<!--vale on-->

The verdict comes from the action that you set for each detector in the Lasso console:

{% table %}
columns:
  - title: "Lasso action"
    key: c0
  - title: "Policy behavior"
    key: c1
rows:
  - c0: "`BLOCK`"
    c1: "Rejects the request or completion with `block_status_code` and `block_message`. The `reason` field names the detector."
  - c0: "`AUTO_MASKING`"
    c1: "With `masking: true`, rewrites the body with the masked text. With `masking: false`, lets the request through and records the finding in Lasso."
  - c0: "`USER_ALERT`, `ADMIN_ALERT`"
    c1: "Lets the request through and records the finding in Lasso."
{% endtable %}

A blocked request gets a response like this:

```json
{"message": "Request blocked by Lasso guardrail", "reason": "jailbreak/prompt_injection (HIGH)"}
```

### What the policy sends to Lasso

Each classification request contains:

- `messages`: The role and text of every message. The policy keeps only the text parts of multimodal content.
- `tools`: The tool definitions from the request, if the request has any.
- `messageType`: `PROMPT` in the access phase, `COMPLETION` in the response phase.
- `sessionId`, `userId`, `agentId`, `agentName`: The identity fields described in [Session and identity](#session-and-identity).
- `source.type`: `kong` by default, so the Lasso console shows which integration reported the traffic.

### Session and identity

The policy reads identity from request headers.
You can change each header name in the policy configuration.

{% table %}
columns:
  - title: "Header (config field)"
    key: c0
  - title: "Sent to Lasso as"
    key: c1
  - title: "If the header is missing"
    key: c2
rows:
  - c0: "`x-session-id` (`session_header`)"
    c1: "`sessionId`"
    c2: "A generated ULID, shared by the prompt and the completion of one request"
  - c0: "`x-lasso-user-id` (`user_header`)"
    c1: "`userId`"
    c2: "The authenticated Consumer's username or ID"
  - c0: "`x-lasso-agent-id` (`agent_id_header`)"
    c1: "`agentId`"
    c2: "`config.agent_id`"
  - c0: "`x-lasso-agent-name` (`agent_name_header`)"
    c1: "`agentName`"
    c2: "`config.agent_name`"
{% endtable %}

Send the same `x-session-id` value on every turn of a conversation to group the turns into one Lasso session.

Agent identity is for attribution only and doesn't change a verdict.
Set `agent_id` and `agent_name` on the policy when a model serves a single agent, and send the headers when a model serves several agents.
The policy drops values that are longer than 128 bytes or that contain control characters, and logs a warning.
Percent-encode non-ASCII values and send `x-lasso-encoding: pct` with them.

## Register the custom policy

Register the Lasso Security AI Guardrail Policy as a **streaming custom policy**: you upload the `schema.lua` and `handler.lua` files, and {{site.konnect_short_name}} distributes the handler to your data planes, without a custom data plane image.
See [Custom policies](/ai-gateway/custom-policies/) for the deployment and lifecycle steps that every custom policy shares.

### Data plane prerequisites

The handler calls Lasso with `resty.http`.
{{site.ai_gateway}} compiles a streamed handler in the `untrusted_lua` sandbox, so each data plane needs these environment variables:

{% table %}
columns:
  - title: "Variable"
    key: c0
  - title: "Value"
    key: c1
  - title: "Why"
    key: c2
rows:
  - c0: "`KONG_CUSTOM_PLUGIN_STREAMING_ENABLED`"
    c1: "`true`"
    c2: "Accept streamed custom policies"
  - c0: "`KONG_UNTRUSTED_LUA`"
    c1: "`on`"
    c2: "The default, `strict`, doesn't allow `require(\"resty.http\")`"
  - c0: "`LASSO_API_KEY`"
    c1: "Your Lasso API key"
    c2: "The `{vault://env/lasso-api-key}` reference in the policy configuration reads it, so the key never reaches {{site.konnect_short_name}}"
{% endtable %}

{:.warning}
> **Important**: With the default `KONG_UNTRUSTED_LUA=strict`, the handler fails to load,
> and the data plane rejects the **whole** synced configuration.
> A narrower alternative is `KONG_UNTRUSTED_LUA=sandbox` with
> `KONG_UNTRUSTED_LUA_SANDBOX_REQUIRES=resty.http,cjson.safe`,
> the modules that the handler requires.

Streaming custom policies need {{site.ai_gateway}} 2.2 or later.

### Upload the policy code

1. Download the two policy files from the [Lasso repository](https://github.com/lasso-security/kong-ai-lasso-guardrail):

   ```sh
   BASE=https://raw.githubusercontent.com/lasso-security/kong-ai-lasso-guardrail/feat/ai-gateway-policy
   curl -fsSL "$BASE/kong/plugins/ai-lasso-guardrail/schema.lua" -o schema.lua
   curl -fsSL "$BASE/ai-gateway/handler.lua" -o handler.lua
   ```

   `ai-gateway/handler.lua` is a single-file build of the policy.
   It contains the helper modules, so it fits the two-file custom policy format.

1. From the directory that contains `schema.lua` and `handler.lua`, register the policy once per {{site.ai_gateway}}:

   ```sh
   curl -i -X POST \
     https://us.api.konghq.com/v1/ai-gateways/$AI_GATEWAY_ID/custom-policies \
     --header 'Content-Type: application/json' \
     --header "Authorization: Bearer $KONNECT_TOKEN" \
     --data "$(jq -n \
       --arg name "ai-lasso-guardrail" \
       --arg type "streaming" \
       --arg display_name "Lasso Security AI Guardrail" \
       --rawfile schema ./schema.lua \
       --rawfile handler ./handler.lua \
       '{name: $name, type: $type, display_name: $display_name, schema: $schema, handler: $handler}')"
   ```

{:.info}
> **Note**: This registers the policy type once per {{site.ai_gateway}}. You still need to
> [configure and attach an instance of it](#configure-the-policy).

### Update the policy code

A second `POST` doesn't update the code. It returns `409 Conflict`.
To ship a new release of `handler.lua`, send a `PUT` request for the custom policy by name:

```sh
curl -i -X PUT \
  https://us.api.konghq.com/v1/ai-gateways/$AI_GATEWAY_ID/custom-policies/ai-lasso-guardrail \
  --header 'Content-Type: application/json' \
  --header "Authorization: Bearer $KONNECT_TOKEN" \
  --data "$(jq -n \
    --arg name "ai-lasso-guardrail" \
    --arg type "streaming" \
    --arg display_name "Lasso Security AI Guardrail" \
    --rawfile schema ./schema.lua \
    --rawfile handler ./handler.lua \
    '{name: $name, type: $type, display_name: $display_name, schema: $schema, handler: $handler}')"
```

For a schema change, follow the migration path in [Custom policies](/ai-gateway/custom-policies/): create a new version, move instances to the new schema, then delete the old version.

## Configure the policy

Create an instance of the registered custom policy type like any other {{site.ai_gateway}} policy.
Set `type` to the name you registered, `ai-lasso-guardrail`.
Then attach the instance to the AI Models that clients call, through each model's `policies` array.
When `global` is `false`, the policy runs only on the AI Models that reference it.

When `guard_response` is `true`, set `response_streaming: deny` on the AI Model.
A streamed reply skips the response phase.
Without this setting, a client that sends `stream: true` skips completion scanning.

See the examples for complete configurations:

- [Scan prompts and completions](/ai-gateway/policies/ai-lasso-guardrail/examples/scan-prompts-and-completions/)
- [Mask sensitive data](/ai-gateway/policies/ai-lasso-guardrail/examples/mask-sensitive-data/)

The `intent*` fields turn on Lasso intent analysis for agentic applications.
See the [policy README](https://github.com/lasso-security/kong-ai-lasso-guardrail/tree/feat/ai-gateway-policy#intent-double-duty-single-egress) for details.

## Limitations

- **Streaming responses aren't scanned.**
  Completion scanning needs the whole buffered response.
  When `guard_response` is on, set `response_streaming: deny` on the AI Model.
- **Only the OpenAI chat format is supported.**
  The policy reads `messages` from the request and `choices[].message` from the response.
  Bodies in other formats pass through without a scan.
- **Masking applies only to plain-text message content.**
  The policy scans multimodal content arrays and blocks them when Lasso flags them, but doesn't rewrite them.
- **Tool-call arguments in completions aren't scanned** outside intent mode.
- **The Lasso call isn't retried.**
  A failed call follows `fail_open`.
