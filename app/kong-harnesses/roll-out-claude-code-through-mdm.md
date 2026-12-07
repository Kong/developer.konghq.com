---
title: "Roll out a {{ site.claude_code }} fleet build with kong-harnesses"
description: Build {{ site.claude_code }} managed settings from a kong-harnesses profile, deploy them to managed computers, validate a test computer, and diagnose a failed rollout.
permalink: /kong-harnesses/roll-out-claude-code-through-mdm/

content_type: reference
layout: reference

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

min_version:
  ai-gateway: '2.3'

tags:
  - ai
  - anthropic

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Plan a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/fleet-build-options/
  - text: Pin a {{ site.claude_code }} fleet to a tested version range
    url: /kong-harnesses/pin-a-claude-code-fleet/
  - text: Move a {{ site.claude_code }} fleet to a new model
    url: /kong-harnesses/move-a-claude-code-fleet-to-a-new-model/
  - text: Remove a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/remove-a-claude-code-fleet-build/
  - text: Set up {{ site.claude_code }} with kong-harnesses
    url: /ai-gateway/set-up-claude-code-with-kong-harnesses/
  - text: "{{ site.claude_code }} managed settings"
    url: https://code.claude.com/docs/en/managed-settings
---

`kong-harnesses fleet build` locks managed macOS, Linux, and Windows computers to {{ site.ai_gateway }}.
It writes a machine-wide kong-harnesses profile, [{{ site.claude_code }} managed settings](https://code.claude.com/docs/en/managed-settings), which developers can't override, and a Claude Desktop policy.
Developers don't import a profile.
They sign in through the browser on first use, and kong-harnesses renews the token.

{:.info}
> These steps are a guideline.
> The exact steps vary with your MDM tool, configuration management, and existing policy.

## Prerequisites

Install kong-harnesses on a build computer that meets these requirements:

{% table %}
columns:
  - title: Operating system
    key: os
  - title: Build computer
    key: requirement
  - title: Deployment tool
    key: tool
rows:
  - os: macOS
    requirement: No requirement
    tool: An MDM tool, such as Jamf Pro or Microsoft Intune
  - os: Linux
    requirement: A desktop session with Secret Service, such as GNOME Keyring or KWallet. Don't build in WSL, containers, or SSH sessions.
    tool: Configuration management
  - os: Windows
    requirement: Windows 11
    tool: An MDM tool, such as Microsoft Intune
{% endtable %}

You need:

* An [OIDC](/ai-gateway/openid-connect/) profile with an HTTPS gateway URL, as in [Set up {{ site.claude_code }} with kong-harnesses](/ai-gateway/set-up-claude-code-with-kong-harnesses/).
  This page uses the profile name `work`.
  `fleet build` refuses `http://` origins, Claude subscription profiles, and a gateway on the host of a Claude provider, such as an Amazon Bedrock runtime host.
* A sign-in, if the profile uses the Anthropic API provider, because `fleet build` reads the gateway's model list: [`kong-harnesses login --profile work`](/kong-harnesses/login/).
  Other Claude providers take models from the profile or `--model`.
* Administrator access to one test computer for each platform and policy group.
* Access to the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger), with the [required role](/ai-cost-management/analytics-and-debugging/#how-the-views-relate).
* {{ site.claude_code }} `2.1.285` or later on the target computers, because earlier versions don't enforce `allowedProviders`.

## Plan the build

Each build is for one group of computers that share the platform, delivery method, policy, and, in the `exclusive` MCP mode, the `managed-mcp.json` file.
Make these choices first, as described in [Plan a {{ site.claude_code }} fleet build](/kong-harnesses/fleet-build-options/):

* [Delivery method](/kong-harnesses/fleet-build-options/#choose-the-delivery-method) and [existing policy](/kong-harnesses/fleet-build-options/#check-your-existing-policy)
* [MCP server mode](/kong-harnesses/fleet-build-options/#choose-an-mcp-server-mode)
* [Host settings and WSL](/kong-harnesses/fleet-build-options/#choose-host-settings-and-wsl)
* [Claude Desktop policy](/kong-harnesses/fleet-build-options/#include-the-claude-desktop-policy) and an optional [gateway route](/kong-harnesses/fleet-build-options/#serve-the-policy-from-a-gateway-route)
* [Version bounds](/kong-harnesses/fleet-build-options/#set-version-bounds) and [model overrides](/kong-harnesses/fleet-build-options/#override-models)

Remove all secrets from the `--policy` and `--mcp-config` files, because every account on a computer can read them.

## Build the managed settings

Run `fleet build` once for each group.
You can build for every operating system from one computer with `--platform`.

{% navtabs "fleet-build" %}
{% navtab "macOS" %}

Replace `DELIVERY` with `file` or `mdm`:

```sh
kong-harnesses fleet build \
  --profile work \
  --platform macos \
  --delivery DELIVERY \
  --executable /usr/local/bin/kong-harnesses \
  --policy 'POLICY_FILE' \
  --mcp-servers MCP_MODE \
  --output-dir fleet-macos-GROUP
```

{% endnavtab %}
{% navtab "Linux" %}

Linux supports only `file` delivery, which is the default:

```sh
kong-harnesses fleet build \
  --profile work \
  --platform linux \
  --executable /usr/bin/kong-harnesses \
  --policy 'POLICY_FILE' \
  --mcp-servers MCP_MODE \
  --output-dir fleet-linux-GROUP
```

{% endnavtab %}
{% navtab "Windows" %}

Replace `DELIVERY` with `file` or `mdm`.
To make {{ site.claude_code }} in WSL read the Windows managed settings, add `--wsl inherit`.
A Windows build requires a {{ site.claude_code }} minimum version.
If your policy sets `requiredMinimumVersion`, pass that version to `--claude-code-minimum`.

```powershell
kong-harnesses fleet build --profile work --platform windows --delivery DELIVERY --executable 'C:\Program Files\Kong\kong-harnesses\kong-harnesses.exe' --policy 'POLICY_FILE' --desktop-policy 'DESKTOP_POLICY_FILE' --claude-code-minimum 2.1.285 --mcp-servers MCP_MODE --output-dir fleet-windows-GROUP
```

{% endnavtab %}
{% endnavtabs %}

Replace the placeholders:

* `POLICY_FILE`: The file that holds the current policy.
  Without a policy, replace `--policy 'POLICY_FILE'` with `--no-policy`.
* `DESKTOP_POLICY_FILE`: On Windows, the current Claude Desktop machine policy.
  Without one, replace `--desktop-policy 'DESKTOP_POLICY_FILE'` with `--no-desktop-policy`.
  On macOS and Linux, add the flag only to keep your Desktop settings, as in [Include the Claude Desktop policy](/kong-harnesses/fleet-build-options/#include-the-claude-desktop-policy).
* `MCP_MODE`: `exclusive`, `allowlist`, or `any`, and the flags that the mode needs.
* `GROUP`: A group name without spaces.

Keep the quotes, and see [Allowlist values and quoting](/kong-harnesses/fleet-build-options/#allowlist-values-and-quoting) for what each shell needs.
The `--output-dir` folder must be new or empty.

## Check the build output

`fleet build` prints the files, their target paths, the policy changes, the build ID, the install command, and the helper, model, MCP, and version choices.
It puts the files to install under `root/`, at these target paths:

{% navtabs "fleet-build" %}
{% navtab "macOS" %}

{% table %}
columns:
  - title: File
    key: item
  - title: Target path
    key: path
rows:
  - item: "Managed settings (file build)"
    path: "`/Library/Application Support/ClaudeCode/managed-settings.d/kong-harnesses.json`"
  - item: "Machine-wide profile"
    path: "`/Library/Application Support/kong-harnesses/profiles/work.json`"
  - item: "MCP servers (`exclusive` only)"
    path: "`/Library/Application Support/ClaudeCode/managed-mcp.json`"
  - item: "Outside `root/`"
    path: "`scripts/preinstall`, `mdm/com.anthropic.claudefordesktop.mobileconfig` for Claude Desktop, and `mdm/com.anthropic.claudecode.plist` for an MDM build"
{% endtable %}

{% endnavtab %}
{% navtab "Linux" %}

{% table %}
columns:
  - title: File
    key: item
  - title: Target path
    key: path
rows:
  - item: "Managed settings"
    path: "`/etc/claude-code/managed-settings.d/kong-harnesses.json`"
  - item: "Machine-wide profile"
    path: "`/etc/kong-harnesses/profiles/work.json`"
  - item: "MCP servers (`exclusive` only)"
    path: "`/etc/claude-code/managed-mcp.json`"
  - item: "Claude Desktop policy"
    path: "`/etc/claude-desktop/managed-settings.json`"
{% endtable %}

{% endnavtab %}
{% navtab "Windows" %}

{% table %}
columns:
  - title: File
    key: item
  - title: Target path
    key: path
rows:
  - item: "Managed settings (file build)"
    path: "`C:\\Program Files\\ClaudeCode\\managed-settings.d\\kong-harnesses.json`"
  - item: "Machine-wide profile"
    path: "`C:\\Program Files\\kong-harnesses\\profiles\\work.json`"
  - item: "MCP servers (`exclusive` only)"
    path: "`C:\\Program Files\\ClaudeCode\\managed-mcp.json`"
  - item: "Outside `root/`"
    path: "`claude-desktop.reg` for Claude Desktop, and `mdm/Settings.json` for an MDM build, which puts `claude-desktop.reg` under `mdm/`"
{% endtable %}

{% endnavtab %}
{% endnavtabs %}

`--output-dir` also holds the build record, `kong-harnesses-fleet-BUILD_ID.json`.
Keep it with your policy, because you need it for `--record` and `fleet remove`.

Check the build folder with [`kong-harnesses fleet check`](/kong-harnesses/fleet/check/), for example `kong-harnesses fleet check fleet-macos-GROUP`.

{:.info}
> **Before you deploy, check that:**
>
> * The policy changes are the ones you expect.
>   When a model isn't discovered automatically, the build replaces the whole `modelPicker`, including `replaceBuiltInOptions`.
> * The credential helper runs [`kong-harnesses credential --profile work`](/kong-harnesses/credential/) from the `--executable` path.
> * The hooks report blocked MCP servers and skipped web searches.
> * You saved the build ID, the value of `env.KONG_HARNESSES_FLEET_BUILD`, to compare with the [`doctor`](/kong-harnesses/doctor/) output in [Validate](#validate).

kong-harnesses prefers the machine-wide profile over a user profile with the same name.
It refuses the machine-wide profile unless only administrators can change the file and its parent folders.

## Deploy to managed computers

Deploy to one test computer for each platform and policy group first, and roll out to the group after [Validate](#validate) passes.

`fleet build` doesn't install CAs, {{ site.claude_code }}, or kong-harnesses.
On every platform, install these first:

1. {{ site.claude_code }} `2.1.285` or later, with the [native installer](https://code.claude.com/docs/en/setup).
   Run it as each developer, not as `root` or SYSTEM, so that it installs into the developer's home folder.
1. kong-harnesses system-wide, at the `--executable` path.
1. Your private gateway CA, in the system trust store and, with `--wsl inherit`, in each WSL distribution.

Then install the build files for your platform.
Every install command checks the target paths before it writes.
If it prints `Not installed:` or `could not be written in full`, fix the cause that the message names, and run it again.
The cause is a symlink, junction, extra hard link, unexpected owner, write permissions or ACLs that are too open, or a missing `getfacl` on Linux.
Delete only a file or link at the exact path of a build file, and never a system folder.

{% navtabs "fleet-build" %}
{% navtab "macOS" %}

Don't install kong-harnesses with Homebrew on managed Macs, because Homebrew shares `/usr/local/bin` on Intel Macs.

1. Copy the `--output-dir` folder to a Mac with `ditto` or `rsync -a`, which keep file permissions.
1. In that folder, run the `pkgbuild` command that `fleet build` printed, with these values:
   * `PACKAGE_IDENTIFIER`: A reverse DNS name, such as `com.example.kong-harnesses-fleet`, the same for every build of this group.
   * `PACKAGE_VERSION`: A new version for each build, such as `1.0.0`.
1. If your MDM requires a signed distribution package, such as [Apple MDM](https://support.apple.com/guide/deployment/distribute-packages-to-mac-computers-dep873c25ac4/web) or Jamf Pro [PreStage enrollment](https://learn.jamf.com/r/en-US/jamf-pro-documentation-current/Computer_PreStage_Enrollment_Payload_Reference), sign the package:

   ```sh
   productbuild --sign 'INSTALLER_IDENTITY' \
     --package kong-harnesses-fleet.pkg \
     kong-harnesses-fleet-signed.pkg
   ```

   `INSTALLER_IDENTITY` is your Developer ID Installer certificate, such as `Developer ID Installer: Your Company (TEAM_ID)`.
1. Deploy the package through MDM.
   In Microsoft Intune, add it as a [macOS app (PKG)](https://learn.microsoft.com/en-us/intune/app-management/deployment/add-unmanaged-pkg-macos), not as a line-of-business app, which Intune may not detect without an `.app` bundle in `/Applications`.
1. For an MDM build, upload `mdm/com.anthropic.claudecode.plist` as Custom Settings for `com.anthropic.claudecode`.
   It replaces the existing policy.
1. Deploy `mdm/com.anthropic.claudefordesktop.mobileconfig` through MDM at system scope.

{% endnavtab %}
{% navtab "Linux" %}

1. Install the `acl` package, which provides `getfacl`, on each computer.
1. Copy `root/` to the target computer.
1. Inside `root/`, run the `sudo sh -c` command that `fleet build` printed.
   It checks ownership, permissions, links, and ACLs, then copies the files under `/` as `root:root`, with 755 for folders and 644 for files.

{% endnavtab %}
{% navtab "Windows" %}

1. Confirm that only `Administrators`, `SYSTEM`, `TrustedInstaller`, or `CREATOR OWNER` can modify files in `C:\Program Files`.
1. Copy `root/` to the target computer.
1. Inside `root/`, run the printed command from an elevated Windows PowerShell.
   It checks the target paths, copies the files under `C:\`, and sets `Administrators` as the owner.
   It also runs `icacls /reset` on each path that it writes, so existing folders such as `C:\Program Files\ClaudeCode` lose their explicit ACLs.
1. For an MDM build, set the `REG_SZ` value `Settings` under `HKLM\SOFTWARE\Policies\ClaudeCode` to the single-line JSON in `mdm/Settings.json`.
   It replaces the existing value.
1. Deploy the values in `claude-desktop.reg` under `HKLM\SOFTWARE\Policies\Claude` through your MDM tool or Group Policy, or import the file as an administrator.

Only `Administrators`, `SYSTEM`, or `TrustedInstaller` may own and write the machine-wide profile and its folders, up to `C:\Program Files`, and the path can't have symlinks or junctions.

{% endnavtab %}
{% endnavtabs %}

On macOS and Linux, `root` must own the machine-wide profile and its parent folders, and the group and other users must not have write permission.

### Move from a file build to an MDM build

If the computers already have a file build, do these steps in order:

1. Unassign the old package or script.
   For an Intune macOS app (PKG), remove its **Required** and **Available** assignments.
1. Apply the MDM policy.
1. Wait until `/status` on the computer shows the MDM label from [Validate](#validate).
1. Delete the old drop-in, so that {{ site.claude_code }} stops reading its `env` and MCP lock:
   * macOS: `/Library/Application Support/ClaudeCode/managed-settings.d/kong-harnesses.json`
   * Windows: `C:\Program Files\ClaudeCode\managed-settings.d\kong-harnesses.json`

## Validate

On each test computer, sign in as a standard developer without a saved kong-harnesses sign-in, and do these checks before you send a prompt:

1. If you built with `--mcp-servers allowlist` or `any` and the profile has gateway MCP servers, run [`kong-harnesses profile apply`](/kong-harnesses/profile/apply/):

   ```sh
   kong-harnesses profile apply work --client claude-code
   ```

   If it fails because the user `settings.json` sets `ANTHROPIC_AUTH_TOKEN` or `ANTHROPIC_API_KEY`, remove them from `env` and run it again.
1. Run [`kong-harnesses doctor`](/kong-harnesses/doctor/):

   ```sh
   kong-harnesses doctor --profile work --client claude-code
   ```

   Confirm that it reports your organization's managed settings and prints the build ID.
   Without a saved sign-in, a note about the browser sign-in is expected.
1. Start `claude`, and sign in when the browser opens.
1. Run `/status`, and confirm that `Setting sources` shows `Enterprise managed settings` with the label for your build, as in the following table.
1. Send `Say hello`, and confirm that {{ site.claude_code }} replies.
1. In the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger), find the event under your control plane, with the **User** filter set to the subject of the test user.
   The [AI Auth Strategy](/ai-cost-management/attribution/#set-up-subject-attribution) sets the subject:
   * A principal: `principal/UUID`
   * An AI Consumer: `consumer/UUID`
   * An OpenID Connect claim without a principal: `oidc/CLAIM_VALUE`, the value of the claim that `credential_claim` names, `sub` by default
1. Confirm that no policy sets `disableAllHooks` to `true`, because the test prompt doesn't check the hooks.
1. If the profile has gateway MCP servers, run `/mcp` and confirm that every server connects.
1. On Windows, confirm that WSL inheritance matches your `--wsl` choice, as in [WSL on Windows](#wsl-on-windows).
1. If `--host-settings merge` or `parentSettingsBehavior: "merge"` is active, test each supported host app, as in [Host apps](#host-apps).

The `Setting sources` label for each build:

{% table %}
columns:
  - title: Platform
    key: platform
  - title: File build
    key: file
  - title: MDM build
    key: managed
rows:
  - platform: macOS
    file: "`(drop-ins)` or `(file + drop-ins)`"
    managed: "`(plist)`, or a `, merged` list that starts with `plist`"
  - platform: Linux
    file: "`(drop-ins)` or `(file + drop-ins)`"
    managed: Not supported
  - platform: Windows
    file: "`(drop-ins)` or `(file + drop-ins)`"
    managed: "`(HKLM)`, or a `, merged` list that starts with `HKLM`"
{% endtable %}

If a check fails, see [Troubleshoot a failed rollout](#troubleshoot-a-failed-rollout).

## Troubleshoot a failed rollout

A fleet build fails validation when another managed settings source outranks it, an MCP policy blocks the gateway servers, or a host app or WSL distribution reads different settings.
In each command, replace `PROFILE_NAME` with your profile name.

### Status labels

When `/status` shows an unexpected `Setting sources` label, check the `Skipped sources` line, and run `claude doctor` to list the [invalid fields that {{ site.claude_code }} dropped](https://code.claude.com/docs/en/managed-settings#find-entries-claude-code-dropped).
For all labels, see [How {{ site.claude_code }} combines managed sources](https://code.claude.com/docs/en/managed-settings#how-claude-code-combines-managed-sources).

{% table %}
columns:
  - title: Observed label
    key: label
  - title: Cause and fix
    key: fix
rows:
  - label: "No `Enterprise managed settings` label, or only `(file)` or `(HKCU)`"
    fix: >-
      The build files or MDM policy didn't reach the computer, or the policy sets nothing besides `managedSourcesBehavior` and `wslInheritsWindowsSettings`.
      Check the files at their [target paths](#check-the-build-output), and deploy again.
  - label: "`(drop-ins)` or `(file + drop-ins)` on an MDM build"
    fix: >-
      The MDM policy didn't reach the computer, or it sets nothing besides `managedSourcesBehavior`, `wslInheritsWindowsSettings`, or empty objects.
      Check `Skipped sources` and the deployed policy, and deploy again.
  - label: "`(plist)`, `(HKLM)`, or a merged list starting with `plist` or `HKLM` on a file build"
    fix: >-
      An MDM policy outranks the file build.
      Build again with `--delivery mdm` and `--policy 'POLICY_FILE'`, as in [Choose the delivery method](/kong-harnesses/fleet-build-options/#choose-the-delivery-method).
  - label: "`(remote)` or a merged list starting with `remote`"
    fix: >-
      Server-managed settings outrank the build, and cached remote settings can stay for up to 24 hours.
      Remove the conflicting credentials, as in [Check your existing policy](/kong-harnesses/fleet-build-options/#check-your-existing-policy).
  - label: "`(helper)`"
    fix: "On a build without a [gateway route](/kong-harnesses/fleet-build-options/#serve-the-policy-from-a-gateway-route), a `policyHelper` or `policyHelpers` key in the MDM policy, `managed-settings.json`, or `managed-settings.d/` overrides the managed settings. Remove it from all managed sources."
  - label: "`(parent process)`"
    fix: "Only the settings of a host app loaded. Start `claude` from a terminal to confirm, then deploy again."
{% endtable %}

### Gateway MCP connections

When a gateway MCP server doesn't connect or doesn't show in `/mcp`, find the cause:

{% table %}
columns:
  - title: Cause
    key: cause
  - title: What to do
    key: fix
rows:
  - cause: Key server without a saved key
    fix: Run `kong-harnesses login --profile PROFILE_NAME` to save each key.
  - cause: Rejected key on a key server
    fix: >-
      Have all server keys ready, then run [`kong-harnesses logout --profile PROFILE_NAME`](/kong-harnesses/logout/) and `kong-harnesses login --profile PROFILE_NAME`.
      `logout` asks you to type the profile name, signs out, and removes the saved sign-in and every saved gateway MCP key of the profile.
  - cause: Server with its own OAuth sign-in
    fix: Sign in from `/mcp`.
  - cause: "Server turned off in {{ site.claude_code }}"
    fix: >-
      `/mcp disable` and `disabledMcpjsonServers` can turn off a server, and `doctor` then fails and names the setting.
      Run `/mcp enable` with the server name, or remove the entry from `disabledMcpjsonServers`.
  - cause: Server failed at startup
    fix: >-
      A server can [fail during the first browser sign-in](https://code.claude.com/docs/en/mcp#failed-first-connections).
      Reconnect it from `/mcp` after you sign in.
  - cause: Missing servers
    fix: >-
      Run `kong-harnesses doctor --profile PROFILE_NAME --client claude-code` and `claude doctor`, and follow the fixes they print.
      Remove `--strict-mcp-config` from startup commands.
      Check `allowedMcpServers` and `deniedMcpServers` in every scope, including remote server-managed settings, which `doctor` doesn't read.
      For settings that block the gateway plugin, see [Before you build](/kong-harnesses/fleet-build-options/#before-you-build).
{% endtable %}

### Host apps

When you build with `--host-settings merge`, or a managed source sets `parentSettingsBehavior` to `merge`, start a session from each supported host app, such as the {{ site.claude_code }} extension for VS Code.
Run `/status`, `/mcp`, and a test prompt.
Terminal sessions and `doctor` don't read the settings that a host app passes.
For the Code tab in Claude Desktop, deploy the Desktop policy of the build, start a Code session, and sign in when the browser opens.
For details, see [Host settings](/kong-harnesses/fleet-build-options/#host-settings).

### WSL on Windows

When you don't use `--wsl inherit`, confirm that the Windows administrator sources leave out `wslInheritsWindowsSettings` or set it to `false`, as in [WSL on Windows](/kong-harnesses/fleet-build-options/#wsl-on-windows).

When you use `--wsl inherit`, check each WSL distribution:

{% table %}
columns:
  - title: Check
    key: check
  - title: How
    key: how
rows:
  - check: Settings source
    how: >-
      Start `claude` and run `/status`.
      Confirm the label for your Windows build, as in [Validate](#validate).
      A WSL-local policy in `/etc/claude-code` can show the same labels as a file build when [no Windows administrator document is present](https://code.claude.com/docs/en/managed-settings#present-admin-documents), so for a file build also check the [target paths](#check-the-build-output).
  - check: Usage
    how: "Send a test prompt, and find the WSL usage event in the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger)."
  - check: TLS error
    how: "Trust the private CA in WSL, and read the [`claude --debug`](https://code.claude.com/docs/en/network-config#verify-your-configuration) logs in `~/.claude/debug/`."
  - check: Helper exits with `126`
    how: "Turn on Windows interoperability in the distribution."
{% endtable %}

{:.warning}
> `doctor` and gateway MCP servers don't run in WSL.
