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

The `relay` command passes short-lived access tokens of a profile from your computer into a container or an SSH session, where you run a coding harness.
The sign-in stays on your computer, and the other side gets one access token at a time, only while `relay` runs.
The container or SSH session must run Linux or macOS.
The profile must sign in with a browser and list no gateway MCP server that takes a key.
Your identity provider must give access tokens that live more than 10 minutes, because `relay` doesn't pass a token with less time left.

Start `relay` only into a place that you trust with a working access token, because a token that it already passed keeps working until it expires.

## Set up a relay

1. In the container or SSH session, install the profile and set up the coding harnesses with [`relay import`](/kong-harnesses/relay/import/) and [`relay activate`](/kong-harnesses/relay/activate/):

   ```sh
   kong-harnesses relay import ./work-profile.json
   kong-harnesses relay activate work
   ```

   In a Linux container that doesn't set `XDG_RUNTIME_DIR`, first set it in the container's environment to a new folder that only this user can open, so that every `relay` command and the coding harness use the same folder.

1. On your computer, start `relay` with the command that you already use to reach that place.
   For example, for an SSH session:

   ```sh
   kong-harnesses relay --profile work -- ssh HOST kong-harnesses relay serve --profile work
   ```

   For a container, use `docker exec -i -u USER CONTAINER` in place of `ssh HOST`.
   Run `relay serve` as the user that runs the coding harness, because the relay answers only token requests from that user.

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

## Command usage

{% include_cached kong-harnesses/help/relay/index.md %}
