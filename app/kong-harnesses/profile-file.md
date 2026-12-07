---
title: "{{site.kong_harnesses}} profile file"
description: "Every field of a {{site.kong_harnesses}} profile, and which {{site.kong_harnesses}} releases read each profile schema version."
content_type: reference
layout: reference

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

tags:
  - cli

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: "kong-harnesses profile create"
    url: /kong-harnesses/profile/create/
  - text: "kong-harnesses profile import"
    url: /kong-harnesses/profile/import/
  - text: "Set up {{ site.claude_code }} with kong-harnesses"
    url: /ai-gateway/set-up-claude-code-with-kong-harnesses/
---

A profile is a JSON document that sets where [{{site.ai_gateway}}](/ai-gateway/) is, how developers sign in, and how {{site.kong_harnesses}} sets up each agent CLI.
It doesn't contain secrets, so you can share one file with every developer.
[`profile create`](/kong-harnesses/profile/create/) writes the file, [`profile edit`](/kong-harnesses/profile/edit/) changes it, and [`profile import`](/kong-harnesses/profile/import/) installs one, so edit a file manually only to set a field that these commands don't ask about.
Print an installed profile with `kong-harnesses profile get PROFILE_NAME -o json | jq '.profile'`.

A profile can't have unknown fields, fields that its schema version doesn't allow, or duplicate keys.
A file is at most 65,536 bytes as saved.

```json
{
  "schema_version": 22,
  "name": "work",
  "display_name": "Work AI Gateway",
  "issuer": "https://login.example.com/oauth2/default",
  "discovery_url": "https://login.example.com/oauth2/default/.well-known/openid-configuration",
  "authorization_endpoint": "https://login.example.com/oauth2/default/v1/authorize",
  "token_endpoint": "https://login.example.com/oauth2/default/v1/token",
  "jwks_uri": "https://login.example.com/oauth2/default/v1/keys",
  "client_id": "YOUR_CLIENT_ID",
  "gateway_origin": "https://ai-gateway.example.com",
  "audience": "api://default",
  "scopes": ["openid", "profile", "email", "offline_access"],
  "routes": {
    "anthropic": {
      "protocol": "anthropic-messages",
      "tool_reference": true,
      "advisor": false,
      "artifact": false
    }
  },
  "clients": {
    "claude-code": {
      "route": "anthropic",
      "settings": {
        "env": {
          "ANTHROPIC_MODEL": "claude-sonnet-5-5",
          "ANTHROPIC_DEFAULT_MODEL": "claude-sonnet-5-5",
          "ANTHROPIC_DEFAULT_SONNET_MODEL": "claude-sonnet-5-5",
          "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-opus-5-5",
          "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-haiku-5-5",
          "ANTHROPIC_DEFAULT_FABLE_MODEL": "claude-fable-5-2",
          "CLAUDE_CODE_SUBAGENT_MODEL": "claude-sonnet-5-5",
          "CLAUDE_CODE_BG_CLASSIFIER_MODEL": "claude-haiku-5-5",
          "CLAUDE_CODE_AUTO_MODE_MODEL": "claude-sonnet-5-5",
          "DISABLE_AUTOUPDATER": "1",
          "DISABLE_TELEMETRY": "1"
        },
        "enableArtifact": false,
        "permissions": {
          "deny": ["WebFetch"]
        }
      }
    }
  }
}
```

## Top-level fields

A profile has these top-level fields:

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Description
    key: description
rows:
  - field: "`schema_version`"
    required: true
    description: "See [Schema versions](#schema-versions)."
  - field: "`name`"
    required: true
    description: "The name that commands take with `--profile`: lowercase letters, digits, and hyphens, starting with a letter."
  - field: "`display_name`, `description`"
    required: false
    description: "A human-readable name and description."
  - field: "`gateway_origin`"
    required: true
    description: >-
      The origin of {{site.ai_gateway}}, without a path.
      Use `https://`, except for a gateway on this computer (see [Plain HTTP gateways](#plain-http-gateways)).
  - field: "`sign_in` and the identity provider fields"
    required: false
    description: "See [Sign-in fields](#sign-in-fields)."
  - field: "`routes`, `clients`"
    required: true
    description: >-
      The gateway routes, and the agent CLI blocks that use them.
      See [Routes](#routes) and [Clients](#clients).
  - field: "`mcp_servers`, `mcp_gateway_hosts`"
    required: false
    description: >-
      Gateway MCP servers for {{ site.claude_code }}, and the other hosts of your gateway that serve them.
      See [MCP servers](#mcp-servers).
  - field: "`gateway_settings`"
    required: false
    description: >-
      The gateway route that serves {{ site.claude_code }} managed settings to a fleet build.
      See [Fleet build options](/kong-harnesses/fleet-build-options/).
  - field: "`attribution`"
    required: false
    description: >-
      Up to 8 HTTP headers that agent CLIs send with each request.
      The gateway reads `Ai-Cost-NAME` headers as cost tags.
      A header can't be a reserved one, such as `Authorization`, `Cookie`, `Host`, `User-Agent`, or `X-Api-Key`.
  - field: "`gateway_ca_bundle`"
    required: false
    description: "Ignored, and accepted only so that older profiles import. Add the certificate authority to the system trust store instead."
{% endtable %}

### Plain HTTP gateways

A gateway on this computer (`localhost` or a loopback address) can use `http://`.
A proxy could read the credential sent over `http://`, so {{site.kong_harnesses}} doesn't send these requests through proxies:

* When a proxy variable applies to the gateway host, `profile apply` doesn't set up a client, and `credential` and `token` don't return a credential.
  Add the gateway host to `NO_PROXY` ([proxy configuration](https://code.claude.com/docs/en/network-config)).
* `profile apply` also writes `NO_PROXY` and `no_proxy` to {{ site.claude_code }} user settings.
  It stops when managed settings could route requests through a proxy.
* `fleet build`, `subscription` profiles, and profiles with an `oauth` [MCP](/ai-gateway/mcp/) server require an `https://` gateway.

## Sign-in fields

`sign_in` sets how developers get a credential.
We recommend the identity provider sign-in because it gives developers short-lived tokens instead of keys.

{% table %}
columns:
  - title: Value
    key: value
  - title: Use it when
    key: when
rows:
  - value: "Not set"
    when: >-
      Developers have accounts in your OpenID Connect identity provider.
      They run `kong-harnesses login`.
  - value: "`static_key`"
    when: >-
      The gateway checks keys that you give to each developer.
      They save the key with `login`.
  - value: "`environment_key`"
    when: >-
      A CI job runs the agent CLI.
      Each command reads `KONG_HARNESSES_STATIC_KEY`.
  - value: "`subscription`"
    when: >-
      Developers use their own Claude Pro or Max subscription.
      {{ site.claude_code }} sends that sign-in for model requests and the identity provider token in a separate header, so the gateway can identify the developer.
      Requires an `https://` gateway.
{% endtable %}

The identity provider fields apply when `sign_in` isn't set or is `subscription`, and a `static_key` or `environment_key` profile can't have them.
`profile create` fills them from [OIDC](/ai-gateway/openid-connect/) discovery.
Each URL other than `redirect_uri` uses `https://`.

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Description
    key: description
rows:
  - field: "`issuer`, `discovery_url`"
    required: true
    description: "The issuer URL of the identity provider, and its OIDC discovery document."
  - field: "`authorization_endpoint`, `token_endpoint`, `jwks_uri`"
    required: true
    description: "The endpoints from the discovery document."
  - field: "`client_id`"
    required: true
    description: "The ID of the public client that you registered for {{site.kong_harnesses}}."
  - field: "`audience`"
    required: true
    description: "The resource identifier of the gateway, as an absolute URI."
  - field: "`scopes`"
    required: true
    description: "The requested scopes, including `openid` and `offline_access`."
  - field: "`redirect_uri`"
    required: false
    description: >-
      Where the identity provider sends the browser after sign-in.
      A loopback `http://` URL, `http://localhost:9876/callback` by default, that you must register with the identity provider.
  - field: "`audience_parameter`"
    required: false
    description: >-
      How the sign-in request sends the audience: `resource` (default), `audience`, or `none`.
      The `aud` claim of the token can differ, for example with Microsoft Entra ID.
  - field: "`revocation_endpoint`"
    required: false
    description: "The endpoint that `logout` uses to revoke the sign-in."
  - field: "`public_client_evidence`"
    required: false
    description: "Set to `deployment` when the discovery document doesn't list the `none` token endpoint authentication method, and you've confirmed that the client is public."
  - field: "`max_access_token_lifetime_seconds`"
    required: false
    description: >-
      From 365 to 86400, default 3600.
      The identity provider must issue tokens that last at least 365 seconds.
{% endtable %}

### Security identity

A saved sign-in belongs to one security identity: the identity provider fields, `gateway_origin`, and `sign_in`.
When a replacement profile changes any of them, developers sign in again, as [Sign in to a profile](/kong-harnesses/sign-in/#sign-in-to-a-profile) describes.
An `environment_key` profile doesn't save a sign-in, and a change to other fields keeps it.
You can't change the security identity while an agent CLI uses the profile.
Run `profile cleanup` for that client or apply another profile there, replace the profile, then apply it again.

## Routes

`routes` maps 1 to 16 route names to the protocol that the gateway serves on each, and each client block uses one.

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Description
    key: description
rows:
  - field: "`protocol`"
    required: true
    description: "`anthropic-messages`, `foundry-messages` (Microsoft Foundry), or `bedrock-mantle-messages` (Amazon Bedrock Mantle)."
  - field: "`tool_reference`"
    required: true
    description: "`true` when the route serves the tool references that {{ site.claude_code }} tool search sends."
  - field: "`advisor`"
    required: true
    description: "`true` when the route serves the advisor tool."
  - field: "`artifact`"
    required: true
    description: "`true` when the route serves the artifact tool."
{% endtable %}

## Clients

`clients` has one block for each agent CLI that `profile apply` sets up.
The only block is `claude-code`, and its `route` sets the route that it uses.
A `subscription` profile requires an `anthropic-messages` route.

### Claude Code

The `claude-code` block has these fields:

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Description
    key: description
rows:
  - field: "`route`"
    required: true
    description: "The route that {{ site.claude_code }} uses."
  - field: "`settings`"
    required: true
    description: "Required from version 22. See [Settings](#settings)."
  - field: "`model_metadata`"
    required: false
    description: >-
      How the `/model` picker describes a gateway model.
      See [Model metadata](#model-metadata).
  - field: "`default_behaves_as`"
    required: false
    description: >-
      Version 23 and later.
      The Claude model ID that each gateway model acts like when its ID doesn't contain `claude` or `anthropic` and `model_metadata` doesn't name one.
      Name a model whose context window the gateway models can hold.
  - field: "`pricing`"
    required: false
    description: >-
      The prices that {{ site.claude_code }} uses to show cost.
      See [Pricing](#pricing).
  - field: "`status_line_served_model`"
    required: false
    description: >-
      Version 23 and later.
      `false` makes the [status bar](/kong-harnesses/statusline/) show only the model that {{ site.claude_code }} reports, not the model that served the turn.
{% endtable %}

#### Settings

`settings` holds {{ site.claude_code }} [settings](https://code.claude.com/docs/en/settings), with the same keys and values as `settings.json`, and `profile apply` writes them to the {{ site.claude_code }} user settings.
Write each value in `env` as a string.
Run `kong-harnesses profile apply PROFILE_NAME --dry-run` to see what a profile writes.

* Set the nine model variables in `env` that the example shows.
  Set `CLAUDE_CODE_MAX_CONTEXT_TOKENS` too when the gateway models have a smaller context window than {{ site.claude_code }} expects.
* Don't set the gateway connection, the sign-in, proxy and certificate variables, `availableModels`, or `modelPricing`.
  `profile import` refuses them, because the profile fields, `model_metadata`, `pricing`, and `fleet build` set them, and each computer keeps its own proxy and certificate settings.
* `profile import` refuses a setting that turns on tool search, the advisor tool, or artifacts when the route doesn't serve that feature.
* For the settings that turn off traffic outside the gateway, see [{{ site.claude_code }} traffic outside {{site.ai_gateway}}](/kong-harnesses/claude-code-outside-traffic/).

Settings that can run commands, contact other hosts, or install plugins need the developer's approval.
[`setup`](/kong-harnesses/setup/) and [`profile apply`](/kong-harnesses/profile/apply/) list them and ask at a terminal, and `--approve-native-settings` approves them in a script.

To start from your own {{ site.claude_code }} settings, merge a settings file into a saved profile with [`profile import-settings`](/kong-harnesses/profile/import-settings/).
The profile keeps its own value when both set the same key.

#### Legacy {{ site.claude_code }} fields

Versions 12 to 21 set {{ site.claude_code }} with `models`, choices such as `auto_updates`, `telemetry`, and `request_shape` in place of `settings`.
{{site.kong_harnesses}} still reads these profiles, but you can't add `settings` to them.
To move a profile to the current format, write a converted copy with [`profile convert`](/kong-harnesses/profile/convert/):

```sh
kong-harnesses profile convert work --output work-native.json
```

Review the changes that the command lists.
If an agent CLI uses the profile, run `kong-harnesses profile cleanup` first, then import the new file with `profile import`.

#### Model metadata

Maps a gateway model ID to how the `/model` picker describes it.
Each entry sets at least one field.

{% table %}
columns:
  - title: Field
    key: field
  - title: Description
    key: description
rows:
  - field: "`behaves_as`"
    description: "The Claude model ID that the gateway model acts like, starting with `claude-`."
  - field: "`max_input_tokens`, `max_tokens`"
    description: "The largest input and output, in tokens."
  - field: "`web_search`"
    description: "Whether the model serves the web search tool."
{% endtable %}

#### Pricing

The block sets `multiplier`, `models`, or both.

{% table %}
columns:
  - title: Field
    key: field
  - title: Description
    key: description
rows:
  - field: "`multiplier`"
    description: >-
      A number above 0 and up to 10 that multiplies every price in `models`.
      The default is 1.
  - field: "`models`"
    description: >-
      Maps a gateway model ID to its `input`, `output`, `cache_read`, and `cache_write` prices, in USD per million tokens.
      Each model sets all four.
{% endtable %}

## MCP servers

`mcp_servers` maps server names to gateway MCP servers for {{ site.claude_code }}.

{% table %}
columns:
  - title: Field
    key: field
  - title: Required
    key: required
  - title: Description
    key: description
rows:
  - field: "`path` or `url`"
    required: true
    description: >-
      A `path` on the gateway origin, which starts with `/` and doesn't end with `/`.
      From version 19, an absolute `url` instead, on a host in `mcp_gateway_hosts` or on another server.
  - field: "`sign_in`"
    required: false
    description: >-
      Leave it unset to send the model sign-in, or the identity provider sign-in of a `subscription` profile.
      Set `oauth` for a server with its own OAuth sign-in, `key` for a server that takes a key from you, or, from version 19, `none` for an `https://` server that gets no sign-in from {{site.kong_harnesses}}.
  - field: "`oauth_client_id`, `oauth_callback_port`"
    required: false
    description: >-
      For `oauth` servers only.
      A port of `0` doesn't use a callback port.
  - field: "`key_header`"
    required: false
    description: >-
      For `key` servers only.
      The header that sends the key.
      The default is `apikey`.
{% endtable %}

`mcp_gateway_hosts` lists the other hosts of your gateway, as `host` or `host:port`, that get the model sign-in.
A server with the model sign-in must be on the gateway origin or on one of these hosts.

The `sign_in` setting of the profile limits the servers that it can list:

{% table %}
columns:
  - title: Profile
    key: profile
  - title: MCP servers it can list
    key: servers
rows:
  - profile: "`sign_in: static_key`"
    servers: "`oauth`, `key`, and `none` servers."
  - profile: "`sign_in: environment_key`"
    servers: "`oauth` and `none` servers."
  - profile: "An `http://` gateway"
    servers: "No `oauth` servers."
{% endtable %}

## Profile file encoding

`profile import` reads UTF-8, and UTF-16LE or UTF-16BE with a byte-order mark.
The size limit applies to the file as saved, so a UTF-16 file holds about half as much text.

## Schema versions

`schema_version` controls which fields a profile can use.
`profile create` writes version 22, and a release can't read newer versions than it knows, so older releases can't import it.
To share one profile across releases, use the lowest version that has every field that you need.
For 0.22.x and 0.23.x releases, create the profile with `profile create --legacy-format`, which writes version 19.

{% table %}
columns:
  - title: Version
    key: version
  - title: Adds
    key: adds
  - title: Release
    key: release
rows:
  - version: "1 to 6"
    adds: "Sign-in and gateway fields, `models`, `attribution`, `telemetry`, `revocation_endpoint`, `audience_parameter`, `public_client_evidence`."
    release: "0.1.0"
  - version: "7"
    adds: "`haiku` and `max_context_tokens` in `models`."
    release: "0.2.0"
  - version: "8 to 11"
    adds: "`request_shape`, `auto_updates`, `model_metadata`, `pricing`."
    release: "0.5.0"
  - version: "12"
    adds: >-
      `routes`, `clients`, `sign_in`, and `mcp_servers`.
      {{ site.claude_code }} fields move into `clients.claude-code`, and every `models` role except `max_context_tokens` is required.
    release: "0.6.0"
  - version: "14"
    adds: "The optional {{ site.claude_code }} choices."
    release: "0.9.0"
  - version: "17"
    adds: "`sign_in: environment_key`."
    release: "0.16.0"
  - version: "18"
    adds: "`auto_mode_gateway_check`, and new rules for what `auto_updates: false` and `feature_flags` write."
    release: "0.18.0"
  - version: "19"
    adds: "MCP server `url`, `sign_in: none`, and `mcp_gateway_hosts`."
    release: "0.22.0"
  - version: "22"
    adds: "`settings` in place of the legacy {{ site.claude_code }} fields, and `gateway_settings`."
    release: "0.25.0"
  - version: "23"
    adds: "`default_behaves_as` and `status_line_served_model`."
    release: "0.26.0"
{% endtable %}

Some values require a newer release than their version:

{% table %}
columns:
  - title: Value
    key: value
  - title: Release
    key: release
rows:
  - value: "`foundry-messages` and `bedrock-mantle-messages` routes"
    release: "0.8.0"
  - value: "`sign_in: static_key` and `mcp_servers`"
    release: "0.14.0"
  - value: "`sign_in: subscription`"
    release: "0.17.0"
  - value: "An `http://` `gateway_origin`"
    release: "0.17.1"
{% endtable %}
