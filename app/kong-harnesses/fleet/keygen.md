---
title: kong-harnesses fleet keygen
description: Generate the key pair that signs gateway settings.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
  - /kong-harnesses/fleet/
---

The `fleet keygen` command generates an Ed25519 key pair for signed gateway settings.
Add the public key to the profile with [`profile edit --gateway-settings-public-key-file`](/kong-harnesses/profile/edit/), and keep the private key for [`fleet sign`](/kong-harnesses/fleet/sign/).

## Command usage

{% include_cached kong-harnesses/help/fleet/keygen.md %}
