---
title: kong-harnesses relay
description: Pass access tokens from your computer into a container or an SSH session.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
---

The `relay` command passes short-lived access tokens of a profile from your computer into a container or an SSH session, where you run an agent CLI.
The sign-in stays on your computer, and the other side gets one access token at a time, only while `relay` runs.
The container or SSH session must run Linux or macOS, and the profile must sign in with a browser.

Start `relay` only into a place that you trust with a working access token, because a token that it already passed keeps working until it expires.

## Set up a relay

1. In the container or SSH session, install the profile and set up the agent CLIs with [`relay import`](/kong-harnesses/relay/import/) and [`relay activate`](/kong-harnesses/relay/activate/):

   ```sh
   kong-harnesses relay import ./work-profile.json
   kong-harnesses relay activate work
   ```

   In a container without a login manager, first set `XDG_RUNTIME_DIR` to a private folder that all these commands share.

1. On your computer, start `relay` with the command that you already use to reach that place.
   For example, for an SSH session:

   ```sh
   kong-harnesses relay --profile work -- ssh HOST kong-harnesses relay serve --profile work
   ```

   For a container, use `docker exec -i CONTAINER` in place of `ssh HOST`.
   Run `relay serve` as the user that runs the agent CLI.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses relay import](/kong-harnesses/relay/import/)
    description: "Install a profile that a relay serves."
  - command: |
      [kong-harnesses relay activate](/kong-harnesses/relay/activate/)
    description: "Set up agent CLIs to get tokens from a relay."
  - command: |
      [kong-harnesses relay status](/kong-harnesses/relay/status/)
    description: "Show whether a relay serves a profile, and the agent CLI setup."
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

## Command usage

{% include_cached kong-harnesses/help/relay/index.md %}
