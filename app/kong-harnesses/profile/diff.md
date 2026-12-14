---
title: kong-harnesses profile diff
description: Show changes to the Claude Code settings and the gateway settings.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/profile/
---

The `profile diff` command compares the {{ site.claude_code }} settings on this computer with the last [`profile apply`](/kong-harnesses/profile/apply/), and the gateway settings with recent fleet builds.
Run it before [`profile pull`](/kong-harnesses/profile/pull/) to see which edits you can save in the profile.
If the command reports that it has no baseline, run `kong-harnesses profile apply PROFILE_NAME`, then make your changes again.

## Command usage

{% include_cached kong-harnesses/help/profile/diff.md %}
