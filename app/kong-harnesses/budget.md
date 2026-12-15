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

## See your budgets in {{ site.claude_code }}

When {{site.kong_harnesses}} sets up {{ site.claude_code }} 2.1.341 or later, it adds the Kong mod, a [{{ site.claude_code }} mod](https://code.claude.com/docs/en/plugins/mods/overview) that shows your budgets in each session:

* The Kong chip in the footer shows the budget with the highest share spent.
* Click the chip to open the Kong pane, which lists every budget with the share spent, the amount left, and when it resets.
  To close the pane, click the chip again or press Escape at an empty prompt.
* Run `/budget` to print the same list in the conversation.

The mod refreshes the budget numbers at the following times:

* When a session starts
* After each turn
* When you run `/budget`
* When you open the Kong pane

It asks the gateway at most once per `max-age` that the gateway sets in its `Cache-Control` header, or once a minute when the gateway sets none.
Budget numbers more than two minutes old, for example in an idle session, show their age.

If the gateway doesn't serve budgets, the mod shows none.
If a refresh fails, the mod keeps the last budget numbers and shows their age.
With none saved, the pane says why:

* The gateway refused the budget read. If your model requests fail too, the gateway refused your key or sign-in; run [`kong-harnesses doctor`](/kong-harnesses/doctor/) to find the cause. If they work, ask your administrator to fix the gateway's budget route; `kong-harnesses doctor` names what to check.
* The gateway is unreachable. Run `kong-harnesses doctor` to find the cause.

The mod doesn't load when Anthropic turns installed mods off remotely, or when your organization allows only its own mods.
To see your budgets then, add the [`statusline`](/kong-harnesses/statusline/) command to your status bar.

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
