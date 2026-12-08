---
title: Sign in with kong-harnesses
description: Sign in to a kong-harnesses profile, validate your setup, and sign out.

content_type: how_to
permalink: /kong-harnesses/sign-in/
breadcrumbs:
  - /kong-harnesses/

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

tags:
  - ai
  - authentication
  - cli
  - troubleshooting

automated_tests: false

min_version:
  ai-gateway: '2.2'

tldr:
  q: How do I sign in to a kong-harnesses profile and manage my sign-in?
  a: |
    Run `kong-harnesses login --profile PROFILE_NAME` in an interactive terminal to sign in, and validate with `kong-harnesses doctor --profile PROFILE_NAME`.
    Sign out with `kong-harnesses logout --profile PROFILE_NAME`.

related_resources:
  - text: kong-harnesses errors and exit codes
    url: /kong-harnesses/errors/
  - text: kong-harnesses login
    url: /kong-harnesses/login/
  - text: kong-harnesses logout
    url: /kong-harnesses/logout/
  - text: kong-harnesses status
    url: /kong-harnesses/status/
  - text: kong-harnesses doctor
    url: /kong-harnesses/doctor/

prereqs:
  inline:
    - title: A kong-harnesses profile
      content: |
        You need an installed profile that names your {{ site.ai_gateway }} and its model.
        To create one, follow [Set up {{ site.claude_code }} with kong-harnesses](/ai-gateway/set-up-claude-code-with-kong-harnesses/), or import one from your administrator with [`kong-harnesses profile import`](/kong-harnesses/profile/import/).
        Run [`kong-harnesses profile list`](/kong-harnesses/profile/list/) to find your profile name, and replace `PROFILE_NAME` in each command with that name.
    - title: Interactive desktop session
      content: |
        Run `login` and `logout` in an interactive terminal on your desktop, so kong-harnesses can read prompts and use your operating system's secret store.
        The secret store is:

        * Keychain on macOS
        * Secret Service on Linux, such as GNOME Keyring or KWallet
        * DPAPI on Windows

cleanup:
  inline:
    - title: Sign out
      include_content: kong-harnesses/sign-in-cleanup
---

[kong-harnesses](/kong-harnesses/) signs you in to {{ site.ai_gateway }}, stores the sign-in in your computer's secret store, and gives your coding harness short-lived access tokens.
When an identity provider token is close to expiring, kong-harnesses renews it without opening your browser.

For end-to-end setup with {{ site.claude_code }}, follow [Sign in to {{ site.claude_code }}](/kong-harnesses/sign-in/claude-code/), or follow the sign-in workflow below with an existing profile.

## Sign in to a profile

{% include kong-harnesses/sign-in-login-steps.md cli_name="your coding harness" %}

{:.info}
> **macOS:** Run `login` once after each kong-harnesses upgrade, because Keychain doesn't trust a new kong-harnesses build until you allow it.
> When Keychain asks whether kong-harnesses can use your sign-in, click **Always Allow**.

{:.info}
> **CI jobs:** A CI profile reads its key from `KONG_HARNESSES_STATIC_KEY` on each request, so `login` refuses it.
> Set `KONG_HARNESSES_STATIC_KEY` in the environment where your coding harness starts instead.

## Validate

Confirm that your sign-in, gateway connection, and coding harness configuration pass all checks using [`kong-harnesses doctor`](/kong-harnesses/doctor/):

{% validation custom-command %}
command: kong-harnesses doctor --profile PROFILE_NAME
expected:
  return_code: 0
render_output: false
{% endvalidation %}

If a check fails, see [Sign-in errors](/kong-harnesses/errors/#sign-in-errors).
To check the saved sign-in without contacting the network, run [`kong-harnesses status`](/kong-harnesses/status/).
To replace a sign-in, run `login` with `--replace`, as described in [kong-harnesses login](/kong-harnesses/login/).
