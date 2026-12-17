---
title: kong-harnesses profile edit
description: Change a saved profile.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/profile/
---

The `profile edit` command changes a saved profile, and applies the change to the coding harnesses that use the profile.
Without flags, it opens the saved profile in your editor; `--guided` opens the review screen instead.
With flags, it changes only the fields that you name.
If you edited a {{ site.claude_code }} setting that the profile also sets, save that edit with [`profile pull`](/kong-harnesses/profile/pull/) or undo it first, because `profile edit` doesn't change the profile until you do.

## Command usage

{% include_cached kong-harnesses/help/profile/edit.md %}
