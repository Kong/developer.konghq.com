---
title: kong-harnesses profile pull
description: Save changes from Claude Code or the gateway in a native profile.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/profile/
---

The `profile pull` command saves setting changes from {{ site.claude_code }} or the gateway in a [native profile](/kong-harnesses/profile-file/), and then applies the profile to the coding harnesses that use it.
Run it when [`doctor`](/kong-harnesses/doctor/) or [`profile edit`](/kong-harnesses/profile/edit/) names it after you edit a setting that the profile sets.
To save only some changes, give their setting paths, such as `permissions.deny`.
The other changes stay for a later pull.
To undo an edit instead, run [`profile cleanup`](/kong-harnesses/profile/cleanup/) and then [`profile apply`](/kong-harnesses/profile/apply/).

## Command usage

{% include_cached kong-harnesses/help/profile/pull.md %}
