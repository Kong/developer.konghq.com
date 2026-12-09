---
title: kong-harnesses fleet build
description: Build the Claude Code and Claude Desktop policies for one fleet profile.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/fleet/
---

The `fleet build` command builds the {{ site.claude_code }} and Claude Desktop policies for one fleet profile, for an administrator to install on every managed computer.
It stops if the gateway has edits that the build would overwrite.
To choose the build options, see [Plan a {{ site.claude_code }} fleet build](/kong-harnesses/fleet-build-options/).
To deploy the build, see [Roll out a {{ site.claude_code }} fleet build](/kong-harnesses/roll-out-claude-code-through-mdm/).

## Command usage

{% include_cached kong-harnesses/help/fleet/build.md %}
