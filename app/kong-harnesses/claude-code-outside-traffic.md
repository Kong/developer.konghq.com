---
title: "{{ site.claude_code }} traffic outside {{site.ai_gateway}}"
description: "Lists the hosts that {{ site.claude_code }} contacts outside {{site.ai_gateway}} with a {{site.kong_harnesses}} profile, the profile setting that turns off each kind of traffic, and what that costs."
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
  - text: "Set up {{ site.claude_code }} with {{site.kong_harnesses}}"
    url: /ai-gateway/set-up-claude-code-with-kong-harnesses/
  - text: "{{site.kong_harnesses}} profile"
    url: /kong-harnesses/profile/
  - text: "{{site.kong_harnesses}} profile file"
    url: /kong-harnesses/profile-file/
  - text: "{{site.kong_harnesses}} doctor"
    url: /kong-harnesses/doctor/
  - text: "{{ site.claude_code }} on the web and Claude in Slack"
    url: /kong-harnesses/claude-code-web-and-slack/
---

A {{site.kong_harnesses}} profile routes only the requests that {{ site.claude_code }} sends to its base URL through [{{site.ai_gateway}}](/ai-gateway/).
Other requests, such as usage metrics, update checks and feature flag lookups, go straight to services like Anthropic and GitHub, where the gateway can't log, limit or block them.
`kong-harnesses profile create` turns that traffic off by default, as [Turn off the outside traffic](#turn-off-the-outside-traffic) describes.

{{ site.claude_code }} on the web and Claude in Slack don't use the profile.
When all model traffic must pass through the gateway, [turn off those products](/kong-harnesses/claude-code-web-and-slack/).

## Traffic that goes outside the gateway

Each row is one kind of outside traffic and the setting in `clients.claude-code.settings` of the profile that turns it off.
The provider and account conditions of the profile still apply when the setting is left out.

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
    off: "[claude.ai connectors](https://code.claude.com/docs/en/mcp#use-mcp-servers-from-claude-ai) don't load. With a gateway key, {{ site.claude_code }} has no claude.ai sign-in, so they can't load even when the setting is left out."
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

Two settings turn off more than one kind of traffic:

* `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` also turns off usage metrics, feature flags, error reports, the feedback commands, the feedback survey, subscription artifacts, and the advisor tool on `anthropic-messages`.
* `DISABLE_TELEMETRY` also turns off feature flags, error reports, and the feedback survey.

To keep one of these features on, leave out the setting that turns it off.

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

* `--auto-updates on` leaves out `DISABLE_AUTOUPDATER` and `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`.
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
