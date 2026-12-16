---
title: kong-harnesses budget show
description: Show what you spent, what is left, and when each budget resets.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/budget/
---

The `budget show` command prints what a profile spent, what budget is left, and when each budget resets.
It reads the budget numbers saved on this computer, and asks the gateway once first if they are old, with the profile's saved access token. It never signs in or renews the token.
If the gateway doesn't answer, it shows the last saved numbers and says why they're out of date.
To update the saved numbers directly, run [`budget refresh`](/kong-harnesses/budget/refresh/).

## Command usage

{% include_cached kong-harnesses/help/budget/show.md %}
