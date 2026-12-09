---
title: "Plan a {{ site.claude_code }} fleet build with kong-harnesses"
description: Choose the delivery method, MCP server mode, host settings, WSL inheritance, Claude Desktop policy, version bounds, and model overrides for a {{ site.claude_code }} fleet build with kong-harnesses.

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
  - text: Serve {{ site.claude_code }} fleet settings from a gateway settings route
    url: /kong-harnesses/gateway-settings-route/
  - text: Change a {{ site.claude_code }} fleet
    url: /kong-harnesses/change-a-claude-code-fleet/
  - text: Remove a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/remove-a-claude-code-fleet-build/
  - text: "{{ site.claude_code }} managed settings"
    url: https://code.claude.com/docs/en/managed-settings
---

Plan one [`fleet build`](/kong-harnesses/fleet/build/) for each group of computers that share a platform, delivery method, and policy.
The build writes [{{ site.claude_code }} managed settings](https://code.claude.com/docs/en/managed-settings), a Claude Desktop policy, and a machine-wide profile.
Managed settings are the settings that an organization sets on its computers and that developers can't override.
To deploy the build, see [Roll out a {{ site.claude_code }} fleet build with kong-harnesses](/kong-harnesses/roll-out-claude-code-through-mdm/).

{% mermaid %}
flowchart TD
  P[Profile] --> B(kong-harnesses fleet build)
  B --> M[{{ site.claude_code }} managed settings
  Claude Desktop policy
  Machine-wide profile]
  B -.->|with a gateway settings route| S[gateway-settings.json]
  M --> D(MDM tool or configuration management)
  S -.->|you serve it at the route| G[{{site.ai_gateway_name}}]
  D --> C[Company computers]
  G -.->|kong-harnesses fetches it| C
{% endmermaid %}

For example, a macOS build that keeps every default:

```sh
kong-harnesses fleet build --profile work --platform macos --no-policy --output-dir fleet
```

[Roll out a fleet build](/kong-harnesses/roll-out-claude-code-through-mdm/#build-the-managed-settings) has the command for each platform.

{:.warning}
> Every account on a computer can read managed settings and `managed-mcp.json`, so keep secrets out of the `--policy` and `--mcp-config` files, including `env`, `ANTHROPIC_CUSTOM_HEADERS`, and MCP server definitions. Use [per-user credentials](https://code.claude.com/docs/en/managed-mcp#authenticate-with-per-user-credentials) instead.

{% table %}
columns:
  - title: Choice
    key: choice
  - title: Flag and default
    key: flag
  - title: Section
    key: link
rows:
  - choice: "How the build reaches the computers"
    flag: "`--delivery file` (default) or `mdm`"
    link: "[Delivery method](#choose-the-delivery-method)"
  - choice: "Which MCP servers developers can add"
    flag: "`--mcp-servers allowlist` (default), `exclusive` or `any`"
    link: "[MCP server mode](#choose-an-mcp-server-mode)"
  - choice: "Whether IDE extensions can add to the policy, and whether WSL uses it"
    flag: "`--host-settings ignore` and `--wsl ignore` (defaults)"
    link: "[Host settings and WSL](#choose-host-settings-and-wsl)"
  - choice: "Your current Claude Desktop policy"
    flag: "`--desktop-policy` or, on Windows, `--no-desktop-policy`"
    link: "[Claude Desktop policy](#include-the-claude-desktop-policy)"
  - choice: "Which {{ site.claude_code }} versions may run"
    flag: "`--claude-code-minimum`, `--claude-code-maximum`"
    link: "[Version bounds](#set-version-bounds)"
  - choice: "A model other than the profile's"
    flag: "`--model`"
    link: "[Models](#override-models)"
{% endtable %}

## Choose the delivery method

When you use `--delivery file` (macOS, Linux, Windows), the build writes `managed-settings.d/kong-harnesses.json`.
Pass your `managed-settings.json` with `--policy`, or `--no-policy`.
When you use `--delivery mdm` (macOS, Windows), pass your mobile device management (MDM) policy with `--policy`, or `--no-policy`.
{{ site.claude_code }} uses only the highest-ranked source that sets a key: remote settings, then the MDM policy, then managed settings files.
`fleet build` reports conflicts in `--policy` with the fix.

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
    action: "Move them into MDM or `managed-settings.json`, and delete them after you deploy to every computer they cover."
  - check: "Remote policy credentials"
    action: "Remove credentials that load a conflicting remote policy: an organization claude.ai sign-in, `CLAUDE_CODE_OAUTH_TOKEN`, or a direct API key."
  - check: "Drop-ins (`--delivery file`)"
    action: >-
      Remove `policyHelper`, `policyHelpers`, `forceLoginMethod`, `forceLoginGatewayUrl`, `forceLoginOrgUUID`, `enforceAnthropicSignIn`, and `allowedProviders` entries other than `customEndpoint` from `managed-settings.d/`.
      No drop-in that sorts after `kong-harnesses.json` may set `apiKeyHelper`, `env`, or `modelPicker`.
  - check: "Custom headers"
    action: "Move non-secret headers from managed settings files, and from drop-ins that sort before `kong-harnesses.json`, into `--policy`."
  - check: "Merged sources"
    action: "With `managedSourcesBehavior: \"merge\"` in an MDM build, put the key in `--policy`, and keep conflicting keys out of other sources."
  - check: "All sources"
    action: "Make sure that `disableAllHooks` isn't `true`, and that `availableModels` and `deniedModels` allow every model in the build."
  - check: "Deny rules"
    action: "The build denies shell use of the kong-harnesses `token`, `credential`, `mcp-headers`, and `relay` commands. If a higher source sets `permissions.deny`, copy these rules into it, or set `managedSourcesBehavior: \"merge\"`."
{% endtable %}

### MDM policy location

Pass the MDM policy as the XML `com.anthropic.claudecode.plist` on macOS, and on Windows as the `Settings` JSON from the `REG_SZ` value under `HKLM\SOFTWARE\Policies\ClaudeCode`, not a `.reg` file.

## Choose an MCP server mode

`--mcp-servers` is required when the profile has gateway MCP servers.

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
    behavior: "{{ site.claude_code }} loads only `managed-mcp.json`, which the build writes with the gateway servers. Needs at least one gateway MCP server."
    flags: "`--mcp-config` with your `managed-mcp.json`, if any. Not with `--mcp-url`, `--mcp-command`, or `--wsl inherit`."
  - mode: "`allowlist`"
    behavior: "Developers can add only the servers you allow, and run `profile apply` for the gateway servers."
    flags: "`--mcp-url` or `--mcp-command` for each allowed server. Not with `--mcp-config`."
  - mode: "`any`"
    behavior: "Developers manage their own servers within the MCP restrictions that your policy already sets, and run `profile apply` for the gateway servers."
    flags: "None of `--mcp-url`, `--mcp-command`, or `--mcp-config`."
{% endtable %}

### Before you build

* Remove or narrow each `deniedMcpServers` entry that matches a gateway MCP server, and remove `--mcp-config` and `--strict-mcp-config` from wrappers and IDE settings.
* In `allowlist` and `any`, {{ site.claude_code }} skips the gateway MCP plugin when a policy has `managed-mcp.json`, a `strictPluginOnlyCustomization` that covers `skills`, `agents`, `hooks`, or `mcp`, a `strictKnownMarketplaces` or `allowedMarketplaces` without `{"source": "skills-dir"}`, or a `blockedMarketplaces` that lists it. Use `exclusive`, or change those settings.

### Allowlist values and quoting

`--mcp-url` takes a URL starting with `http://`, `https://`, or `*://`, with optional `*`, such as `'https://MCP_HOST/*'`.
`--mcp-command` takes the exact stdio command as a JSON array, such as `'["npx","-y","PACKAGE"]'`.
Neither accepts `${...}`.
Use single quotes.
In Windows PowerShell 5.1, also escape each inner double quote with `\`.

## Choose host settings and WSL

### Host settings

When you use `--host-settings merge`, apps that embed {{ site.claude_code }}, such as IDE extensions, can add permission allow rules, sandbox domains, and sandbox read paths.
Each has a [managed setting that locks it](https://code.claude.com/docs/en/managed-settings).
The default, `ignore`, lets them add nothing.
Host apps must not pass `forceLoginOrgUUID`, an `availableModels` list that leaves out models in the build, or a plugin blocker.

### WSL on Windows

When you use `--wsl inherit`, {{ site.claude_code }} in WSL uses the Windows settings of the build.
Without it, WSL reads only `/etc/claude-code`.
It needs Windows interoperability, a supported Linux {{ site.claude_code }} in each distribution, and any private gateway CA trusted there, and doesn't work with `--mcp-servers exclusive`.
Keep `NODE_EXTRA_CA_CERTS`, `CLAUDE_CODE_CLIENT_CERT`, and `CLAUDE_CODE_CLIENT_KEY` out of Windows administrator sources, because `env` merges into WSL.
Without `--wsl inherit`, those sources must leave out `wslInheritsWindowsSettings` or set it to `false`.

## Include the Claude Desktop policy

When the profile has a gateway, the build also writes a [Claude Desktop policy](https://claude.com/docs/third-party/claude-desktop/configuration) that points Desktop at the gateway with the same sign-in.
The gateway must serve `POST /v1/messages`.
It writes `mdm/com.anthropic.claudefordesktop.mobileconfig` on macOS, `root/etc/claude-desktop/managed-settings.json` on Linux, and `claude-desktop.reg` (under `mdm/` for an MDM build) on Windows.
To keep your Desktop settings, pass your current policy with `--desktop-policy`.
A Windows build needs it or `--no-desktop-policy`.
First remove credentials from it, turn off bootstrap, set `deploymentMode` to `3p` or remove it, and remove `forceLoginMethod`, `forceLoginOrgUUID`, and `forceLoginGatewayUrl` from the {{ site.claude_code }} policy.
Without a [gateway settings route](/kong-harnesses/gateway-settings-route/), add `--host-settings merge` so the Code tab keeps the Desktop limits.
When you use a route, set the Desktop limits in the route body.

## Set version bounds

`--claude-code-minimum` (`2.1.278` or later) and `--claude-code-maximum` (`2.1.285` or later) limit the {{ site.claude_code }} versions, in the form `2.1.300`.
A Windows build needs a minimum, from the flag or `requiredMinimumVersion` in `--policy`.
If `--policy` sets a bound, pass the same version in the flag.
{{ site.claude_code }} doesn't start outside the range, and running sessions continue until they restart.
On Homebrew installs, pin the version in your install tool.
For Claude Desktop, deploy a release that bundles a version in the range, with automatic updates off.
See [Limit the {{ site.claude_code }} versions](/kong-harnesses/change-a-claude-code-fleet/#limit-the-claude-code-versions) for the values to choose.

## Override models

The build takes models from the profile.
`--inference` also checks that the gateway serves one, with one billed request.
`--model NEW_MODEL_ID` or `--model FAMILY=NEW_MODEL_ID` (`opus`, `sonnet`, `haiku`, or `fable`) moves that family and each role that used its previous model.
It doesn't change the profile, so pass it again on each rebuild or use `--profile-models`.
The build adds `modelPricing` when the profile or {{ site.ai_gateway }} has all the USD rates.
To change a deployed build, see [Change a {{ site.claude_code }} fleet](/kong-harnesses/change-a-claude-code-fleet/).
