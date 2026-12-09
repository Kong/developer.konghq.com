---
title: kong-harnesses relay doctor
description: Check the setup of a profile that a relay serves.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/relay/
---

The `relay doctor` command checks the setup of a profile that [`relay`](/kong-harnesses/relay/) serves, and shows a fix beside each problem.
It works as [`doctor`](/kong-harnesses/doctor/) does, for profiles that `relay import` installed.

## Command usage

{% include_cached kong-harnesses/help/relay/doctor.md %}
