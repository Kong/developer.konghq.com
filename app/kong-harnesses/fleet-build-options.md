---
title: "Plan a {{ site.claude_code }} fleet build with kong-harnesses"
description: Choose the delivery method, MCP server mode, host settings, WSL inheritance, version bounds, and model overrides for a {{ site.claude_code }} fleet build with kong-harnesses.

content_type: reference
layout: reference

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

tags:
  - ai
  - anthropic
  - cli

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Roll out a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/roll-out-claude-code-through-mdm/
  - text: Pin a {{ site.claude_code }} fleet to a tested version range
    url: /kong-harnesses/pin-a-claude-code-fleet/
  - text: Move a {{ site.claude_code }} fleet to a new model
    url: /kong-harnesses/move-a-claude-code-fleet-to-a-new-model/
  - text: Remove a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/remove-a-claude-code-fleet-build/
  - text: "{{ site.claude_code }} managed settings"
    url: https://code.claude.com/docs/en/managed-settings
---

`kong-harnesses fleet build` writes [{{ site.claude_code }} managed settings](https://code.claude.com/docs/en/managed-settings) and a machine-wide profile for one group of computers that share a platform, delivery method, and policy.
In the `exclusive` [MCP](/ai-gateway/mcp/) mode, it also writes `managed-mcp.json`.
To deploy the build, see [Roll out a {{ site.claude_code }} fleet build with kong-harnesses](/kong-harnesses/roll-out-claude-code-through-mdm/).

<!-- TODO: link the generated `kong-harnesses fleet build` flag reference here when it is published. -->

{:.warning}
> **Keep secrets out of managed files.**
> Every account on a computer can read managed settings and `managed-mcp.json`.
> Remove secrets from the `--policy` and `--mcp-config` files, including `env`, `ANTHROPIC_CUSTOM_HEADERS`, and MCP server definitions.
> Use [per-user credentials](https://code.claude.com/docs/en/managed-mcp#authenticate-with-per-user-credentials) instead.

{{ site.claude_code }} uses only the highest-ranked source that sets a key: remote settings, then the MDM policy, then managed settings files.
See the [managed settings reference](https://code.claude.com/docs/en/managed-settings).
`fleet build` reports conflicts in `--policy` and the fix for each.

## Choose the delivery method

`--delivery` sets how the build reaches the computers:

{% table %}
columns:
  - title: Flag
    key: flag
  - title: Platforms
    key: platforms
  - title: What to pass
    key: usage
rows:
  - flag: "`--delivery file` (default)"
    platforms: "macOS, Linux, Windows"
    usage: >-
      The build writes `managed-settings.d/kong-harnesses.json`.
      Pass your `managed-settings.json` with `--policy 'POLICY_FILE'`, or `--no-policy`.
  - flag: "`--delivery mdm`"
    platforms: "macOS, Windows"
    usage: "Pass your MDM policy with `--policy 'POLICY_FILE'`, or `--no-policy`."
{% endtable %}

An MDM policy that sets {{ site.claude_code }} settings outranks a file build.

### Check your existing policy

`fleet build` doesn't read every policy source, so check these yourself:

{% table %}
columns:
  - title: Source
    key: check
  - title: What to do
    key: action
rows:
  - check: "Remote settings"
    action: >-
      Move them into MDM or `managed-settings.json`.
      Delete them after you deploy to every computer they cover.
  - check: "Remote policy credentials"
    action: "Remove credentials that load a conflicting remote policy: an organization claude.ai sign-in, `CLAUDE_CODE_OAUTH_TOKEN`, or a direct API key."
  - check: "Drop-ins (`--delivery file`)"
    action: >-
      Remove `policyHelper`, `policyHelpers`, `forceLoginMethod`, `forceLoginGatewayUrl`, `forceLoginOrgUUID`, `enforceAnthropicSignIn`, and any `allowedProviders` entry other than `customEndpoint` from each file in `managed-settings.d/`.
      Make sure no drop-in that sorts after `kong-harnesses.json` sets `apiKeyHelper`, `env`, or `modelPicker`.
  - check: "Custom headers"
    action: "Move non-secret headers from managed settings files, and from drop-ins that sort before `kong-harnesses.json`, into `--policy`."
  - check: "Merged sources"
    action: "When an MDM build sets `managedSourcesBehavior: \"merge\"`, include the key in `--policy`, and make sure the other sources don't add conflicting keys."
  - check: "All sources"
    action: "Make sure `disableAllHooks` isn't `true`, and that `availableModels` and `deniedModels` allow every model in the build."
{% endtable %}

### MDM policy location

Pass your MDM policy to `--policy` from the place where each platform stores it:

{% table %}
columns:
  - title: Platform
    key: platform
  - title: Location
    key: location
  - title: "`--policy` file"
    key: file
rows:
  - platform: "macOS"
    location: "The `com.anthropic.claudecode` preference domain"
    file: "The XML `com.anthropic.claudecode.plist`"
  - platform: "Windows"
    location: "The `REG_SZ` value `Settings` under `HKLM\\SOFTWARE\\Policies\\ClaudeCode`"
    file: "The `Settings` JSON, not a `.reg` file"
{% endtable %}

## Choose an MCP server mode

`--mcp-servers` sets how managed computers get the gateway MCP servers in your profile, and whether developers can add others.
It's required when the profile has gateway MCP servers, and defaults to `allowlist` otherwise.
From strictest to least strict, the modes are `exclusive`, `allowlist`, and `any`.

{% table %}
columns:
  - title: Mode
    key: mode
  - title: What it does
    key: behavior
  - title: Flags
    key: flags
rows:
  - mode: "`exclusive`"
    behavior: >-
      {{ site.claude_code }} loads only the servers in `managed-mcp.json`, which the build writes with the gateway servers.
      It requires at least one gateway MCP server.
    flags: >-
      Pass your `managed-mcp.json` with `--mcp-config 'MCP_CONFIG_FILE'`, if you have one.
      Don't combine with `--mcp-url`, `--mcp-command`, or `--wsl inherit`.
  - mode: "`allowlist`"
    behavior: >-
      Developers can add only the servers you allow (`allowManagedMcpServersOnly: true`).
      They run `kong-harnesses profile activate PROFILE_NAME --client claude-code`.
    flags: >-
      Add `--mcp-url 'URL_PATTERN'` for each remote server, or `--mcp-command 'COMMAND_JSON_ARRAY'` for each stdio server.
      Don't combine with `--mcp-config`.
  - mode: "`any`"
    behavior: >-
      Developers manage their own servers, and run `profile activate` as in `allowlist`.
      The build doesn't add an MCP lock and keeps existing ones.
    flags: "Don't use `--mcp-url`, `--mcp-command`, or `--mcp-config`."
{% endtable %}

### Before you build

In every managed source you control:

* Remove or narrow each `deniedMcpServers` entry that matches a gateway MCP server.
* Remove `--mcp-config` and `--strict-mcp-config` from wrappers, aliases, and IDE settings.

In the `allowlist` and `any` modes, {{ site.claude_code }} skips the plugin that `profile activate` installs when your policy sets any of these:

{% table %}
columns:
  - title: Setting
    key: setting
  - title: Blocks the plugin when
    key: when
rows:
  - setting: "`managed-mcp.json`"
    when: "The file exists."
  - setting: "`strictPluginOnlyCustomization`"
    when: "It's `true`, or a list that includes `skills`, `agents`, `hooks`, or `mcp`."
  - setting: "`strictKnownMarketplaces` or `allowedMarketplaces`"
    when: "It's set without `{\"source\": \"skills-dir\"}`."
  - setting: "`blockedMarketplaces`"
    when: "It lists `{\"source\": \"skills-dir\"}`."
{% endtable %}

Either use `--mcp-servers exclusive`, or change the setting in `--policy` and in every other managed source.

### Allowlist values and quoting

In `allowlist` mode, pass each server that developers can add.
Neither flag accepts `${...}`.

{% table %}
columns:
  - title: Flag
    key: flag
  - title: Value
    key: value
  - title: Example
    key: example
rows:
  - flag: "`--mcp-url`"
    value: "A remote URL that starts with `http://`, `https://`, or `*://`, with optional `*` wildcards."
    example: "`'https://MCP_HOST/*'`"
  - flag: "`--mcp-command`"
    value: "A non-empty JSON array of strings that matches the exact stdio command."
    example: "`'[\"npx\",\"-y\",\"PACKAGE\"]'`"
{% endtable %}

Quote each value so the shell keeps the `*` and the JSON quotes.
On macOS, Linux, and PowerShell 7.3 or later, use single quotes.
In Windows PowerShell 5.1, escape each inner double quote with `\`.

## Choose host settings and WSL

### Host settings

Apps that embed {{ site.claude_code }}, such as IDE extensions and Agent SDK apps, can pass their own settings to it.
`--host-settings` controls whether those settings can add to your policy:

{% table %}
columns:
  - title: Value
    key: value
  - title: What it does
    key: effect
rows:
  - value: "`ignore` (default)"
    effect: "Host apps can't add to your policy."
  - value: "`merge`"
    effect: >-
      Host apps can add permission allow rules, sandbox network domains, and sandbox read paths.
      Each one has a [managed setting that locks it](https://code.claude.com/docs/en/managed-settings).
{% endtable %}

Host apps must not pass `forceLoginOrgUUID`, an `availableModels` list that leaves out models in the build, or a plugin blocker.
Claude Desktop doesn't call `apiKeyHelper`, so it requires its own [third-party gateway configuration](https://code.claude.com/docs/en/llm-gateway-connect#desktop-app).

### WSL on Windows

By default, {{ site.claude_code }} in WSL reads only `/etc/claude-code` and ignores your Windows policy.
`--wsl inherit` makes it use the Windows settings of this build, through helpers that run the Windows `kong-harnesses.exe`.
It requires:

* Windows interoperability turned on
* A supported Linux {{ site.claude_code }} install in each distribution
* Any private gateway CA trusted in each distribution

{:.warning}
> `--wsl inherit` doesn't work with `--mcp-servers exclusive`, because gateway MCP servers don't load in WSL.
>
> `env` merges into WSL, so leave `NODE_EXTRA_CA_CERTS`, `CLAUDE_CODE_CLIENT_CERT`, and `CLAUDE_CODE_CLIENT_KEY` out of all Windows administrator sources.

When you don't use `--wsl inherit`, make sure those sources leave out `wslInheritsWindowsSettings` or set it to `false`.

## Set version bounds

`--claude-code-minimum` and `--claude-code-maximum` limit the {{ site.claude_code }} versions that managed computers can run.
Pass versions as three numbers separated by dots, such as `2.1.300`.
If `--policy` also sets a bound, pass the same version in the flag.
{{ site.claude_code }} doesn't start outside the range, and running sessions continue until they restart.
For the earliest supported values, see [Pin a {{ site.claude_code }} fleet to a tested version range](/kong-harnesses/pin-a-claude-code-fleet/).

On Homebrew installs, pin the version in your install tool, because updates use `brew upgrade`.
For Claude Desktop, deploy a release that bundles a version in the range, and turn off its automatic updates.

## Override models

The build takes models from your profile.
`--model` gives a Claude family a different model.
Pass it once for each family, as `--model NEW_MODEL_ID` or `--model sonnet=NEW_MODEL_ID`, where the family is `opus`, `sonnet`, `haiku`, or `fable`.

* The build updates the family slot and each role that used the previous model.
* It adds `modelPricing` when the profile or {{ site.ai_gateway }} provides all the USD rates.
* It doesn't change the profile on your build computer, so pass `--model` again on each rebuild, unless you pass `--profile-models`.

## Rebuild from a record

To change a deployed build, pass its `kong-harnesses-fleet-BUILD_ID.json` record with `--record`.
A rebuild fails when it drops a choice that the record holds, so pass the same flag again, or revert it:

{% table %}
columns:
  - title: Earlier flag
    key: earlier
  - title: To revert
    key: revert
rows:
  - earlier: "`--model`"
    revert: "Pass `--profile-models`, and leave out the family's `--model`."
  - earlier: "`--mcp-servers`"
    revert: >-
      From `any`, pass `allowlist` or `exclusive`.
      From `exclusive`, [remove the build](/kong-harnesses/remove-a-claude-code-fleet-build/) and start a new one without `--record`.
  - earlier: "`--claude-code-minimum`, `--claude-code-maximum`"
    revert: "Pass `--claude-code-any-version`."
  - earlier: "`--host-settings merge`"
    revert: "Pass `--host-settings ignore`, and make sure no policy source sets `parentSettingsBehavior` to `merge`."
  - earlier: "`--wsl inherit`"
    revert: "Pass `--wsl ignore`, and make sure no Windows administrator source enables `wslInheritsWindowsSettings`."
  - earlier: "`--mcp-url`, `--mcp-command`"
    revert: "Pass `--gateway-mcp-only` to drop the entries you don't list."
{% endtable %}
