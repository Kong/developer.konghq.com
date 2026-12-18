---
title: kongctl list
description: List resources using kongctl.

content_type: reference
layout: reference

works_on:
  - konnect

tools:
  - kongctl

breadcrumbs:
  - /kongctl/

related_resources:
  - text: Declarative configuration with kongctl
    url: /kongctl/declarative/
  - text: Get started with kongctl
    url: /kongctl/get-started/
---

kongctl provides the following tools for listing resources:

Text output is optimized for terminals and can omit fields. Use
`--output json` or `--output yaml` for complete structured output. Use
repeated `--columns HEADER=.field` flags to select custom text columns.

{% table %}
columns:
  - title: Command
    key: command
  - title: Description
    key: description
rows:
  - command: |
      [kongctl list ai](/kongctl/list/ai/)
    description: "Inspect {{site.konnect_short_name}} AI resources."
  - command: |
      [kongctl list ai-gateway](/kongctl/list/ai-gateway/)
    description: "List {{site.ai_gateway}}s."
  - command: |
      [kongctl list api](/kongctl/list/api/)
    description: "List APIs."
  - command: |
      [kongctl list auth-strategy](/kongctl/list/auth-strategy/)
    description: "List authentication strategies."
  - command: |
      [kongctl list dcr-provider](/kongctl/list/dcr-provider/)
    description: "List DCR providers."
  - command: |
      [kongctl list extensions](/kongctl/list/extensions/)
    description: "List installed kongctl CLI extensions."
  - command: |
      [kongctl list gateway](/kongctl/list/gateway/)
    description: "List gateways."
  - command: |
      [kongctl list identity](/kongctl/list/identity/)
    description: "List Kong Identity resources."
  - command: |
      [kongctl list konnect](/kongctl/list/konnect/)
    description: "List {{site.konnect_short_name}} resources."
  - command: |
      [kongctl list organization](/kongctl/list/organization/)
    description: "List organizations."
  - command: |
      [kongctl list policies](/kongctl/list/policies/)
    description: "Inspect {{site.konnect_short_name}} access policies."
  - command: |
      [kongctl list portal](/kongctl/list/portal/)
    description: "List Portal configurations."
  - command: |
      [kongctl list profile](/kongctl/list/profile/)
    description: "List kongctl profiles."
  - command: |
      [kongctl list themes](/kongctl/list/themes/)
    description: "List Portal themes."
{% endtable %}

## Command usage

{% include_cached /kongctl/help/list/index.md %}
