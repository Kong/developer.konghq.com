```ansi
Build the Claude Code and Claude Desktop policies for one fleet profile.
Stop if the gateway has edits this build would overwrite.

Usage:
  kong-harnesses fleet build [flags]

Examples:
  # Build the managed settings for profile work for macOS computers with no managed-settings.json
  kong-harnesses fleet build --profile work --platform macos --no-policy --executable /usr/local/bin/kong-harnesses --output-dir fleet
  # Add them to your organization's MDM policy for Windows computers
  kong-harnesses fleet build --profile work --platform windows --delivery mdm --policy Settings.json --desktop-policy claude-desktop.reg --claude-code-minimum 2.1.285 --executable "C:\Program Files\Kong\kong-harnesses\kong-harnesses.exe" --output-dir fleet
  # Build a profile that sets gateway_settings.route
  kong-harnesses fleet build --profile work --platform macos --delivery mdm --executable /usr/local/bin/kong-harnesses --output-dir fleet

Flags:
      --claude-code-any-version       take out the Claude Code bounds the build in --record set and that this build does not set again; beside --claude-code-minimum it takes out only the ceiling, beside --claude-code-maximum only the floor
      --claude-code-maximum version   newest Claude Code version the computers may run
      --claude-code-minimum version   oldest Claude Code version the computers may run
      --delivery file                 how the policy reaches the computers: file or mdm (default file)
      --desktop-policy file           current Claude Desktop policy file to include, required for Windows unless --no-desktop-policy is set
      --executable path               path of kong-harnesses on each managed computer
      --gateway-mcp-only              take each entry of the allowlist the build in --record wrote out of it, unless this build lists it again with --mcp-url or --mcp-command or the profile still has it as a gateway MCP server
  -h, --help                          help for build
      --host-settings ignore          what Claude Code does with the settings that apps such as Claude Desktop pass to it: merge keeps the ones that limit Claude, or ignore (default ignore)
      --inference                     send one model request after HTTP 404 from the model list. This can incur a charge
      --mcp-command array             command of a stdio MCP server developers may add, as a JSON array; repeat for each
      --mcp-config file               your organization's own managed-mcp.json file, for --mcp-servers exclusive
      --mcp-servers allowlist         which MCP servers developers may add: allowlist, any or exclusive (default allowlist)
      --mcp-url pattern               URL pattern of a remote MCP server developers may add; repeat for each
      --model id                      model id, or <family>=<id> when the id does not name a Claude family; repeat for each family
      --no-desktop-policy             the Windows computers have no Claude Desktop machine policy
      --no-policy                     the computers have no Claude Code policy of your own for the build to keep: with --delivery file, no managed-settings.json, also when they have files in managed-settings.d; with --delivery mdm, no Claude Code MDM policy of your own
      --output-dir folder             folder to write the build to
      --overwrite-gateway-edits       build even if it would replace edits on the gateway
      --platform platform             platform of the managed computers: macos, linux or windows (default this computer's platform)
      --policy file                   the Claude Code policy file the computers get now: their managed-settings.json for --delivery file, which needs it or --no-policy, or the MDM policy for --delivery mdm
  -p, --profile profile               the installed profile to use; KONG_HARNESSES_PROFILE sets it too
      --profile-models                give each family without a --model the profile's model again after the build in --record replaced it
      --record file                   record file of the build the computers have now, whose settings this build takes out
      --since file                    previous build report file for the change comparison
      --wsl ignore                    whether Claude Code in WSL on Windows computers uses these settings: inherit or ignore (default ignore)

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}