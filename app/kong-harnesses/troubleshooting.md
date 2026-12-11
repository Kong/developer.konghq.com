---
title: Troubleshoot kong-harnesses
description: Run kong-harnesses doctor and find the next step for each check in its report.

content_type: reference
layout: reference

tools:
  - kong-harnesses

tags:
  - ai
  - cli
  - troubleshooting

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: kong-harnesses doctor
    url: /kong-harnesses/doctor/
  - text: Remove kong-harnesses
    url: /kong-harnesses/remove-kong-harnesses/
  - text: Connect to your company's gateway with kong-harnesses
    url: /kong-harnesses/sign-in/
  - text: kong-harnesses support
    url: /kong-harnesses/support/
  - text: Sign in to {{ site.claude_code }} with kong-harnesses
    url: /kong-harnesses/sign-in/claude-code/
---

When a coding harness, such as {{ site.claude_code }}, can't reach {{ site.ai_gateway }} through kong-harnesses, run [`kong-harnesses doctor`](/kong-harnesses/doctor/) to find the cause.
The `doctor` command checks the profile, the sign-in, the coding harness settings, and the gateway, and it doesn't change any settings.
For most problems, the report also shows the next step.

## Run doctor

Run `doctor` in the shell and folder where you start the coding harness, because some checks read the variables of that shell and the project settings in that folder:

```sh
kong-harnesses doctor --profile PROFILE_NAME --client CLIENT_NAME
```

Replace `PROFILE_NAME` with the name of your installed profile, and `CLIENT_NAME` with the coding harness to check, such as `claude-code`.
To check the only installed profile or the default profile, omit `--profile`.
To check every coding harness that the profile configures, omit `--client`.

## Read the report

The report lists each problem with a mark: `!` for a warning and `✗` for a failure.
Under each problem, the report says who fixes it and how: `You:` starts a step for you, and `Administrator:` starts a step for your administrator. For example:

```text
  ✗  Claude Code settings changed what the profile sets: permissions.deny
     You: Save your edits in the profile.
          kong-harnesses profile pull work permissions.deny
          Or restore the profile's values and keep list entries you added.
          kong-harnesses --client claude-code profile cleanup
          kong-harnesses --client claude-code profile apply work
```
{:.no-copy-code}

Do the steps under `You:` in order, and run each command as the report shows it.
Keep the `--client` flag in a command that has one, so that a command such as [`profile cleanup`](/kong-harnesses/profile/cleanup/) changes only that coding harness.
Send each `Administrator:` finding to your administrator.
Then run `doctor` again.

## What each check means

A report includes only the checks that apply to the profile and the coding harness.
To see the name of the check beside each finding, and the checks that passed, add `--verbose`.
The following table explains each check and what to do when it fails.
The step in the report takes priority over this table.

{% table %}
columns:
  - title: Check
    key: check
  - title: What it checks
    key: what
  - title: When it fails
    key: next
rows:
  - check: "`install`"
    what: On Windows, only administrators can change the kong-harnesses program file.
    next: Ask your administrator to reinstall kong-harnesses with its MSI.
  - check: "`profile`"
    what: The profile is installed and readable.
    next: |
      Run [`kong-harnesses profile list`](/kong-harnesses/profile/list/) to see the installed profiles.
      If your profile is invalid, delete it with [`profile delete`](/kong-harnesses/profile/delete/) and import it again.
      If an administrator installed it, ask your administrator to reinstall it.
  - check: "`login`"
    what: You're signed in to the profile.
    next: |
      Run [`kong-harnesses login --profile PROFILE_NAME`](/kong-harnesses/login/).
      When {{ site.claude_code }} ends a turn with `Your apiKeyHelper script is failing`, kong-harnesses couldn't renew the token.
      The identity provider is unreachable, or the sign-in ended.
      For a CI profile, set `KONG_HARNESSES_STATIC_KEY` to the key from your administrator.
  - check: "`client`"
    what: The coding harness is set up for this profile, and its settings still match.
    next: |
      Do the step that the report gives, usually [`profile apply`](/kong-harnesses/profile/apply/) for your profile and coding harness.
      If your organization's managed settings run another profile, run `doctor` with that profile.
  - check: "`settings`"
    what: Nothing in the {{ site.claude_code }} setup stops the gateway setup, such as an interrupted `profile apply` or a claude.ai sign-in.
    next: Do the step that the report gives, such as `profile cleanup` or `claude auth logout`.
  - check: "`claude-code`"
    what: The installed {{ site.claude_code }} is a release that kong-harnesses supports.
    next: Update {{ site.claude_code }} to the release that the report names, or to a newer release.
  - check: "`claude-desktop`"
    what: |
      The Claude Desktop managed settings from a fleet build name the gateway and the helper of the profile.
      `doctor` skips the check when Claude Desktop isn't set up for a gateway.
    next: Your administrator checks the fleet build with [`kong-harnesses fleet check`](/kong-harnesses/fleet/check/).
  - check: "`policy`"
    what: For a fleet build, the managed settings, their machine-wide profile, and the gateway settings route are in place, and the policy permits your {{ site.claude_code }} version.
    next: Do the step that the report gives, such as installing the machine-wide profile from the fleet build, or ask your administrator.
  - check: "`issuer`"
    what: kong-harnesses can reach the identity provider.
    next: Check the network, VPN, and any proxy, then run `doctor` again.
  - check: "`gateway`"
    what: kong-harnesses can reach the gateway.
    next: |
      Check the network, VPN, proxy, and certificate, then run `doctor` again.
      An `http://` gateway must use a loopback host, such as `localhost`.
  - check: "`route`"
    what: The gateway has a route for the requests of the coding harness.
    next: |
      Do the step that the report gives.
      If it names the gateway operators, give them the host and route from the report.
  - check: "`catalog`"
    what: The gateway answers `GET /v1/models` with its model list.
    next: |
      Do the step that the report gives.
      If the gateway answers `404`, it doesn't serve a model list, and the {{ site.claude_code }} model picker shows the models in the profile.
  - check: "`picker`"
    what: The `/model` menu of {{ site.claude_code }} matches the models that the gateway serves.
    next: Run `profile apply` as the report says, or remove the rows that the finding names.
  - check: "`model`"
    what: The gateway or the profile includes the startup model and the model for each role.
    next: Run `/model` and pick a gateway model, or import the profile again, as the report says.
  - check: "`auto-mode`"
    what: The auto mode of {{ site.claude_code }} can check actions on each gateway model.
    next: |
      Do the step that the report gives, such as turning on the gateway check with [`profile edit`](/kong-harnesses/profile/edit/).
      The gateway bills these checks.
  - check: "`anthropic`, or the provider mode of the profile, such as `bedrock`"
    what: The settings that keep {{ site.claude_code }} on the gateway still match what kong-harnesses wrote.
    next: Correct the settings field that the report names, or ask your administrator to deliver the managed settings again.
  - check: "`egress`"
    what: |
      The report lists the settings that can send data outside the gateway.
      It warns only about settings that your administrator chose.
    next: |
      Ask your administrator to check the settings.
      See [Traffic that goes outside the gateway](/kong-harnesses/claude-code-features-behind-the-gateway/#traffic-that-goes-outside-the-gateway).
  - check: "`overrides`"
    what: The gateway setup of {{ site.claude_code }} stays in effect.
    next: Unset the variables that the report names in the shell that starts {{ site.claude_code }}, or remove the settings keys that the report names.
  - check: "`mcp`"
    what: The MCP policy of {{ site.claude_code }} allows your MCP servers.
    next: |
      Edit the `deniedMcpServers` or `allowedMcpServers` entry that the report names.
      If your organization's policy blocks a server, ask your administrator.
  - check: "`gateway-mcp`"
    what: The gateway MCP servers that the profile lists load, and the gateway accepts your sign-in on them.
    next: |
      Do the step that the report gives, such as `profile apply` or `kong-harnesses login`.
      If the gateway refuses the sign-in, ask the gateway operators.
  - check: "`inference`"
    what: |
      With `--inference`, a small model request through the gateway returns a complete answer.
      The request can cost money.
    next: |
      If the report says to send a prompt, send one from {{ site.claude_code }}.
      Otherwise, do the step that the report gives.
{% endtable %}

When managed settings of your organization set a value, ask your administrator to change the settings.
To report a problem that `doctor` doesn't solve, see [kong-harnesses support](/kong-harnesses/support/).

## Fleet rollouts

When a fleet build fails [validation](/kong-harnesses/roll-out-claude-code-through-mdm/#validate) on a managed computer, use these tables for troubleshooting.

### Status labels

When `/status` shows another label, check its `Skipped sources` line, and run `claude doctor` for the [fields that {{ site.claude_code }} dropped](https://code.claude.com/docs/en/managed-settings#find-entries-claude-code-dropped).

{% table %}
columns:
  - title: Observed label
    key: label
  - title: Cause and fix
    key: fix
rows:
  - label: "No `Enterprise managed settings` label, or only `(file)` or `(HKCU)`"
    fix: "The build didn't reach the computer. Check the [target paths](/kong-harnesses/roll-out-claude-code-through-mdm/#check-the-build-output), and deploy again."
  - label: "`(drop-ins)` or `(file + drop-ins)` on an MDM build"
    fix: "The MDM policy didn't reach the computer, or sets only `managedSourcesBehavior` or `wslInheritsWindowsSettings`. Deploy it again."
  - label: "`(plist)` or `(HKLM)` first on a file build"
    fix: "An MDM policy outranks the file build. Build again with `--delivery mdm`."
  - label: "`(remote)` first"
    fix: "Server-managed settings outrank the build, for up to 24 hours from cache. Remove the credentials in [Check your existing policy](/kong-harnesses/fleet-build-options/#check-your-existing-policy)."
  - label: "`(helper)`"
    fix: "On a build without a [gateway settings route](/kong-harnesses/gateway-settings-route/), remove `policyHelper` and `policyHelpers` from every managed source."
  - label: "`(parent process)`"
    fix: "Only a host app's settings loaded. Start `claude` from a terminal, then deploy again."
{% endtable %}

### Gateway MCP connections

Use the following table to troubleshoot gateway MCP connections:

{% table %}
columns:
  - title: Cause
    key: cause
  - title: What to do
    key: fix
rows:
  - cause: Key server without a saved key
    fix: "Run `kong-harnesses login --profile PROFILE_NAME` to save each key."
  - cause: Rejected key
    fix: "Run [`kong-harnesses logout --profile PROFILE_NAME`](/kong-harnesses/logout/), which removes every saved key of the profile, then `login` with all keys at hand."
  - cause: Server with its own OAuth sign-in, or failed at startup
    fix: "Sign in or reconnect from `/mcp`."
  - cause: "Server turned off in {{ site.claude_code }}"
    fix: "Run `/mcp enable` with the server name, or remove it from `disabledMcpjsonServers`."
  - cause: Missing servers
    fix: "Follow the fixes of `kong-harnesses doctor` and `claude doctor`, remove `--strict-mcp-config` from startup commands, and check `allowedMcpServers` and `deniedMcpServers` in every scope. See [Before you build](/kong-harnesses/fleet-build-options/#before-you-build)."
{% endtable %}

### WSL

Use the following table to troubleshoot WSL:

{% table %}
columns:
  - title: Symptom
    key: symptom
  - title: What to do
    key: fix
rows:
  - symptom: A TLS error in WSL
    fix: "Trust the private gateway CA in the WSL distribution."
  - symptom: "The helper exits with code `126` in WSL"
    fix: "Turn on Windows interoperability in the distribution."
{% endtable %}
