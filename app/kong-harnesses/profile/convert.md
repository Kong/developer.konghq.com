---
title: kong-harnesses profile convert
description: Convert a legacy profile to the native format.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/profile/
---

The `profile convert` command converts a legacy {{ site.claude_code }} profile to the [native profile format](/kong-harnesses/profile-file/).
It writes the result to a new file and doesn't change the installed profile.
Review the effects that the command lists, then install the new file with [`profile import`](/kong-harnesses/profile/import/).

## Command usage

{% include_cached kong-harnesses/help/profile/convert.md %}
