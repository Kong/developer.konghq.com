---
title: "{{ site.claude_code }} behind the gateway"
description: "Lists the {{ site.claude_code }} features that change when a {{site.kong_harnesses}} profile routes the session through {{site.ai_gateway}}, the traffic that still goes to other hosts and the profile settings that turn it off, and the Claude products that don't use the profile."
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
  - anthropic

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Sign in to {{ site.claude_code }} with kong-harnesses
    url: /kong-harnesses/sign-in/claude-code/
  - text: "{{site.kong_harnesses}} profile file"
    url: /kong-harnesses/profile-file/
  - text: "{{site.kong_harnesses}} doctor"
    url: /kong-harnesses/doctor/
---

Some {{ site.claude_code }} features need a claude.ai or Anthropic Console account, send data to Anthropic, or behave differently with gateway models.
To inspect the {{ site.claude_code }} settings in a profile, run `kong-harnesses profile get PROFILE_NAME`.

## Features that change

{% table %}
columns:
  - title: Feature
    key: feature
  - title: Why it changes
    key: why
  - title: What you can do
    key: recover
rows:
  - feature: Cost warnings
    why: They report Anthropic API spend, and a gateway session doesn't incur Anthropic API spend.
    recover: Nothing to do.
  - feature: "`/cost` prices"
    why: "{{ site.claude_code }} prices each model at Anthropic's prices, not at your gateway's prices."
    recover: >-
      If the profile or the gateway states prices, `profile apply` asks to install them.
      The install needs administrator rights, and works only on macOS and Linux.
      A model without a stated price keeps the price that {{ site.claude_code }} uses by default.
  - feature: WebSearch on some models
    why: >-
      Some models cannot search the web, but answer as if they did.
      When the gateway or the profile names such a model, WebSearch says that no search ran.
    recover: Switch to a Claude model with `/model` when you need a web search.
  - feature: Context window of gateway models
    why: "{{ site.claude_code }} assumes a 1M-token window for a model ID that it doesn't know, so it can send more than a smaller gateway model accepts."
    recover: >-
      `profile apply` gives such a model a smaller window.
      It uses the window of the Claude model that you set in `behaves_as` in [`model_metadata`](/kong-harnesses/profile-file/#model-metadata) or in `default_behaves_as`, or the value of `CLAUDE_CODE_MAX_CONTEXT_TOKENS`.
{% endtable %}

## Features that depend on the profile and route

The profile and the {{site.ai_gateway}} route decide whether the advisor tool and tool search of {{ site.claude_code }} are on.
The Artifact tool works only in the cases that [Artifacts](#artifacts) lists.

## Features that {{ site.claude_code }} hides

{{ site.claude_code }} hides `/usage-credits`, organization memory sync and Remote Control, because they need a claude.ai sign-in or a direct connection to Anthropic.

## Traffic that goes outside the gateway

A {{site.kong_harnesses}} profile routes only the requests that {{ site.claude_code }} sends to its base URL through [{{site.ai_gateway}}](/ai-gateway/).
Other requests, such as usage metrics, update checks and feature flag lookups, go straight to services like Anthropic and GitHub, where the gateway can't log, limit or block them.
`kong-harnesses profile create` turns that traffic off by default, as [Turn off the outside traffic](#turn-off-the-outside-traffic) describes.

Each row is one kind of outside traffic and the setting in `clients.claude-code.settings` of the profile that turns it off.
The provider and account conditions of the profile still apply when the setting is omitted.

{% table %}
columns:
  - title: Traffic
    key: traffic
  - title: Hosts
    key: hosts
  - title: Setting that turns it off
    key: member
  - title: When it's off
    key: off
rows:
  - traffic: Usage metrics
    hosts: "`api.anthropic.com`, `http-intake.logs.us5.datadoghq.com`"
    member: '`env.DISABLE_TELEMETRY: "1"`'
    off: "No [usage metrics](https://code.claude.com/docs/en/data-usage#telemetry-services) go to Anthropic."
  - traffic: Feature flags
    hosts: "`api.anthropic.com`"
    member: '`env.CLAUDE_CODE_DISABLE_FEATURE_FLAGS: "1"`'
    off: "Features that [need feature flags](https://code.claude.com/docs/en/env-vars#features-that-need-feature-flag-fetching) stop, including claude.ai skill and plugin sync."
  - traffic: Error reports
    hosts: "`browser-intake-us5-datadoghq.com`"
    member: '`env.DISABLE_ERROR_REPORTING: "1"`'
    off: "Nothing changes. {{ site.claude_code }} sends error reports only on a direct Anthropic API connection, so a profile sends none."
  - traffic: Fast mode check
    hosts: "`api.anthropic.com`"
    member: '`env.CLAUDE_CODE_DISABLE_FAST_MODE: "1"`'
    off: "Fast mode is off. See [Fast mode](#fast-mode)."
  - traffic: WebFetch domain check
    hosts: "`api.anthropic.com`"
    member: "`skipWebFetchPreflight: true`"
    off: "WebFetch runs without Anthropic's [domain safety blocklist](https://code.claude.com/docs/en/data-usage#webfetch-domain-safety-check). Restrict domains with `WebFetch(domain:...)` permission rules."
  - traffic: claude.ai connectors
    hosts: "`mcp-proxy.anthropic.com`"
    member: '`env.ENABLE_CLAUDEAI_MCP_SERVERS: "false"`'
    off: "[claude.ai connectors](https://code.claude.com/docs/en/mcp#use-mcp-servers-from-claude-ai) don't load. With a gateway key, {{ site.claude_code }} has no claude.ai sign-in, so they can't load even when the setting is omitted."
  - traffic: "`/feedback`, `/bug` and `/share`"
    hosts: "Anthropic, `github.com`"
    member: '`env.DISABLE_FEEDBACK_COMMAND: "1"`'
    off: "No [feedback commands](https://code.claude.com/docs/en/data-usage#telemetry-services)."
  - traffic: Feedback survey
    hosts: "Anthropic"
    member: '`env.CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY: "1"`'
    off: "No [session quality surveys](https://code.claude.com/docs/en/data-usage#session-quality-surveys)."
  - traffic: Official marketplace install
    hosts: "`github.com`"
    member: '`env.CLAUDE_CODE_DISABLE_OFFICIAL_MARKETPLACE_AUTOINSTALL: "1"`'
    off: "{{ site.claude_code }} skips the [official marketplace](https://code.claude.com/docs/en/plugins/anthropic-marketplaces) auto-install."
  - traffic: Artifacts
    hosts: "`api.anthropic.com`, `*.frame.claudeusercontent.com`, `claude.ai`"
    member: "`enableArtifact: false`"
    off: "No publishing or reading of [artifacts](https://code.claude.com/docs/en/artifacts). See [Artifacts](#artifacts)."
  - traffic: Automatic updates and other nonessential traffic
    hosts: "`downloads.claude.ai`, `registry.npmjs.org`, `formulae.brew.sh`, `raw.githubusercontent.com`, `api.anthropic.com`"
    member: '`env.DISABLE_AUTOUPDATER: "1"` and `env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1"`'
    off: "{{ site.claude_code }} doesn't update itself, its plugins or its marketplaces. Upgrade with `claude update` or your package manager."
{% endtable %}

The following settings turn off more than one kind of traffic:

* `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` also turns off usage metrics, feature flags, error reports, the feedback commands, the feedback survey, subscription artifacts, and the advisor tool on `anthropic-messages`.
* `DISABLE_TELEMETRY` also turns off feature flags, error reports, and the feedback survey.

To keep one of these features on, omit the setting that turns it off.

### Fast mode

When you keep fast mode on, also set `env.CLAUDE_CODE_SKIP_FAST_MODE_NETWORK_ERRORS: "1"`, so {{ site.claude_code }} treats a check it didn't send, or a network error, as fast mode available.
A proxy that answers the check with its own page makes {{ site.claude_code }} report fast mode as [disabled by your organization](https://code.claude.com/docs/en/fast-mode#fast-mode-has-been-disabled-by-your-organization).
Let the check reach `api.anthropic.com` through the proxy, or set `env.CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK: "1"`.

### Artifacts

Artifacts work only with a profile that uses the developers' own Claude subscriptions, and `artifact: true` on the route in the profile.
To turn artifacts off, set `enableArtifact: false` in the profile settings.
See the [artifacts availability](https://code.claude.com/docs/en/artifacts#availability) rules for plans and organization settings.

## Traffic that stays

When every kind of traffic in the table is off, a session still contacts:

* The {{site.ai_gateway}} host.
* Your identity provider, when the profile signs in through one.
* The OpenTelemetry collector, when the profile sends telemetry to one.
* `claude.ai`, `claude.com`, `platform.claude.com` and `api.anthropic.com`, when the profile uses the developers' own Claude subscriptions. Organizations that use single sign-on also need `sso.claude.com`.
* `code.claude.com`, for documentation lookups.
* The sites, MCP servers, plugins, marketplaces, managed MCP servers and HTTP hooks that developers or settings add.
  No setting in the table turns these off.

{{ site.claude_code }} adds hosts in new releases, so use [Network access requirements](https://code.claude.com/docs/en/network-config#network-access-requirements) for the current list.

## Turn off the outside traffic

`kong-harnesses profile create` writes a profile with every setting in the table, unless a flag or prompt turns traffic on:

* `--auto-updates on` omits `DISABLE_AUTOUPDATER` and `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`.
* `--anthropic-telemetry on` sets `DISABLE_TELEMETRY`, `CLAUDE_CODE_DISABLE_FEATURE_FLAGS`, and `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` to empty strings, which keeps the traffic on even when the shell exports these variables.

To change these settings in a saved profile, run [`kong-harnesses profile edit PROFILE_NAME`](/kong-harnesses/profile/edit/) and select **Edit profile fields**.
The following part of a profile file keeps the WebFetch domain check on and the other traffic off:

```json
{
  "clients": {
    "claude-code": {
      "settings": {
        "enableArtifact": false,
        "env": {
          "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1",
          "DISABLE_AUTOUPDATER": "1",
          "DISABLE_TELEMETRY": "1",
          "CLAUDE_CODE_DISABLE_FEATURE_FLAGS": "1",
          "DISABLE_ERROR_REPORTING": "1",
          "CLAUDE_CODE_DISABLE_FAST_MODE": "1",
          "CLAUDE_CODE_DISABLE_OFFICIAL_MARKETPLACE_AUTOINSTALL": "1",
          "ENABLE_CLAUDEAI_MCP_SERVERS": "false",
          "DISABLE_FEEDBACK_COMMAND": "1",
          "CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY": "1"
        }
      }
    }
  }
}
```

After you change the file manually, run [`kong-harnesses profile import`](/kong-harnesses/profile/import/) and [`kong-harnesses profile apply`](/kong-harnesses/profile/apply/).
If a developer changes one of these settings later, [`kong-harnesses doctor`](/kong-harnesses/doctor/) shows `profile apply`, which restores the profile value, or [`profile pull`](/kong-harnesses/profile/pull/), which saves the change in the profile.

### Enforce the settings

`profile apply` writes the user settings file of {{ site.claude_code }}.
Command-line flags and project settings [take precedence](https://code.claude.com/docs/en/settings#settings-precedence) over it, so a repository or a developer can turn a feature back on.
The `overrides` check of `doctor` warns when project settings in the current directory set one of these settings differently, but it doesn't look at command-line flags.

Only [managed settings](https://code.claude.com/docs/en/managed-settings) enforce a value.
Pass them with `--policy` to [`kong-harnesses fleet build`](/kong-harnesses/fleet-build-options/#check-your-existing-policy) and [deploy the build](/kong-harnesses/roll-out-claude-code-through-mdm/#deploy-to-managed-computers).
To turn off outside traffic without {{site.kong_harnesses}}, use the settings in [Traffic that goes outside the gateway](#traffic-that-goes-outside-the-gateway).

## Claude products that don't use the profile

{{ site.claude_code }} on the web and Claude Tag (the Claude app in Slack) run sessions outside the developer's computer.
Those sessions don't use the {{site.kong_harnesses}} profile, so their model requests don't go through {{site.ai_gateway}}.
When all model traffic must pass through the gateway, turn off both products.

{% table %}
columns:
  - title: Product
    key: product
  - title: Who turns it off
    key: who
  - title: Where
    key: where
rows:
  - product: "[{{ site.claude_code }} on the web](#claude-code-on-the-web)"
    who: "Claude organization Owner"
    where: "[**Organization settings** > **Claude Code**](https://claude.ai/admin-settings/claude-code)"
  - product: "[Claude Tag](#claude-tag)"
    who: "Claude organization Owner"
    where: "[Claude Tag admin settings](https://claude.ai/admin-settings/claude-tag)"
{% endtable %}

### {{ site.claude_code }} on the web

Cloud sessions run on Anthropic's infrastructure, or in a [self-hosted environment](https://code.claude.com/docs/en/self-hosted-environments), where the conversation still goes to `api.anthropic.com`.
A developer who signs in with a claude.ai account can also start a cloud session from the terminal with `claude --cloud`, also with a profile in the Anthropic API provider mode.

To turn off cloud sessions for a Team or Enterprise organization, an Owner opens [**Organization settings** > **Claude Code**](https://claude.ai/admin-settings/claude-code) and turns off cloud sessions.
The setting (the `allow_remote_sessions` policy) turns off the `--cloud` sessions of the accounts in your organization too.
With custom roles, you can instead remove the cloud sessions permission from each role in [**Organization settings** > **Roles**](https://claude.ai/admin-settings/roles).
The permission covers only the sessions on Anthropic's infrastructure, not the sessions in a self-hosted environment.

[{{ site.claude_code }} on the web](https://code.claude.com/docs/en/claude-code-on-the-web) explains cloud sessions.

### Claude Tag

Claude Tag is the Claude app in Slack for Team and Enterprise organizations.
To turn it off for the whole organization, an Owner disables **Enable Claude Tag in Slack** in the [Claude Tag admin settings](https://claude.ai/admin-settings/claude-tag).
The switch also turns off direct messages to Claude.

### {{ site.claude_code }} in Slack

Anthropic has retired the earlier {{ site.claude_code }} in Slack.
In a workspace that isn't connected to Claude Tag, `@Claude` only replies that the workspace isn't set up for Claude Tag.
Personal Pro, Max and Ultra accounts can't use Claude Tag, so the earlier app has no replacement there.
[{{ site.claude_code }} in Slack](https://code.claude.com/docs/en/slack) has the details.
