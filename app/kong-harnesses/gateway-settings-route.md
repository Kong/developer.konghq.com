---
title: "Serve {{ site.claude_code }} fleet settings from a gateway settings route"
description: Serve the {{ site.claude_code }} settings of a fleet from a route on {{ site.ai_gateway }}, so a change needs no new deployment.

content_type: reference
layout: reference

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

tags:
  - ai
  - anthropic
  - cli

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Plan a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/fleet-build-options/
  - text: Roll out a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/roll-out-claude-code-through-mdm/
---

A gateway settings route is a path on your gateway that serves the {{ site.claude_code }} policy as JSON, called the gateway settings.
A build with a route splits the settings in two.
The machine settings connect {{ site.claude_code }} to the gateway, and you deploy them to the computers.
The gateway settings, such as models, permissions, and MCP servers, come from the route.
On each computer, kong-harnesses runs as the policy helper of {{ site.claude_code }}.
It fetches the gateway settings when {{ site.claude_code }} starts, and again at each refresh.
Computers then get changes such as model pins from the route without a new deployment.
A running {{ site.claude_code }} session keeps its model until the developer restarts it.

## Move the settings to the route

1. To require a signed policy, generate a key pair with [`kong-harnesses fleet keygen`](/kong-harnesses/fleet/keygen/):

   ```sh
   kong-harnesses fleet keygen --private-key policy.key --public-key policy.pub
   ```

1. Set the route and the public key in the profile:

   ```sh
   kong-harnesses profile edit work --gateway-settings-route /claude-policy --gateway-settings-public-key-file policy.pub
   ```

   For an unsigned policy, omit `--gateway-settings-public-key-file policy.pub`.

1. Run `fleet build` without `--policy`, `--no-policy`, `--host-settings merge`, or `--wsl inherit`.
   The build writes the machine settings and `gateway-settings.json`, the body that the route serves.
   The route's settings replace every other {{ site.claude_code }} managed setting on the computers.
   First move the settings of your current {{ site.claude_code }} policy into the profile, for example with [`profile import-settings`](/kong-harnesses/profile/import-settings/).
1. Check the build folder with [`kong-harnesses fleet check`](/kong-harnesses/fleet/check/).
   With a public key, sign it with [`kong-harnesses fleet sign`](/kong-harnesses/fleet/sign/), and check it again:

   ```sh
   kong-harnesses fleet check fleet
   kong-harnesses fleet sign fleet --private-key policy.key
   kong-harnesses fleet check fleet
   ```

1. Serve `gateway-settings.json` at the route over HTTPS, with the same authentication as the model routes.
   The response must be `200` with `Content-Type: application/json`.
1. Deploy the machine settings.

Without a public key, anyone who can change the route response can change the policy, including settings that run commands.
{{ site.claude_code }} runs a hook from the route without asking developers to approve it, so a hook added to the route body runs on every managed computer.

## Change the gateway settings

To change the policy, edit the profile and build again.
The build stops if someone edited the route since the last build.
Review those edits with [`kong-harnesses profile diff work`](/kong-harnesses/profile/diff/), then save them with [`kong-harnesses profile pull work --from gateway`](/kong-harnesses/profile/pull/), or pass `--overwrite-gateway-edits`.
The build report says what to deploy again: the route body, the machine settings, or the Desktop policy.
