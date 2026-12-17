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

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kong-harnesses budget refresh](/kong-harnesses/budget/refresh/)
    description: "Refresh the budget numbers of one profile."
  - command: |
      [kong-harnesses budget show](/kong-harnesses/budget/show/)
    description: "Show what you spent, what is left, and when each budget resets."
{% endtable %}

## Command usage

{% include_cached kong-harnesses/help/budget/index.md %}
