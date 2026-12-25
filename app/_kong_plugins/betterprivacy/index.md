---
title: BetterPrivacy
name: BetterPrivacy
content_type: plugin
publisher: betterprivacy
description: Redact personal data from plain-text chat messages before forwarding them to a model.
products:
  - gateway
works_on:
  - on-prem
third_party: true
support_url: https://github.com/ncserny/betterprivacy-tarnkappe/issues
source_code_url: https://github.com/ncserny/betterprivacy-tarnkappe/tree/main/integrations/kong
icon: betterprivacy.svg
tags:
  - security
---

The BetterPrivacy plugin redacts personal data from plain-text chat messages before {{site.base_gateway}} forwards them to an OpenAI-compatible model.

* Local detection with a self-hosted Tarnkappe instance or hosted detection with the BetterPrivacy API.
* Request blocking if the detector is unavailable or returns an invalid response.

## How it works

The plugin sends the original message text to the configured detector. It replaces each message with the corresponding redacted text and leaves model responses unchanged. Detection can miss personal data. Keep sensitive data out of model IDs, headers, query strings, and logs.

Use uncompressed JSON POST requests with up to 32 plain-text messages and 16 KiB of combined message text. Supported request fields are `model`, `messages`, `stream`, `temperature`, `max_tokens`, and `top_p`. The plugin rejects unsupported fields and message formats.

## Install the BetterPrivacy plugin

1. Download the [BetterPrivacy LuaRock and checksums](https://github.com/ncserny/betterprivacy-tarnkappe/releases/tag/integrations-v0.1.0) and verify the checksum.
2. On each self-managed node, [install the custom plugin](/custom-plugins/installation-and-distribution/) in the LuaRocks tree that {{site.base_gateway}} uses. Run `luarocks install ./kong-plugin-betterprivacy-0.1.0-1.all.rock`.
3. Append `betterprivacy` to `KONG_PLUGINS` without removing the existing plugins. For example, set `KONG_PLUGINS=bundled,betterprivacy`.
4. Make the detector key available to the environment vault and restart {{site.base_gateway}}.

## Enable the plugin

Apply the [Redact chat messages example](/plugins/betterprivacy/examples/redact-chat/) to a dedicated chat completions Route. For self-hosted detection, replace the hosted origin with the detector origin and use its local key. Use HTTPS across network boundaries.

Test with a fictional message such as `Email demo@example.org`. Check that the upstream receives `Email [EMAIL]` and that no request reaches the upstream if the detector is offline.
