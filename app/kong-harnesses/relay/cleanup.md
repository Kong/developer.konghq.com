---
title: kong-harnesses relay cleanup
description: Remove the settings of profiles that a relay serves.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/relay/
---

The `relay cleanup` command removes the coding harness settings that a relay profile owns in this environment.
It works as [`profile cleanup`](/kong-harnesses/profile/cleanup/) does, for profiles that `relay import` installed.

## Command usage

{% include_cached kong-harnesses/help/relay/cleanup.md %}
