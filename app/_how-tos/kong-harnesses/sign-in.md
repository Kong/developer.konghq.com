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

On a computer that your organization manages with a [fleet build](/kong-harnesses/roll-out-claude-code-through-mdm/), you don't run `setup`: start {{ site.claude_code }}, and sign in when the browser opens.
On any other computer, [`kong-harnesses setup`](/kong-harnesses/setup/) connects {{ site.claude_code }} to the gateway in one run.

## Set up with the profile

1. Run `setup` with the profile URL or file from your administrator:

   ```sh
   kong-harnesses setup PROFILE_URL
   ```

   The profile names your gateway, how you sign in, and the {{ site.claude_code }} settings, and holds no secrets.
   `setup` shows the gateway and the identity provider of the profile, and asks you to type the profile name before it installs it.
1. Sign in.
   For an identity provider profile, kong-harnesses opens your browser at your company's sign-in page.
   Open the printed URL in a browser on the same computer, so the sign-in returns to kong-harnesses.
   For a static-key profile, `setup` asks for the key from your administrator and hides it as you type or paste it.
   If the profile has MCP servers that take a key, `setup` also asks for each key.

   kong-harnesses keeps the sign-in in your computer's secret store.
   {{ site.claude_code }} runs kong-harnesses to get a short-lived access token when it needs one, and kong-harnesses renews the token without opening your browser.
1. Approve the review.
   `setup` shows one review of the profile, the coding harnesses that it sets up, and the {{ site.claude_code }} settings that can run commands on this computer.
   One yes approves all of them, as [Approve the settings](/kong-harnesses/setup/#approve-the-settings) describes.
1. Follow each fix that the checks at the end of `setup` show.
   If a step fails, `setup` stops, names the step, and gives the command that continues from there.
1. Start {{ site.claude_code }}, or restart it if it's running, and send a prompt:

   ```sh
   claude
   ```

{:.info}
> **macOS:** Run `kong-harnesses login` once after each kong-harnesses upgrade, because Keychain doesn't trust a new kong-harnesses build until you allow it.
> When Keychain asks whether kong-harnesses can use your sign-in, click **Always Allow**.

## When the profile changes

Run the same `setup` command again.
It installs the profile again only when it changed, keeps a sign-in that still works, and updates the {{ site.claude_code }} settings that no longer match the profile.

## Validate

Find your profile name with [`kong-harnesses profile list`](/kong-harnesses/profile/list/), and check the sign-in, the gateway, and the {{ site.claude_code }} settings with [`kong-harnesses doctor`](/kong-harnesses/doctor/):

{% validation custom-command %}
command: kong-harnesses doctor --profile PROFILE_NAME
expected:
  return_code: 0
render_output: false
{% endvalidation %}

If a check fails, follow its fix, or see [Sign-in errors](/kong-harnesses/errors/#sign-in-errors).
To sign in again, run [`kong-harnesses login --profile PROFILE_NAME`](/kong-harnesses/login/), with `--replace` to replace a sign-in that still works.
