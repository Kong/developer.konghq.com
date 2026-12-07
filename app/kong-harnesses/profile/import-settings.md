---
title: kong-harnesses profile import-settings
description: Merge a Claude Code settings file into a native profile.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/profile/
---

The `profile import-settings` command merges a {{ site.claude_code }} settings file, or a managed settings file, into a [native profile](/kong-harnesses/profile-file/).
The profile keeps its own values, and arrays combine.
The command shows a review of the result, and you confirm it at a terminal.

## Command usage

{% include_cached kong-harnesses/help/profile/import-settings.md %}
