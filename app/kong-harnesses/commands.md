---
title: "{{site.kong_harnesses}} commands"
description: "Find the {{site.kong_harnesses}} command for each task."
content_type: reference
layout: reference

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

min_version:
  ai-gateway: '2.2'

tags:
  - cli

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Connect to your company's gateway with kong-harnesses
    url: /kong-harnesses/sign-in/
  - text: "Troubleshoot {{site.kong_harnesses}}"
    url: /kong-harnesses/troubleshooting/
  - text: "Install {{site.kong_harnesses}} for every user of a computer"
    url: /kong-harnesses/install/#install-for-every-user-of-a-computer
---

{{site.kong_harnesses}} has one command for each task.
Use this page to find the command that fits your task, then follow the link to its page for the full list of options.

Most developers run [`setup`](/kong-harnesses/setup/) once and [`doctor`](/kong-harnesses/doctor/) when something stops working.
Coding harnesses such as {{site.claude_code}} call `credential` and `statusline` for you, so you don't run them yourself.

## Set up and sign in

If you have a profile URL or file from your administrator, run `setup` to import the profile, sign in, and configure the coding harness in one run.
Run `login` and `logout` on their own when you only need to repair a sign-in or remove it.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses setup](/kong-harnesses/setup/)
    description: "Import a profile, sign in, and configure the coding harness, in one run."
  - command: |
      [kong-harnesses login](/kong-harnesses/login/)
    description: "Sign in to a profile, repair a saved sign-in, or report why a sign-in fails."
  - command: |
      [kong-harnesses logout](/kong-harnesses/logout/)
    description: "Sign out of a profile and remove its saved sign-in from this computer."
{% endtable %}

## Manage profiles

A profile names the gateway, the identity provider, and the model.
An administrator creates a profile once with `profile create`, and developers install it with `profile import`.
After you edit a {{site.claude_code}} setting that the profile sets, run `profile diff` to see the change and `profile pull` to save it in the profile.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses profile create](/kong-harnesses/profile/create/)
    description: "Create a profile from your identity provider's details."
  - command: |
      [kong-harnesses profile import](/kong-harnesses/profile/import/)
    description: "Install a profile from a file or HTTPS URL."
  - command: |
      [kong-harnesses profile list](/kong-harnesses/profile/list/)
    description: "List installed profiles."
  - command: |
      [kong-harnesses profile get](/kong-harnesses/profile/get/)
    description: "Show the settings of an installed profile."
  - command: |
      [kong-harnesses profile apply](/kong-harnesses/profile/apply/)
    description: "Apply a profile to the installed coding harnesses and set it as the default."
  - command: |
      [kong-harnesses profile default](/kong-harnesses/profile/default/)
    description: "Choose the profile that commands use when you don't give `--profile`."
  - command: |
      [kong-harnesses profile edit](/kong-harnesses/profile/edit/)
    description: "Change a saved profile."
  - command: |
      [kong-harnesses profile diff](/kong-harnesses/profile/diff/)
    description: "Show changes to the Claude Code settings and the gateway settings."
  - command: |
      [kong-harnesses profile pull](/kong-harnesses/profile/pull/)
    description: "Save changes from Claude Code or the gateway in a native profile."
  - command: |
      [kong-harnesses profile import-settings](/kong-harnesses/profile/import-settings/)
    description: "Merge a Claude Code settings file into a native profile."
  - command: |
      [kong-harnesses profile cleanup](/kong-harnesses/profile/cleanup/)
    description: "Remove the coding harness settings that kong-harnesses owns."
  - command: |
      [kong-harnesses profile delete](/kong-harnesses/profile/delete/)
    description: "Delete an installed profile from this computer."
{% endtable %}

## Check your setup

Run `status` to see the local sign-in and coding harness state of a profile.
It opens no network connections and doesn't change any settings, so it's quick.
Run `doctor` when `status` looks right but the coding harness still can't reach the gateway, because `doctor` also checks both endpoints and shows a fix for each finding.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses status](/kong-harnesses/status/)
    description: "Inspect the local sign-in and coding harness state of a profile."
  - command: |
      [kong-harnesses doctor](/kong-harnesses/doctor/)
    description: "Check a profile end to end and report a fix beside each finding."
{% endtable %}

For the next step after each `doctor` finding, see [Troubleshoot {{site.kong_harnesses}}](/kong-harnesses/troubleshooting/).

## Get an access token

Coding harnesses run `credential` to get a short-lived access token, and it starts a first sign-in when the profile doesn't have one.
Run `token` when you need a token for a script, because it prints the token for the profile that you name and never starts a sign-in.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses credential](/kong-harnesses/credential/)
    description: "Return a short-lived access token, and sign in first when needed."
  - command: |
      [kong-harnesses token](/kong-harnesses/token/)
    description: "Print a short-lived access token for a profile that you name."
{% endtable %}

## Show your budgets

{{site.claude_code}} shows your budgets through the [Kong mod](/kong-harnesses/budget/#see-your-budgets-in-claude-code), and `budget refresh` updates the budget numbers that it shows.
To show them in your own status bar, add `statusline` to the `statusLine` setting of {{site.claude_code}}.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses statusline](/kong-harnesses/statusline/)
    description: "Render one status-bar line for the coding harness that calls it."
  - command: |
      [kong-harnesses budget refresh](/kong-harnesses/budget/refresh/)
    description: "Refresh the budget numbers of a profile."
  - command: |
      [kong-harnesses budget show](/kong-harnesses/budget/show/)
    description: "Show what you spent, what is left, and when each budget resets."
{% endtable %}

## Build settings for managed computers

Administrators run `fleet build` to build the {{site.claude_code}} and Claude Desktop policies for every managed computer of an organization.
For the full process, see [Roll out a {{site.claude_code}} fleet build](/kong-harnesses/roll-out-claude-code-through-mdm/).

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses fleet build](/kong-harnesses/fleet/build/)
    description: "Build the Claude Code and Claude Desktop policies for one fleet profile."
  - command: |
      [kong-harnesses fleet check](/kong-harnesses/fleet/check/)
    description: "Check the policies in a fleet build, or a gateway settings file."
  - command: |
      [kong-harnesses fleet keygen](/kong-harnesses/fleet/keygen/)
    description: "Generate the key pair that signs gateway settings."
  - command: |
      [kong-harnesses fleet sign](/kong-harnesses/fleet/sign/)
    description: "Sign gateway settings with an Ed25519 private key."
  - command: |
      [kong-harnesses fleet remove](/kong-harnesses/fleet/remove/)
    description: "Show how to remove a fleet build from every managed computer."
{% endtable %}

## Use a profile in a container or an SSH session

Run `relay` on your computer to pass access tokens into a container or an SSH session, so the sign-in stays on your computer.
In that place, run the `relay` subcommands to install the profile and set up the coding harnesses.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses relay](/kong-harnesses/relay/)
    description: "Pass access tokens of a profile into a container or an SSH session."
  - command: |
      [kong-harnesses relay import](/kong-harnesses/relay/import/)
    description: "Install a profile that a relay serves."
  - command: |
      [kong-harnesses relay activate](/kong-harnesses/relay/activate/)
    description: "Set up coding harnesses to get tokens from a relay."
  - command: |
      [kong-harnesses relay status](/kong-harnesses/relay/status/)
    description: "Show whether a relay serves a profile, and the coding harness setup."
  - command: |
      [kong-harnesses relay doctor](/kong-harnesses/relay/doctor/)
    description: "Check the setup of a profile that a relay serves."
  - command: |
      [kong-harnesses relay cleanup](/kong-harnesses/relay/cleanup/)
    description: "Remove the settings of profiles that a relay serves."
  - command: |
      [kong-harnesses relay delete](/kong-harnesses/relay/delete/)
    description: "Remove a profile that a relay serves."
{% endtable %}

## Global flags

Every command accepts the following flags.

{% table %}
columns:
  - title: Flag
    key: flag
  - title: Description
    key: description
rows:
  - flag: "`--client`"
    description: "The coding harness to work on. The only supported value is `claude-code`."
  - flag: "`--log-file`"
    description: "Write the debug log to this path instead of stderr."
  - flag: "`--log-level`"
    description: "Set the log level: `trace`, `debug`, `info`, `warn`, or `error`. The default is `error`. The `debug` and `trace` levels also write the debug log."
  - flag: "`--verbose`"
    description: "Print every row of a report, also the rows that say nothing changed, and every field of a profile to import."
{% endtable %}
