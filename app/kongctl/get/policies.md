---
title: kongctl get policies
description: "Inspect {{site.konnect_short_name}} access policies."
content_type: reference
layout: reference

works_on:
  - konnect

tools:
  - kongctl

breadcrumbs:
  - /kongctl/
  - /kongctl/get/

related_resources:
  - text: kongctl get commands
    url: /kongctl/get/
  - text: kongctl list policies
    url: /kongctl/list/policies/
---

Inspect {{site.konnect_short_name}} access policies.

## Command usage

{% include_cached /kongctl/help/get/policies/index.md %}

### kongctl get policies acl

List organization access control lists (ACLs) or get one by UUID.

{% include_cached /kongctl/help/get/policies/acl.md %}
