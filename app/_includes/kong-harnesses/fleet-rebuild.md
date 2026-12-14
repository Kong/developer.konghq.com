{% assign folder = include.folder | default: 'NEW_FOLDER' %}
{% assign policy = include.policy | default: "--policy 'POLICY_FILE'" %}
Run the rebuild on the computer where you made the earlier build, once for each policy group.
A policy group is a set of computers with the same platform, delivery, deployed build, and policy.

Set `PROFILE_NAME` to the `name` value in the record file of the build that your computers have now, and `RECORD_FILE` to that record file.
The steps use these placeholders:

{% table %}
columns:
  - title: Placeholder
    key: placeholder
  - title: Value
    key: value
rows:
  - placeholder: "`DELIVERY`"
    value: "The `delivery` value in the record file, `file` or `mdm`."
  - placeholder: "`POLICY_FILE`"
    value: "The policy that your computers get now. The tab for your platform names it."
  - placeholder: "`MCP_CONFIG_FILE`"
    value: "For an `exclusive` MCP build, the `managed-mcp.json` that your computers have now. The tab for your platform names it."
  - placeholder: "`DESKTOP_POLICY_FILE`"
    value: "The Claude Desktop policy that your computers get now."
{% endtable %}

1. If the profile signs in with an identity provider or a static key, sign in so that `fleet build` can read the model list of your gateway:

   ```sh
   kong-harnesses login --profile "$PROFILE_NAME"
   ```

   An `environment-key` profile reads its key from the environment and needs no `login`.

1. Rebuild with the command for your platform:

   {% capture fleet_rebuild_tabs %}
{% navtabs "fleet-rebuild" %}
{% navtab "macOS" %}

Check the following for your computers:

* `POLICY_FILE`: for an MDM build, use the MDM policy (`com.anthropic.claudecode.plist`), which a rebuild always needs.
  For a file build, use `/Library/Application Support/ClaudeCode/managed-settings.json` from a managed computer.
  If the computers don't have that file, use `--no-policy` in place of `--policy 'POLICY_FILE'`.
* `--executable`: the command passes `/usr/local/bin/kong-harnesses`, where the installer package installs kong-harnesses.
  If the earlier build used another `--executable` path, copy that argument with its quotes.
* `--mcp-config`: for an `exclusive` MCP build, use `/Library/Application Support/ClaudeCode/managed-mcp.json` from a managed computer for `MCP_CONFIG_FILE`.
  Add `--mcp-config 'MCP_CONFIG_FILE'` to the command, also when the earlier build didn't use `--mcp-config`.
* `--desktop-policy`: if the earlier build kept your Desktop settings, add `--desktop-policy 'DESKTOP_POLICY_FILE'`.

```sh
kong-harnesses fleet build \
  --profile "$PROFILE_NAME" \
  --platform macos \
  --delivery DELIVERY \
  --executable /usr/local/bin/kong-harnesses \
  {{ policy }} \
  --record "$RECORD_FILE" \
  {{ include.change }} \
  --output-dir {{ folder }}
```

{% endnavtab %}
{% navtab "Linux" %}

Linux builds use file delivery, so the command doesn't have a `--delivery` option.

Check the following for your computers:

* `POLICY_FILE`: use `/etc/claude-code/managed-settings.json` from a managed computer.
  If the computers don't have that file, use `--no-policy` in place of `--policy 'POLICY_FILE'`.
* `--executable`: the command passes `/usr/bin/kong-harnesses`, where the Linux packages install kong-harnesses.
  If the earlier build used another `--executable` path, copy that argument with its quotes.
* `--mcp-config`: for an `exclusive` MCP build, use `/etc/claude-code/managed-mcp.json` from a managed computer for `MCP_CONFIG_FILE`.
  Add `--mcp-config 'MCP_CONFIG_FILE'` to the command, also when the earlier build didn't use `--mcp-config`.
* `--desktop-policy`: if the earlier build kept your Desktop settings, add `--desktop-policy 'DESKTOP_POLICY_FILE'`.

```sh
kong-harnesses fleet build \
  --profile "$PROFILE_NAME" \
  --platform linux \
  --executable /usr/bin/kong-harnesses \
  {{ policy }} \
  --record "$RECORD_FILE" \
  {{ include.change }} \
  --output-dir {{ folder }}
```

{% endnavtab %}
{% navtab "Windows" %}

Replace `PROFILE_NAME`, `RECORD_FILE`{% if include.change contains 'NEW_MODEL_ID' %}, `NEW_MODEL_ID`{% endif %} and `{{ folder }}` in the command with your values.

Check the following for your computers:

* `POLICY_FILE`: for an MDM build, use the MDM policy (`Settings.json`), which a rebuild always needs.
  For a file build, use `C:\Program Files\ClaudeCode\managed-settings.json` from a managed computer.
  If the computers don't have that file, use `--no-policy` in place of `--policy 'POLICY_FILE'`.
* `--executable`: the command passes `C:\Program Files\Kong\kong-harnesses\kong-harnesses.exe`, where the MSI installer installs kong-harnesses.
  If the earlier build used another `--executable` path, copy that argument with its quotes.
* `--mcp-config`: for an `exclusive` MCP build, use `C:\Program Files\ClaudeCode\managed-mcp.json` from a managed computer for `MCP_CONFIG_FILE`.
  Add `--mcp-config 'MCP_CONFIG_FILE'` to the command, also when the earlier build didn't use `--mcp-config`.
* `--desktop-policy`: if the computers don't have a Claude Desktop machine policy, replace `--desktop-policy 'DESKTOP_POLICY_FILE'` with `--no-desktop-policy`.

```powershell
kong-harnesses fleet build `
  --profile PROFILE_NAME `
  --platform windows `
  --delivery DELIVERY `
  --executable 'C:\Program Files\Kong\kong-harnesses\kong-harnesses.exe' `
  {{ policy }} `
  --desktop-policy 'DESKTOP_POLICY_FILE' `
  --record 'RECORD_FILE' `
  {{ include.change | replace: '$NEW_MODEL_ID', 'NEW_MODEL_ID' }} `
  --output-dir {{ folder }}
```

{% endnavtab %}
{% endnavtabs %}
   {% endcapture %}
   {{ fleet_rebuild_tabs | indent }}

1. Note the build ID and the path of the new record file that `fleet build` prints.
   The command writes the build to `{{ folder }}`.
1. Check the new build with [`kong-harnesses fleet check {{ folder }}`](/kong-harnesses/fleet/check/).

If the earlier build set `--claude-code-minimum` or `--claude-code-maximum`, pass each bound again, or pass `--claude-code-any-version` to take them out.
A Windows build always needs a minimum.
If the build refuses to run, it names the flag to add.
The earlier build can have used options that you keep, such as `--mcp-servers`, `--mcp-url`, `--host-settings`, or `--wsl`.
Add the flag from the error to the command, and run it again with a new or empty `{{ folder }}`.
