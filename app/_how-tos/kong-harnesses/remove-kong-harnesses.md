---
title: Remove kong-harnesses
description: Sign out of profiles, clean up coding harness settings, delete installed profiles, and uninstall kong-harnesses on macOS, Linux, and Windows.
content_type: how_to
permalink: /kong-harnesses/remove-kong-harnesses/
breadcrumbs:
  - /kong-harnesses/

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

min_version:
  ai-gateway: '2.2'

tags:
  - cli
  - troubleshooting

automated_tests: false

tldr:
  q: How do I remove kong-harnesses and undo its coding harness setup?
  a: |
    Run `kong-harnesses logout --profile PROFILE_NAME` for each profile.
    Then run `kong-harnesses profile cleanup` to restore coding harness settings, and run `kong-harnesses profile delete PROFILE_NAME` to delete each user profile.
    Finally, uninstall kong-harnesses with the package manager or installer that installed it.

related_resources:
  - text: Delete invalid profiles and leftover gateway MCP server keys
    url: /kong-harnesses/delete-invalid-profiles-and-leftover-keys/
  - text: kong-harnesses
    url: /kong-harnesses/
  - text: Install for every user of a computer
    url: /kong-harnesses/install/#install-for-every-user-of-a-computer
  - text: Connect to your company's gateway with kong-harnesses
    url: /kong-harnesses/sign-in/
  - text: kong-harnesses profile cleanup
    url: /kong-harnesses/profile/cleanup/
  - text: kong-harnesses logout
    url: /kong-harnesses/logout/
  - text: kong-harnesses profile delete
    url: /kong-harnesses/profile/delete/

prereqs:
  skip_product: true
  inline:
    - title: kong-harnesses with an installed profile
      content: |
        To list your installed profiles, run [`kong-harnesses profile list`](/kong-harnesses/profile/list/).
---

Uninstalling kong-harnesses leaves behind your saved sign-ins, installed profiles, and coding harness settings, so remove them first.
Run these steps in order, in your own user account, in a desktop session that can reach your system password store.

## Sign out of each profile

Sign out of each installed profile before you clean up coding harness settings or delete profiles, because `logout` needs the stored profile to revoke the sign-in.
Run `kong-harnesses profile list` to see your installed profile names, and replace `PROFILE_NAME` with each name.

A profile marked `installed for every user by your administrator` is machine-wide.
Sign out of it before your administrator removes the {{ site.claude_code }} fleet build, so that `logout` can still read the profile.

Sign out of the profile and remove its saved sign-in and gateway MCP server keys:

```sh
kong-harnesses logout --profile PROFILE_NAME
```

When the profile has a saved sign-in or static key on this computer, `logout` asks you to type the profile name to confirm.
For what `logout` revokes at the identity provider, see [Sign out](/kong-harnesses/sign-in/#sign-out).

If `logout` fails, complete the step that its message names, then run `logout` again.
For an invalid user profile or gateway MCP server keys that stay after `logout`, follow [Delete invalid profiles and leftover gateway MCP server keys](/kong-harnesses/delete-invalid-profiles-and-leftover-keys/).

## Clean up coding harness settings

`kong-harnesses setup` and `kong-harnesses profile apply` change the settings of each coding harness that they configure.
[`kong-harnesses profile cleanup`](/kong-harnesses/profile/cleanup/) restores the values that those settings held before `profile apply` and removes anything that kong-harnesses added.
It doesn't take a profile name, sign you out, or delete a profile.

Without `--client`, `profile cleanup` works on every supported coding harness.
To clean up one coding harness, add `--client CLIENT_NAME`, for example `--client claude-code`.
On a computer with a {{ site.claude_code }} fleet build, applying a profile at the user level also changes user-level settings.
Managed fleet settings don't clear those changes, so run `profile cleanup`.

1. Preview the changes that `profile cleanup` would make:

   ```sh
   kong-harnesses profile cleanup --dry-run
   ```

1. Remove the settings that kong-harnesses added:

   ```sh
   kong-harnesses profile cleanup
   ```

`profile cleanup` changes only the values that kong-harnesses owns, and leaves the values that you edited after `profile apply`.
Its output names the settings that hold your edits.

If `profile cleanup` can't finish, complete the step that its message names, then run `profile cleanup` again.

## Delete each profile

Delete each user profile after `logout` and `profile cleanup` finish, because the profile holds what `logout` needs to revoke the sign-in.
[`kong-harnesses profile delete`](/kong-harnesses/profile/delete/) removes only user profiles that you installed.
Only an administrator can remove a machine-wide profile.

Delete the stored profile document, and type the profile name when prompted to confirm:

```sh
kong-harnesses profile delete PROFILE_NAME
```

If a coding harness still uses the profile, `profile delete` names the next step, such as running `kong-harnesses profile cleanup --client CLIENT_NAME`.
If managed settings run the profile, ask your administrator to remove the fleet build.
For any other step in the message, complete it.
Then run `profile delete` again.

If a user profile is invalid or `profile delete` reports leftover gateway MCP server keys, follow [Delete invalid profiles and leftover gateway MCP server keys](/kong-harnesses/delete-invalid-profiles-and-leftover-keys/).

## Confirm the cleanup

Confirm the cleanup before you uninstall kong-harnesses, because these commands need the installed CLI:

1. Confirm that each deleted user profile is gone:

   ```sh
   kong-harnesses profile list
   ```

1. With `KONG_HARNESSES_PROFILE` unset, confirm that cleaned coding harnesses don't show active kong-harnesses settings:

   ```sh
   kong-harnesses status
   ```

## Uninstall kong-harnesses

Uninstall kong-harnesses with the method that matches how you installed it.

{% navtabs "uninstall-kong-harnesses" %}
{% navtab "macOS" %}

If you installed kong-harnesses with Homebrew, uninstall the formula:

```sh
brew uninstall kong-harnesses
```

If you or an administrator installed kong-harnesses for every user with the `.pkg` installer, follow [Remove from macOS](/kong-harnesses/install/#remove-from-macos).

{% endnavtab %}
{% navtab "Linux" %}

Uninstall kong-harnesses with the package manager that installed it:

* **Homebrew:**

  ```sh
  brew uninstall kong-harnesses
  ```

* **Ubuntu (`.deb`):**

  ```sh
  sudo apt remove kong-harnesses
  ```

* **Red Hat Enterprise Linux (`.rpm`):**

  ```sh
  sudo dnf remove kong-harnesses
  ```

If an administrator manages the system-wide package on a shared computer, see [Remove from Linux](/kong-harnesses/install/#remove-from-linux).

{% endnavtab %}
{% navtab "Windows" %}

Uninstall kong-harnesses with one of the following methods:

* Remove **Kong Harnesses** in **Settings** > **Apps** > **Installed apps**.
* Open PowerShell as an administrator and run Windows Installer with the `.msi` file that installed it, replacing `MSI_PATH` with its full path:

  ```powershell
  msiexec /x "MSI_PATH"
  ```

For silent removal or devices managed with Microsoft Intune, see [Remove from Windows](/kong-harnesses/install/#remove-from-windows).

{% endnavtab %}
{% endnavtabs %}

## Validate

Open a new terminal so `PATH` changes take effect, and confirm that `kong-harnesses` isn't found:

{% navtabs "validate-remove-kong-harnesses" %}
{% navtab "macOS and Linux" %}

```sh
command -v kong-harnesses
```

The command prints nothing and exits with a non-zero status.

{% endnavtab %}
{% navtab "Windows" %}

```powershell
Get-Command kong-harnesses
```

PowerShell reports that `kong-harnesses` isn't recognized.

{% endnavtab %}
{% endnavtabs %}
