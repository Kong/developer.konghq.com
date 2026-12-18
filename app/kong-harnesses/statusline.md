---
title: kong-harnesses statusline
description: Render one status-bar line for the client that invokes it.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
---

The `statusline` command renders one status-bar line for the client that invokes it. The client writes its session document to stdin and displays what this command writes to stdout, so it is configured as the statusLine command in the client's settings.

{{ site.claude_code }} shows your budgets through the [Kong mod](/kong-harnesses/budget/#see-your-budgets-in-claude-code), and [`setup`](/kong-harnesses/setup/) doesn't add a status line.
Add `statusline` to the `statusLine` setting of {{ site.claude_code }} when you want your budgets in your own status bar, or when the Kong mod doesn't load.

When the gateway serves another model than the one that {{ site.claude_code }} asked for, for example behind a routing model, the line shows both, such as `model-group-x → claude-opus-5-5`.

To build your own status line, pass `--json`, which prints the fields of the line as one JSON object.
The field names and types stay the same across 1.x releases, and fields that don't apply to the session are left out.
For example, to read the remaining budget in a status line script:

```sh
budget=$(printf '%s' "$input" | kong-harnesses statusline --profile PROFILE_NAME --json | jq -r '.budget.remaining // empty')
```

## Command usage

{% include_cached kong-harnesses/help/statusline/index.md %}
