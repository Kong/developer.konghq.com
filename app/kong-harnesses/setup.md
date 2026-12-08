---
title: kong-harnesses setup
description: Import or create one profile, or use an installed profile, sign in, and configure the client in one run.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
---

The `setup` command gets a profile, signs in, and configures your coding harness in one run.
Use it to go from a profile to a working coding harness with one command.

`setup` takes the profile from one of these sources:

* A profile file or HTTPS URL from your administrator, which `setup` imports.
* An installed profile, which you name with `--profile PROFILE_NAME` (or `-p PROFILE_NAME`).
  `setup` checks that the profile is installed, then starts at sign-in.
* Nothing, in a terminal.
  `setup` then asks the questions of [`profile create`](/kong-harnesses/profile/create/), as [Set up without a profile file](#set-up-without-a-profile-file) describes.

If you pass both a profile source and `--profile`, `setup` exits with a usage error.

`setup` skips the sign-in step when the profile uses `sign_in: environment_key`, because each command reads the key from `KONG_HARNESSES_STATIC_KEY`.
{% comment %}
`setup` skips the sign-in step in two cases:

* The profile uses `sign_in: environment_key`, because each command reads the key from `KONG_HARNESSES_STATIC_KEY`.
* Every coding harness that `setup` configures signs in through its own plugin, as OpenCode and Hermes Agent do.
{% endcomment %}

## Run setup again

You can run `setup` again at any time.
A rerun doesn't change what is already correct:

* `setup` keeps a usable sign-in.
* `setup` changes the settings of a configured client only when they don't match the profile, for example after the profile changes its model aliases.
  When someone else changed the settings that {{site.kong_harnesses}} wrote, `setup` stops at the client configuration step, as the `settings are inconsistent` row in [Client setup errors](/kong-harnesses/errors/#client-setup-errors) describes.
* With a profile file or HTTPS URL, `setup` imports the profile again only when the source differs from the installed profile.
* Without a source or `--profile`, `setup` starts profile creation again from the first question.

## Approve the settings

`setup` shows one review of the profile, the coding harnesses that it sets up, and the native profile settings of {{ site.claude_code }}.
In a terminal, one yes approves all of them.

`--auto-approve` doesn't approve the native profile settings, because they can run commands on this computer.
To run `setup` without a terminal, add `--approve-native-settings`:

```sh
kong-harnesses setup PROFILE_URL --auto-approve --approve-native-settings
```

When your {{ site.claude_code }} settings already hold an API key or a credential header, `setup` asks before it removes the key, and saves a backup of the settings file first.
`--auto-approve` doesn't answer this question.
Without a terminal, `setup` stops with a message that says how to remove the key.

## Use another {{ site.claude_code }} folder

By default, `setup` configures {{ site.claude_code }} in `~/.claude`.
To use another folder, pass `--claude-config-dir FOLDER`, or set `CLAUDE_CONFIG_DIR`.
kong-harnesses remembers the folder for the profile, so later commands such as `profile edit` and `doctor` use it without the flag.

## Resume after a step fails

`setup` stops at the first step that fails, and keeps each step that finished.
The message names the failed step, the reason, and the command that resumes setup.
Fix the cause, then run that command.

The resume command is usually the same `setup` command.
After `profile create` saves a new profile, the resume command is `setup --profile PROFILE_NAME`, so you don't answer the profile creation questions again.
It keeps these flags of your run:

* `--client`
* `--no-browser`
* `--auto-approve`
* `--approve-native-settings`
* `--skip-route-check`
* `--claude-config-dir`
* `--log-level`
* `--log-file`

When the gateway or this computer refuses a coding harness, see [Setup errors](/kong-harnesses/errors/#setup-errors) for the message and its fix.

## Set up without a profile file

When you don't have a profile file or HTTPS URL, run `setup` in a terminal without a source or `--profile`.
`setup` asks the questions of `profile create`, then signs in and configures your coding harness.
For example, to configure only {{ site.claude_code }}:

```sh
kong-harnesses setup --client claude-code
```

Before you start, get the gateway URL from your administrator.
If the gateway doesn't list its models, also get a model ID, because `setup` asks for the model before the sign-in step.

When your administrator gave you a key, at the **Sign-in** question, select **Use a key from the administrator**.
Sometimes the gateway lists its models only to a caller with a key.
`setup` then asks for the key during profile creation to read the model list, when the terminal can hide what you type.
The sign-in step then saves that key without asking again, unless the gateway refused it.
When the profile already has a usable sign-in, `setup` keeps the saved key.

## Command usage

{% include_cached kong-harnesses/help/setup/index.md %}
