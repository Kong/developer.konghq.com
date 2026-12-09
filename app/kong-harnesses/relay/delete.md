---
title: kong-harnesses relay delete
description: Remove a profile that a relay serves.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/relay/
---

The `relay delete` command removes a relay profile from this environment.
Run [`relay cleanup`](/kong-harnesses/relay/cleanup/) for the profile first.
It works as [`profile delete`](/kong-harnesses/profile/delete/) does, for profiles that `relay import` installed.

## Command usage

{% include_cached kong-harnesses/help/relay/delete.md %}
