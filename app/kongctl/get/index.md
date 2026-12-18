---
title: kongctl get
description: Get detailed information about resources using kongctl.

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

kongctl provides the following tools for retrieving resources and resource details:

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
      [kongctl get ai](/kongctl/get/ai/)
    description: "Inspect {{site.konnect_short_name}} AI resources."
  - command: |
      [kongctl get ai-gateway](/kongctl/get/ai-gateway/)
    description: "Get {{site.ai_gateway}} details."
  - command: |
      [kongctl get analytics](/kongctl/get/analytics/)
    description: "Get {{site.konnect_short_name}} {{site.observability}} details."
  - command: |
      [kongctl get api](/kongctl/get/api/)
    description: "Get API details."
  - command: |
      [kongctl get audit-logs](/kongctl/get/audit-logs/)
    description: "Get audit logs."
  - command: |
      [kongctl get auth-strategy](/kongctl/get/auth-strategy/)
    description: "Get authentication strategy details."
  - command: |
      [kongctl get catalog](/kongctl/get/catalog/)
    description: "Get {{site.konnect_catalog}} details."
  - command: |
      [kongctl get dcr-provider](/kongctl/get/dcr-provider/)
    description: "List or get DCR providers."
  - command: |
      [kongctl get event-gateway](/kongctl/get/event-gateway/)
    description: "Get Event Gateway details."
  - command: |
      [kongctl get extension](/kongctl/get/extension/)
    description: "Get a kongctl CLI extension."
  - command: |
      [kongctl get gateway](/kongctl/get/gateway/)
    description: "Get gateway information."
  - command: |
      [kongctl get identity](/kongctl/get/identity/)
    description: "List or get Kong Identity resources."
  - command: |
      [kongctl get konnect](/kongctl/get/konnect/)
    description: "Get {{site.konnect_short_name}} account information."
  - command: |
      [kongctl get me](/kongctl/get/me/)
    description: "Get current user information."
  - command: |
      [kongctl get mesh](/kongctl/get/mesh/)
    description: "Work with resources on a {{site.mesh_product_name}} control plane."
  - command: |
      [kongctl get organization](/kongctl/get/organization/)
    description: "Get organization details."
  - command: |
      [kongctl get pat](/kongctl/get/pat/)
    description: "Get {{site.konnect_short_name}} personal access tokens."
  - command: |
      [kongctl get policies](/kongctl/get/policies/)
    description: "Inspect {{site.konnect_short_name}} access policies."
  - command: |
      [kongctl get portal](/kongctl/get/portal/)
    description: "Get Portal configuration."
  - command: |
      [kongctl get profile](/kongctl/get/profile/)
    description: "Get user profile."
  - command: |
      [kongctl get regions](/kongctl/get/regions/)
    description: "Get available regions."
  - command: |
      [kongctl get spat](/kongctl/get/spat/)
    description: "Get {{site.konnect_short_name}} system account access tokens."
{% endtable %}

## Command usage

{% include_cached /kongctl/help/get/index.md %}
