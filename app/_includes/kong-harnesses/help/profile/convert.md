```ansi
Convert a legacy Claude Code profile to schema 22. Review the effects the command lists before you import the result.

Usage:
  kong-harnesses profile convert <name> [flags]

Examples:
  # Write the native profile to a new file
  kong-harnesses profile convert work --output <file>

Flags:
  -h, --help            help for convert
      --output string   write the profile to a new file

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}