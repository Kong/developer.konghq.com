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
  ai-gateway: '2.2'

tags:
  - ai
  - anthropic

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Plan a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/fleet-build-options/
  - text: Change a {{ site.claude_code }} fleet
    url: /kong-harnesses/change-a-claude-code-fleet/
  - text: Remove a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/remove-a-claude-code-fleet-build/
  - text: Sign in to {{ site.claude_code }} with kong-harnesses
    url: /kong-harnesses/sign-in/claude-code/
  - text: "{{ site.claude_code }} managed settings"
    url: https://code.claude.com/docs/en/managed-settings
---

A fleet build locks an organization's macOS, Linux, and Windows computers to {{ site.ai_gateway }} with [{{ site.claude_code }} managed settings](https://code.claude.com/docs/en/managed-settings), which developers can't override.
You build it once for each group of computers and deploy it with your MDM tool or configuration management.
Developers don't import a profile: they sign in through the browser on first use.
With a static-key profile, each developer first runs `kong-harnesses login --profile work` and pastes their key.

## Prerequisites

* A build computer with kong-harnesses: macOS, Windows 11, or a Linux desktop session with Secret Service (not WSL, a container, or SSH).
* A profile with an HTTPS gateway URL that signs in through an [OIDC](/ai-gateway/openid-connect/) identity provider, as on this page, or with a static key, as [Create a profile for your developers](/kong-harnesses/profiles-for-administrators/) describes, named `work` here.
  `fleet build` refuses `http://` origins, Claude subscription profiles, and a gateway on the host of a Claude provider, such as a Bedrock runtime host.
* For the Anthropic API provider, a sign-in with [`kong-harnesses login --profile work`](/kong-harnesses/login/), because `fleet build` reads the gateway's model list.
* Administrator access to one test computer for each platform and policy group.
* Access to the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger), with the [required role](/ai-cost-management/analytics-and-debugging/#how-the-views-relate).

## Build the managed settings

1. Make the choices in [Plan a {{ site.claude_code }} fleet build](/kong-harnesses/fleet-build-options/), and remove all secrets from the `--policy` and `--mcp-config` files.
1. Run [`fleet build`](/kong-harnesses/fleet/build/) once for each group, into a new or empty folder.
   You can build for every platform from one computer.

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
   Replace `DESKTOP_POLICY_FILE` with the current Claude Desktop machine policy, or the flag with `--no-desktop-policy`.

   ```powershell
   kong-harnesses fleet build --profile work --platform windows --delivery DELIVERY --executable 'C:\Program Files\Kong\kong-harnesses\kong-harnesses.exe' --policy 'POLICY_FILE' --desktop-policy 'DESKTOP_POLICY_FILE' --claude-code-minimum 2.1.285 --mcp-servers MCP_MODE --output-dir fleet-windows-GROUP
   ```

   {% endnavtab %}
   {% endnavtabs %}

   Replace `POLICY_FILE` with the current policy, or the flag with `--no-policy`.
   Replace `MCP_MODE` with `exclusive`, `allowlist`, or `any` and the flags it needs, and `GROUP` with a name without spaces.
1. Check the build folder with [`kong-harnesses fleet check`](/kong-harnesses/fleet/check/), for example `kong-harnesses fleet check fleet-macos-GROUP`.
1. Review the policy changes that `fleet build` printed.
   When it writes a model picker, it replaces the whole `modelPicker` of your policy, `replaceBuiltInOptions` included.
1. Note the build ID that `fleet build` prints, and keep the build record, `kong-harnesses-fleet-*.json` in the output folder, with your policy: [Change a fleet](/kong-harnesses/change-a-claude-code-fleet/) and `fleet remove` need it.

## Check the build output

`fleet build` prints the files, the policy changes, the build ID, and the install command.
The files to install are under `root/`, for these target paths:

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

kong-harnesses uses the machine-wide profile only when administrators alone can change the file and its parent folders.

## Deploy to managed computers

Deploy to one test computer for each platform and policy group, and roll out to the group after [Validate](#validate) passes.

1. Install {{ site.claude_code }} `2.1.285` or later on each computer with the [native installer](https://code.claude.com/docs/en/setup), run as each developer.
   Earlier versions don't enforce `allowedProviders`.
1. Install kong-harnesses system-wide at the `--executable` path, and your private gateway CA in the system trust store and, with `--wsl inherit`, in each WSL distribution.
1. Install the build for your platform.
   The install command checks the target paths first.
   If it prints `Not installed:` or `could not be written in full`, fix the cause that it names and run it again.
   Delete only a file or link at the exact path of a build file, never a system folder.

{% navtabs "fleet-build" %}
{% navtab "macOS" %}

1. Copy the output folder to a Mac with `ditto` or `rsync -a`, and run the `pkgbuild` command that `fleet build` printed.
   Set `PACKAGE_IDENTIFIER` to a reverse DNS name that stays the same for the group, and `PACKAGE_VERSION` to a new version for each build.
1. If your MDM requires a signed package, sign it with your Developer ID Installer certificate:

   ```sh
   productbuild --sign 'INSTALLER_IDENTITY' --package kong-harnesses-fleet.pkg kong-harnesses-fleet-signed.pkg
   ```

1. Deploy the package through MDM.
   In Microsoft Intune, add it as a [macOS app (PKG)](https://learn.microsoft.com/en-us/intune/app-management/deployment/add-unmanaged-pkg-macos), not as a line-of-business app, which Intune may not detect without an `.app` bundle in `/Applications`.
1. For an MDM build, upload `mdm/com.anthropic.claudecode.plist` as Custom Settings for `com.anthropic.claudecode`, which replaces the existing policy.
1. Deploy `mdm/com.anthropic.claudefordesktop.mobileconfig` at system scope.

Don't install kong-harnesses with Homebrew on managed Macs.

{% endnavtab %}
{% navtab "Linux" %}

1. Install the `acl` package on each computer.
1. Copy `root/` to the computer, and inside it run the `sudo sh -c` command that `fleet build` printed.

{% endnavtab %}
{% navtab "Windows" %}

1. Confirm that only `Administrators`, `SYSTEM`, `TrustedInstaller`, or `CREATOR OWNER` can modify files in `C:\Program Files`.
1. Copy `root/` to the computer, and inside it run the printed command from an elevated Windows PowerShell.
   It resets the explicit ACLs of each path it writes, such as `C:\Program Files\ClaudeCode`.
1. For an MDM build, set the `REG_SZ` value `Settings` under `HKLM\SOFTWARE\Policies\ClaudeCode` to the JSON in `mdm/Settings.json`, which replaces the existing value.
1. Deploy `claude-desktop.reg` under `HKLM\SOFTWARE\Policies\Claude` with your MDM tool or Group Policy.

{% endnavtab %}
{% endnavtabs %}

To move computers from a file build to an MDM build, unassign the old package, apply the MDM policy, wait until `/status` shows the MDM label from [Validate](#validate), then delete the old `managed-settings.d/kong-harnesses.json`.

## Validate

On each test computer, as a developer without a saved kong-harnesses sign-in:

1. If you built with `allowlist` or `any` and the profile has gateway MCP servers, run [`kong-harnesses profile apply work --client claude-code`](/kong-harnesses/profile/apply/).
1. Run [`kong-harnesses doctor --profile work --client claude-code`](/kong-harnesses/doctor/), and confirm that it reports your organization's managed settings with the build ID.
1. Start `claude`, and sign in when the browser opens.
1. Run `/status`, and confirm the `Enterprise managed settings` label for your build, as in the following table.
1. Send a prompt, and find its event in the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger) under the test user's subject, such as `principal/UUID` or `oidc/CLAIM_VALUE`.
1. If the profile has gateway MCP servers, run `/mcp` and confirm that every server connects.
1. If you use `--wsl inherit` or `--host-settings merge`, also test in WSL or each host app, as [WSL and host apps](#wsl-and-host-apps) describes.

{% navtabs "fleet-build" %}
{% navtab "macOS" %}

{% table %}
columns:
  - title: File build
    key: file
  - title: MDM build
    key: managed
rows:
  - file: "`(drop-ins)` or `(file + drop-ins)`"
    managed: "`(plist)`, or a `, merged` list that starts with `plist`"
{% endtable %}

{% endnavtab %}
{% navtab "Linux" %}

{% table %}
columns:
  - title: File build
    key: file
  - title: MDM build
    key: managed
rows:
  - file: "`(drop-ins)` or `(file + drop-ins)`"
    managed: Not supported
{% endtable %}

{% endnavtab %}
{% navtab "Windows" %}

{% table %}
columns:
  - title: File build
    key: file
  - title: MDM build
    key: managed
rows:
  - file: "`(drop-ins)` or `(file + drop-ins)`"
    managed: "`(HKLM)`, or a `, merged` list that starts with `HKLM`"
{% endtable %}

{% endnavtab %}
{% endnavtabs %}

## Troubleshoot a failed rollout

### Status labels

When `/status` shows another label, check its `Skipped sources` line, and run `claude doctor` for the [fields that {{ site.claude_code }} dropped](https://code.claude.com/docs/en/managed-settings#find-entries-claude-code-dropped).

{% table %}
columns:
  - title: Observed label
    key: label
  - title: Cause and fix
    key: fix
rows:
  - label: "No `Enterprise managed settings` label, or only `(file)` or `(HKCU)`"
    fix: "The build didn't reach the computer. Check the [target paths](#check-the-build-output), and deploy again."
  - label: "`(drop-ins)` or `(file + drop-ins)` on an MDM build"
    fix: "The MDM policy didn't reach the computer, or sets only `managedSourcesBehavior` or `wslInheritsWindowsSettings`. Deploy it again."
  - label: "`(plist)` or `(HKLM)` first on a file build"
    fix: "An MDM policy outranks the file build. Build again with `--delivery mdm`."
  - label: "`(remote)` first"
    fix: "Server-managed settings outrank the build, for up to 24 hours from cache. Remove the credentials in [Check your existing policy](/kong-harnesses/fleet-build-options/#check-your-existing-policy)."
  - label: "`(helper)`"
    fix: "On a build without a [gateway settings route](/kong-harnesses/gateway-settings-route/), remove `policyHelper` and `policyHelpers` from every managed source."
  - label: "`(parent process)`"
    fix: "Only a host app's settings loaded. Start `claude` from a terminal, then deploy again."
{% endtable %}

### Gateway MCP connections

{% table %}
columns:
  - title: Cause
    key: cause
  - title: What to do
    key: fix
rows:
  - cause: Key server without a saved key
    fix: "Run `kong-harnesses login --profile work` to save each key."
  - cause: Rejected key
    fix: "Run [`kong-harnesses logout --profile work`](/kong-harnesses/logout/), which removes every saved key of the profile, then `login` with all keys at hand."
  - cause: Server with its own OAuth sign-in, or failed at startup
    fix: "Sign in or reconnect from `/mcp`."
  - cause: "Server turned off in {{ site.claude_code }}"
    fix: "Run `/mcp enable` with the server name, or remove it from `disabledMcpjsonServers`."
  - cause: Missing servers
    fix: "Follow the fixes of `kong-harnesses doctor` and `claude doctor`, remove `--strict-mcp-config` from startup commands, and check `allowedMcpServers` and `deniedMcpServers` in every scope. See [Before you build](/kong-harnesses/fleet-build-options/#before-you-build)."
{% endtable %}

### WSL and host apps

With `--host-settings merge` or `parentSettingsBehavior: "merge"`, start a session from each supported host app, such as the VS Code extension, and run `/status`, `/mcp`, and a prompt.
Terminal sessions and `doctor` don't read the settings that a host app passes.
For the Code tab in Claude Desktop, deploy the Desktop policy, start a Code session, and sign in.

With `--wsl inherit`, run `/status` and a prompt in each WSL distribution.
A policy in `/etc/claude-code` inside WSL shows a file build's label even when the Windows build never arrived, so for a file build also check the [target paths](#check-the-build-output).
A TLS error means that the private CA isn't trusted there, and a helper exit code `126` means that Windows interoperability is off.
`doctor` and gateway MCP servers don't run in WSL.
Without `--wsl inherit`, Windows administrator sources must leave out `wslInheritsWindowsSettings` or set it to `false`.
