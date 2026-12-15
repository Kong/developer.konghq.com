---
title: kong-harnesses budget
description: See your gateway budgets in {{ site.claude_code }}, and refresh the budget numbers of a profile.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
---

Your gateway can serve the budgets that apply to you: what you spent, what is left, and when each budget resets.

The `budget` command refreshes the budget numbers. It asks the gateway for your budgets with a profile's saved access token and saves the answer next to the profile; it never signs in, renews the token, or asks questions.

For more information about budgets, see [Budgets in {{site.ai_cost_management}}](/ai-cost-management/budgets/).

## Command usage

{% include_cached kong-harnesses/help/budget/index.md %}
