---
title: kong-harnesses relay status
description: Show whether a relay serves a profile, and the coding harness setup.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/relay/
---

The `relay status` command shows whether [`relay`](/kong-harnesses/relay/) serves a profile in this environment, and how the coding harnesses there are set up.
It works as [`status`](/kong-harnesses/status/) does, for profiles that `relay import` installed.

## Command usage

{% include_cached kong-harnesses/help/relay/status.md %}
