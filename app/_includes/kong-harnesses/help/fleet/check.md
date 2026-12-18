```ansi
Check the Claude Code and Desktop policies in a fleet build, or check a gateway settings file.

Usage:
  kong-harnesses fleet check <folder|file> [flags]

Examples:
  # Check the machine and gateway settings
  kong-harnesses fleet check fleet
  # Check a standalone gateway settings file
  kong-harnesses fleet check gateway-settings.json

Flags:
      --claude-code-version version   Claude Code version to check
  -h, --help                          help for check
      --machine-profile file          native machine profile file for a standalone gateway settings file

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}