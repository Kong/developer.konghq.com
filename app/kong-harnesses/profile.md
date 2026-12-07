---
title: kong-harnesses profile
description: Manage connection profiles and the agent CLIs that use them.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
---

The `profile` command manages connection profiles on this computer.
Use it to create, import, change, and delete profiles, to apply a profile to the agent CLIs, and to save edits from {{ site.claude_code }} back to the profile.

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
      [kong-harnesses profile default](/kong-harnesses/profile/default/)
    description: "Choose the profile that commands use when you do not give --profile."
  - command: |
      [kong-harnesses profile apply](/kong-harnesses/profile/apply/)
    description: "Apply a profile to the installed agent CLIs and set it as the default."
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
      [kong-harnesses profile convert](/kong-harnesses/profile/convert/)
    description: "Convert a legacy profile to the native format."
  - command: |
      [kong-harnesses profile cleanup](/kong-harnesses/profile/cleanup/)
    description: "Remove the settings that kong-harnesses added."
  - command: |
      [kong-harnesses profile delete](/kong-harnesses/profile/delete/)
    description: "Delete an installed profile from this computer."
{% endtable %}

## Command usage

{% include_cached kong-harnesses/help/profile/index.md %}
