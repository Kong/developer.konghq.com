---
title: kong-harnesses fleet sign
description: Sign gateway settings with an Ed25519 private key.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/fleet/
---

The `fleet sign` command signs gateway settings with the private key that [`fleet keygen`](/kong-harnesses/fleet/keygen/) generated.
Run [`fleet check`](/kong-harnesses/fleet/check/) on the result before you upload it.

## Command usage

{% include_cached kong-harnesses/help/fleet/sign.md %}
