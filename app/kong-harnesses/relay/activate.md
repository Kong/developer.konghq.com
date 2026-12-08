---
title: kong-harnesses relay activate
description: Set up coding harnesses to get tokens from a relay.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/relay/
---

Run the `relay activate` command in the container or SSH session to set up the coding harnesses there for a profile that [`relay import`](/kong-harnesses/relay/import/) installed.
The coding harnesses then get their access tokens from [`relay`](/kong-harnesses/relay/) on your computer.

## Command usage

{% include_cached kong-harnesses/help/relay/activate.md %}
