---
title: kong-harnesses profile apply
description: Apply a profile to the installed coding harnesses and set it as the default.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/profile/
---

The `profile apply` command sets up the coding harnesses on this computer to use one connection profile, and makes that profile the default.
Run it after you import or change a profile, and run it again to restore the settings that the profile controls.
The command remembers the {{ site.claude_code }} folder that it writes to, so later commands for the profile use the same folder.
It ends with the [`doctor`](/kong-harnesses/doctor/) checks for each coding harness that it set up.
To see what changed in the {{ site.claude_code }} settings since the last apply, run [`profile diff`](/kong-harnesses/profile/diff/).

## Command usage

{% include_cached kong-harnesses/help/profile/apply.md %}
