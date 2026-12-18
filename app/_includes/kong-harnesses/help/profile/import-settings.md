```ansi
Merge a Claude Code settings file into a native profile. The profile keeps its values, and arrays combine. Confirm the result at a terminal.

Usage:
  kong-harnesses profile import-settings <name> [flags]

Examples:
  # Merge a settings file into the work profile
  kong-harnesses profile import-settings work --file <path>

Flags:
      --file string   read Claude Code settings from this file
  -h, --help          help for import-settings

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}