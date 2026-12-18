```ansi
Compare Claude Code settings with the profile and gateway settings with recent fleet builds.

Usage:
  kong-harnesses profile diff [<name>] [flags]

Examples:
  # Show changes to Claude Code and gateway settings
  kong-harnesses profile diff <name>

Flags:
      --claude-config-dir folder   the Claude Code folder to use
  -h, --help                       help for diff
  -p, --profile profile            the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}