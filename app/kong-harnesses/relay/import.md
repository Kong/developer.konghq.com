---
title: kong-harnesses relay import
description: Install a profile that a relay serves.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/relay/
---

Run the `relay import` command in the container or SSH session to install the profile that [`relay`](/kong-harnesses/relay/) serves.
It works as [`profile import`](/kong-harnesses/profile/import/) does, in a separate store for profiles that have no sign-in there.

## Command usage

{% include_cached kong-harnesses/help/relay/import.md %}
