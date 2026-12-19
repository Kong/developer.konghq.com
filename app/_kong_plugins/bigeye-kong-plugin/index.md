---
title: 'Bigeye'
name: 'Bigeye'

content_type: plugin

publisher: bigeye
description: 'Enforce Bigeye data access policies on requests through {{site.base_gateway}} and {{site.ai_gateway}}'

products:
  - gateway
  - ai-gateway

works_on:
  - on-prem
  - konnect

third_party: true

support_url: https://github.com/bigeyedata/bigeye-kong-plugin

source_code_url: https://github.com/bigeyedata/bigeye-kong-plugin

icon: bigeye.svg

tags:
  - security
  - ai

search_aliases:
  - bigeye
  - bigeye-kong-plugin
  - data access policy
  - access decision

related_resources:
  - text: Bigeye
    url: https://www.bigeye.com
  - text: Bigeye plugin source code
    url: https://github.com/bigeyedata/bigeye-kong-plugin
  - text: AI Custom Policy entity
    url: /ai-gateway/entities/ai-custom-policy/
---

The Bigeye plugin enforces [Bigeye](https://www.bigeye.com) data access policies on traffic through {{site.base_gateway}}.
For each request, the plugin sends the request's data context to the Bigeye access-decision API.
If Bigeye denies access, the plugin blocks the request with a `403` response.

You can also register the plugin as an {{site.ai_gateway}} [custom policy](/ai-gateway/entities/ai-custom-policy/), to enforce the same controls on AI traffic.

Benefits of using the Bigeye plugin:

- **Central data access policies**: Bigeye decides which queries and AI agents can reach which data, and the gateway enforces the decision.
- **AI agent context**: The plugin forwards the agent, conversation, and initial prompt from request headers, so Bigeye can evaluate policies per conversation.
- **Fail open**: If Bigeye is unreachable, times out, or returns an unexpected response, the plugin lets the request through.

## How it works

The plugin runs in the access phase.
For each request on a Gateway Service or Route where it's enabled, the plugin:

1. Reads the data context from the request.
1. Sends the context to `POST <bigeye_url>/api/v1/access-decision`.
1. If Bigeye returns `ACCESS_DECISION_DENY`, blocks the request with a `403` response.
   Otherwise, the request continues to the upstream.

A blocked request gets this response:

```json
{"message": "Access denied", "reason": "<reason from Bigeye>"}
```

### Request context

The plugin reads the context from the request first, and uses the plugin configuration as a fallback:

{% table %}
columns:
  - title: "Context"
    key: c0
  - title: "Query parameter"
    key: c1
  - title: "Header"
    key: c2
  - title: "Body field"
    key: c3
  - title: "Config fallback"
    key: c4
rows:
  - c0: "SQL query"
    c1: "`query` or `sql`"
    c2: ""
    c3: "`query` or `sql`"
    c4: ""
  - c0: "Database"
    c1: "`database` or `db`"
    c2: "`x-database` or `x-db-name`"
    c3: "`database` or `db`"
    c4: "`database_name`"
  - c0: "Tables"
    c1: "`tables`"
    c2: "`x-tables`"
    c3: "`tables`"
    c4: "`tables`"
  - c0: "Columns"
    c1: "`columns`"
    c2: "`x-columns`"
    c3: "`columns`"
    c4: "`columns`"
  - c0: "Conversation ID"
    c1: ""
    c2: "`x-conversation-id` or `x-session-id`"
    c3: ""
    c4: ""
  - c0: "Agent ID"
    c1: ""
    c2: "`x-agent-id`"
    c3: ""
    c4: ""
  - c0: "AI agent ID"
    c1: ""
    c2: "`x-ai-agent-id`"
    c3: ""
    c4: ""
  - c0: "AI agent description"
    c1: ""
    c2: "`x-ai-agent-description`"
    c3: ""
    c4: ""
  - c0: "Initial prompt"
    c1: ""
    c2: "`x-initial-prompt`"
    c3: ""
    c4: ""
  - c0: "Username"
    c1: ""
    c2: "`x-username`"
    c3: ""
    c4: ""
{% endtable %}

In query parameters and headers, send tables and columns as a JSON array or a comma-separated string.
When a request has both `x-conversation-id` and `x-session-id`, the plugin uses `x-conversation-id`.

When [`config.evaluate_policy`](./reference/#schema--config-evaluate-policy) is `true`, Bigeye runs its policy engine for the conversation in `x-conversation-id`.
Policy evaluation can take longer than a standard access decision, so set [`config.evaluate_policy_timeout`](./reference/#schema--config-evaluate-policy-timeout) to give it more time.

## Install the Bigeye plugin

Bigeye distributes the plugin as two Lua files, `handler.lua` and `schema.lua`.
Get them from the [`bigeye-kong-plugin` repository](https://github.com/bigeyedata/bigeye-kong-plugin/tree/main/kong/plugins/bigeye-kong-plugin).
The handler uses `resty.http` and `cjson.safe`, which the {{site.base_gateway}} runtime already provides.

{% navtabs 'deployment' %}
{% navtab "Self-managed" %}

1. Copy the plugin directory to a path in {{site.base_gateway}}'s Lua package path on each node:

   ```
   kong/plugins/bigeye-kong-plugin/
   ├── handler.lua
   └── schema.lua
   ```

1. Add the plugin to the list of loaded plugins:

   ```sh
   export KONG_PLUGINS=bundled,bigeye-kong-plugin
   ```

1. Restart {{site.base_gateway}}:

   ```sh
   kong restart
   ```

{% endnavtab %}
{% navtab "Konnect" %}

{% include_cached plugins/third-party-konnect-plugin.md %}
1. Copy `handler.lua` and `schema.lua` to each data plane node, in the `kong/plugins/bigeye-kong-plugin/` directory of the Lua package path.
   If a data plane node doesn't have these files, the plugin can't run on that node.
1. Set `KONG_PLUGINS=bundled,bigeye-kong-plugin` on each data plane node, and restart it.

{% endnavtab %}
{% endnavtabs %}

## Register the plugin as an {{site.ai_gateway}} custom policy

To enforce Bigeye access controls on AI traffic, register the plugin as an [AI Custom Policy](/ai-gateway/entities/ai-custom-policy/) on your {{site.ai_gateway}}.
Choose one of these modes:

- **Installed**: Install the plugin files on each data plane first, as in [Install the Bigeye plugin](#install-the-bigeye-plugin), then register only the schema.
- **Streaming**: Upload the schema and the handler, and {{site.konnect_short_name}} distributes them to the data planes.
  Set `KONG_CUSTOM_PLUGIN_STREAMING_ENABLED=on` on each data plane.

{% navtabs 'aigw-mode' %}
{% navtab "Installed" %}

1. Export the schema and your {{site.ai_gateway}} ID:

   ```sh
   export BIGEYE_KONG_PLUGIN_SCHEMA=$(cat kong/plugins/bigeye-kong-plugin/schema.lua)
   export AI_GATEWAY_ID='YOUR AI GATEWAY ID'
   ```

1. Create a file named `bigeye-custom-policy.yaml` with this content:

   ```yaml
   ai_gateway_custom_policies:
     - ref: bigeye-kong-plugin
       ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
       name: bigeye-kong-plugin
       type: installed
       display_name: Bigeye Kong Plugin
       schema: !env BIGEYE_KONG_PLUGIN_SCHEMA
   ```

1. Apply the file:

   ```sh
   kongctl apply -f bigeye-custom-policy.yaml
   ```

{% endnavtab %}
{% navtab "Streaming" %}

1. Export the schema, the handler, and your {{site.ai_gateway}} ID:

   ```sh
   export BIGEYE_KONG_PLUGIN_SCHEMA=$(cat kong/plugins/bigeye-kong-plugin/schema.lua)
   export BIGEYE_KONG_PLUGIN_HANDLER=$(cat kong/plugins/bigeye-kong-plugin/handler.lua)
   export AI_GATEWAY_ID='YOUR AI GATEWAY ID'
   ```

1. Create a file named `bigeye-custom-policy.yaml` with this content:

   ```yaml
   ai_gateway_custom_policies:
     - ref: bigeye-kong-plugin
       ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
       name: bigeye-kong-plugin
       type: streaming
       display_name: Bigeye Kong Plugin
       schema: !env BIGEYE_KONG_PLUGIN_SCHEMA
       handler: !env BIGEYE_KONG_PLUGIN_HANDLER
   ```

1. Apply the file:

   ```sh
   kongctl apply -f bigeye-custom-policy.yaml
   ```

{% endnavtab %}
{% endnavtabs %}

Then create an AI Policy with `type: bigeye-kong-plugin`, at any scope:

```yaml
ai_gateway_policies:
  - ref: bigeye-access-policy
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: bigeye-access-policy
    display_name: Bigeye Access Policy
    type: bigeye-kong-plugin
    enabled: true
    global: true
    config:
      bigeye_url: !env BIGEYE_URL
      api_key: !env BIGEYE_API_KEY
      workspace_id: !env BIGEYE_WORKSPACE_ID
      evaluate_policy: true
      evaluate_policy_timeout: 15000
```

Set `x-conversation-id` on requests through {{site.ai_gateway}} to link each request to a Bigeye conversation.

## Enable the plugin

After you install the plugin, enable it on a Gateway Service, a Route, or globally:

- [Enable the Bigeye plugin with an API key](/plugins/bigeye-kong-plugin/examples/enable-bigeye-kong-plugin/)
- [Authenticate to Bigeye with a username and password](/plugins/bigeye-kong-plugin/examples/use-basic-auth/)
