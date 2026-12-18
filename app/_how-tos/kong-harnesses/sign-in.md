---
title: Connect to your company's gateway with kong-harnesses
description: Set up {{ site.claude_code }} with the kong-harnesses profile from your administrator, sign in, and check the result.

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

automated_tests: false

min_version:
  ai-gateway: '2.2'

tldr:
  q: How do I connect {{ site.claude_code }} to my company's {{ site.ai_gateway }}?
  a: |
    Run `kong-harnesses setup PROFILE_URL` with the profile URL or file from your administrator.
    `setup` installs the profile, signs you in, and sets up {{ site.claude_code }}.
    Check the result with `kong-harnesses doctor`.

related_resources:
  - text: kong-harnesses setup
    url: /kong-harnesses/setup/
  - text: kong-harnesses errors and exit codes
    url: /kong-harnesses/errors/
  - text: kong-harnesses doctor
    url: /kong-harnesses/doctor/
  - text: Remove kong-harnesses
    url: /kong-harnesses/remove-kong-harnesses/

prereqs:
  inline:
    - title: A profile from your administrator
      content: |
        Your administrator gives you a profile as an HTTPS URL or a JSON file.
        Without one, follow [Sign in to {{ site.claude_code }} with kong-harnesses](/kong-harnesses/sign-in/claude-code/) to create your own.
        Run [`kong-harnesses profile list`](/kong-harnesses/profile/list/) to find your profile name, and replace `PROFILE_NAME` in each command with that name.
    - title: "{{ site.claude_code }}"
      icon_url: /assets/icons/third-party/claude.svg
      content: |
        Install {{ site.claude_code }} 2.1.278 or later, and run `claude --version` to check the install.
    - title: Interactive desktop session
      content: |
        Run `setup` in an interactive terminal on your desktop, so kong-harnesses can ask its questions and use your operating system's secret store:

        * Keychain on macOS
        * Secret Service on Linux, such as GNOME Keyring or KWallet
        * DPAPI on Windows

cleanup:
  inline:
    - title: Sign out
      include_content: kong-harnesses/sign-in-cleanup
---

Connect {{ site.claude_code }} to your company's gateway with the profile from your administrator.
On a computer that your organization manages with a [fleet build](/kong-harnesses/roll-out-claude-code-through-mdm/), skip `setup`: start {{ site.claude_code }} and sign in when the browser opens.
With a static-key profile, first run `kong-harnesses login --profile PROFILE_NAME` and paste the key from your administrator.
With a static-key profile, first run `kong-harnesses login --profile PROFILE_NAME` and paste the key from your administrator.
Replace `PROFILE_NAME` with the name of your installed profile.

## Set up with the profile

1. Run [`setup`](/kong-harnesses/setup/) with the profile URL or file:

   ```sh
   kong-harnesses setup PROFILE_URL
   ```

   Type the profile name to install it.
   The profile names the gateway and how you sign in, and doesn't hold secrets.
1. Sign in through the browser that opens on this computer, or enter the key from your administrator.
   kong-harnesses keeps the sign-in in the computer's secret store and renews the access token without a prompt.
1. Approve the review of the {{ site.claude_code }} settings, and follow any fix in the checks at the end.
1. Start {{ site.claude_code }}, or restart it, and send a prompt.

When the profile changes, run the same `setup` command again.

{:.info}
> **macOS:** After each kong-harnesses upgrade, run `kong-harnesses login` once and click **Always Allow** when Keychain asks.

## Validate

{% validation custom-command %}
command: kong-harnesses doctor --profile PROFILE_NAME
expected:
  return_code: 0
render_output: false
{% endvalidation %}

If a check fails, follow its fix, or see [Sign-in errors](/kong-harnesses/errors/#sign-in-errors).
To sign in again, run [`kong-harnesses login --profile PROFILE_NAME`](/kong-harnesses/login/).
