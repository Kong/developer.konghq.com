---
title: "{{site.kong_harnesses}} errors and exit codes"
description: "What each {{site.kong_harnesses}} exit code means, and the errors whose fix isn't obvious from the message."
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
  - troubleshooting

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: "Troubleshoot kong-harnesses"
    url: /kong-harnesses/troubleshooting/
  - text: "Sign in with kong-harnesses"
    url: /kong-harnesses/sign-in/
  - text: "kong-harnesses support"
    url: /kong-harnesses/support/
  - text: "kong-harnesses profile file"
    url: /kong-harnesses/profile-file/
---

A failed {{site.kong_harnesses}} command prints a line that starts with `Error:` and says what to do next.
This page lists the exit codes and the messages whose fix isn't obvious.
To check your whole setup, run `kong-harnesses doctor`.

{:.info}
> The text of a message can change between releases.
> In a script, check the exit code, not the message.

## Exit codes

{% table %}
columns:
  - title: Code
    key: value
  - title: Meaning
    key: meaning
rows:
  - value: "0"
    meaning: "The command succeeded."
  - value: "1"
    meaning: >-
      An operational failure, such as a network error, a locked password store, or a profile that another command uses.
      Follow the message, then run the command again.
  - value: "2"
    meaning: >-
      A wrong flag or argument, or a problem in the profile, the client settings, or this computer.
      Fix the problem that the message describes.
  - value: "3"
    meaning: >-
      The command requires a sign-in, a new sign-in, or a key that isn't saved yet.
      Run `kong-harnesses login --profile PROFILE_NAME`, or set the key named in the message.
  - value: "4"
    meaning: >-
      A partial result, for example `logout` removed the local sign-in but couldn't confirm the sign-out, or `profile activate` set up some agent CLIs and not others.
      Follow the message.
  - value: "130"
    meaning: "You canceled the command, for example with Ctrl+C."
{% endtable %}

### Exit codes of doctor

`kong-harnesses doctor` exits with `0` when it doesn't find a failure, even when it reports warnings.
Otherwise it exits with the most severe code of its findings, where `2` outranks `1`, and `1` outranks `3`:

* `1` for the network, the identity provider, the gateway or its [MCP](/ai-gateway/mcp/) routes, {% comment %}the OpenCode plugin download, {% endcomment %}the `--inference` request, or a check that couldn't complete
* `2` for the profile, the agent CLI or its settings, the shell that starts the agent CLI, or the {{site.kong_harnesses}} install on Windows
* `3` for the sign-in, or a missing key for a gateway MCP server
* `130` when you cancel `doctor` before it finishes the report

## Sign-in errors

When `login` fails without an explanation, run `kong-harnesses login --profile PROFILE_NAME --diagnostics`.

{% table %}
columns:
  - title: Message
    key: message
  - title: What to do
    key: fix
rows:
  - message: "`the sign-in is saved, but the client setup check did not finish`"
    fix: >-
      The sign-in works, so don't sign in again.
      Run the `status` or resume command from the message.
  - message: "`local sign-in disabled; server sign-out unconfirmed`"
    fix: >-
      `logout` couldn't confirm that the identity provider revoked the sign-in.
      Revoke any active authorization at your identity provider, then run `logout` again.
  - message: "`a proxy is set for the plain-HTTP gateway`"
    fix: >-
      A proxy could read the credential sent over `http://`.
      Add the gateway host to `NO_PROXY` and `no_proxy`, or use an `https://` gateway.
  - message: "`this profile uses your own Claude subscription`"
    fix: >-
      {{ site.claude_code }} sends its own Claude sign-in to the model.
      Sign in with `/login` inside {{ site.claude_code }}.
  - message: "`your Keychain does not yet let this kong-harnesses build read your sign-in` (macOS)"
    fix: "Run `kong-harnesses login --profile PROFILE_NAME` and click **Always Allow** on each Keychain prompt."
  - message: "`no Secret Service runs in this session` (Linux)"
    fix: >-
      Use a desktop session with a keyring, such as GNOME Keyring or KWallet.
      In CI, use a profile with `sign_in` set to `environment_key`.
  - message: "`this session has no per-user runtime directory (XDG_RUNTIME_DIR)` (Linux)"
    fix: "Create a private directory with `install -d -m 0700 RUNTIME_DIR`, and set `XDG_RUNTIME_DIR` to it."
  - message: "`Windows cannot save or read your sign-in in this session`"
    fix: >-
      A key-authenticated SSH session can't use DPAPI.
      Use your desktop session or a password-authenticated SSH session.
  - message: "`... is using the sign-in callback address, or Windows reserved that port` (Windows)"
    fix: >-
      Find the port in `Redirect URI` in the output of `kong-harnesses profile get PROFILE_NAME`, and compare it with `netsh interface ipv4 show excludedportrange protocol=tcp`.
      If Windows reserved the port, ask your administrator for a profile with a free registered port.
{% endtable %}

## Profile errors

{% table %}
columns:
  - title: Message
    key: message
  - title: What to do
    key: fix
rows:
  - message: "`profile import rejected; check the profile document`"
    fix: >-
      The profile isn't valid for this release.
      See the [profile file reference](/kong-harnesses/profile-file/).
  - message: "`the identity provider's discovery does not list none`"
    fix: >-
      Some providers, such as Keycloak, accept a public client without listing it.
      After you confirm on a test deployment that sign-in and renewal work without a client secret, set [`public_client_evidence`](/kong-harnesses/profile-file/#sign-in-fields) to `deployment`, or pass `--public-client-evidence deployment` to `profile create`.
  - message: "`the profile was saved, but its result could not be shown`"
    fix: "`profile create` saved the profile, so don't create it again."
  - message: "`your organization's managed settings run`"
    fix: >-
      Your organization delivers the profile through managed settings.
      Ask your administrator to deliver a new profile with `fleet build`, or to remove the fleet build before you delete the profile.
  - message: "`your administrator installed a profile with this name for every user`"
    fix: >-
      You can't replace or delete a machine-wide profile.
      Sign in with `kong-harnesses login`, or ask your administrator to change or reinstall it.
{% endtable %}

To delete an invalid profile or leftover gateway MCP server keys, see [Delete invalid profiles and leftover gateway MCP server keys](/kong-harnesses/delete-invalid-profiles-and-leftover-keys/).

## Client setup errors

{% table %}
columns:
  - title: Message
    key: message
  - title: What to do
    key: fix
rows:
  - message: "`settings are inconsistent` or `settings no longer match what this tool installed`"
    fix: >-
      Someone changed the settings that {{site.kong_harnesses}} wrote for an agent CLI.
      Check the settings file, then run `kong-harnesses profile cleanup --client CLIENT_NAME`.
      If the message says so, remove the leftover values manually.
{% endtable %}

## Setup errors

{% table %}
columns:
  - title: Message
    key: message
  - title: What to do
    key: fix
rows:
  - message: "`setup stopped at step`"
    fix: >-
      Fix the cause, then run the command from the message.
      It resumes after the finished steps.
{% endtable %}

When the gateway or this computer blocks an agent CLI, the line before the message gives the fix.
`setup` leaves that agent CLI out until you apply it.

## Collect details for support

Run a command with a debug log:

```sh
kong-harnesses COMMAND --log-level debug --log-file kong-harnesses.log
```

You can also set `KONG_HARNESSES_LOG_LEVEL` and `KONG_HARNESSES_LOG_FILE` in the shell.
To report a problem with a `doctor` report, see [kong-harnesses support](/kong-harnesses/support/).

{% comment %}
Hidden drafts for clients that are not released yet:

* `OpenCode owns authentication`: You ran `login`, `logout`, `credential`, or `token` with `--client opencode`. Follow [Sign in to OpenCode with kong-harnesses](/kong-harnesses/sign-in/opencode/).
* `the Kong AI Gateway plugin owns authentication for Hermes`: You ran those commands with `--client hermes`. Follow [Sign in to Hermes Agent with kong-harnesses](/kong-harnesses/sign-in/hermes/).
* Plain-HTTP proxy, omp and pi: set the `NO_PROXY` exclusions in the shell that starts the CLI. Codex, OpenCode, and Hermes Agent require an `https://` gateway.
* `has a saved key for the kong provider`: pi has its own saved key for the `kong` provider, and it would send that key in place of your sign-in. Run `pi auth logout kong`, then try again.
* `is not configured: it can choose a proxy`: The full message is `CLIENT_NAME is not configured: it can choose a proxy that would read the credential for the plain-HTTP gateway GATEWAY_URL unencrypted; use an HTTPS gateway for it`. `profile activate` doesn't set up Codex, OpenCode, or Hermes Agent for an `http://` gateway. Give these clients a profile with an `https://` gateway.
* `uses plain http, or redirects to it`: The message names the npm registry of OpenCode. OpenCode installs the {{site.kong_harnesses}} plugin from that registry, and over plain HTTP the network could read the registry credential and change the package. Set the registry in your npm configuration to an `https://` URL, or to a registry on this computer, then run `profile activate` again.
* `resolve the same ownership document`: pi and `omp` both read `PI_CODING_AGENT_DIR`, so a profile that sets up both points them at the same folder. Unset `PI_CODING_AGENT_DIR`, or configure one of the two clients manually.
* `needs an identity provider` and `pass --audience-parameter audience and no other --scope` (`profile create --client`): OpenCode and Hermes Agent don't work with `--sign-in static-key` or `--sign-in environment-key`. Hermes Agent sends the audience in the `audience` parameter and requests only the scopes `openid`, `profile`, `email`, and `offline_access`.
{% endcomment %}
