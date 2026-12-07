---
title: kong-harnesses fleet
description: Build the settings for all managed computers of an organization.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
---

The `fleet` command builds the {{ site.claude_code }} and Claude Desktop policies that an administrator installs on every managed computer of an organization, and shows how to remove them again.
To plan a build, see [Plan a {{ site.claude_code }} fleet build](/kong-harnesses/fleet-build-options/).
To deploy it, see [Roll out a {{ site.claude_code }} fleet build](/kong-harnesses/roll-out-claude-code-through-mdm/).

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
      [kong-harnesses fleet migrate](/kong-harnesses/fleet/migrate/)
    description: "Show how to move the policy options of a 0.23.x fleet build to a profile."
  - command: |
      [kong-harnesses fleet remove](/kong-harnesses/fleet/remove/)
    description: "Show how to remove a fleet build from every managed computer."
{% endtable %}

## Command usage

{% include_cached kong-harnesses/help/fleet/index.md %}
