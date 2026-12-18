```ansi
Save all changed settings, or select paths such as permissions.deny. Choose a source with --from or at the terminal if the values conflict.

Usage:
  kong-harnesses profile pull [<name>] [<setting path> ...] [flags]

Examples:
  # Save a change to the model
  kong-harnesses profile pull <name> model
  # Save all changes from Claude Code
  kong-harnesses profile pull <name> --from claude-code
  # Save edits from the gateway route
  kong-harnesses profile pull <name> --from gateway

Flags:
      --claude-config-dir folder   the Claude Code folder to use
      --from string                pull from claude-code or gateway only
  -h, --help                       help for pull
  -p, --profile profile            the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}