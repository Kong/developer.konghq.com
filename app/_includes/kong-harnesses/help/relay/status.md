```ansi
Show whether a relay serves a profile here, and the coding harness setup.

It works as the command of the same name does, on the profiles that relay
import installed. These profiles have no sign-in here: their tokens come from
relay on your computer.

Usage:
  kong-harnesses relay status [flags]

Examples:
  # Show whether a relay serves each profile in this environment
  kong-harnesses relay status
  # Show profile work as JSON
  kong-harnesses relay status --profile work -o json

Flags:
  -h, --help              help for status
  -o, --output format     output format: text (the default), json, or yaml
  -p, --profile profile   the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}