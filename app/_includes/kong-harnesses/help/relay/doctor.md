```ansi
Check the setup of a profile that a relay serves.

It works as the command of the same name does, on the profiles that relay
import installed. These profiles have no sign-in here: their tokens come from
relay on your computer.

Usage:
  kong-harnesses relay doctor [flags]

Examples:
  # Check the setup of profile work in this environment
  kong-harnesses relay doctor --profile work

Flags:
  -h, --help              help for doctor
      --inference         send one small model request through each client's route; the gateway bills it and can log it
      --model string      with --inference, the model that the client sends, when it picks one itself
  -o, --output format     output format: text (the default), json, or yaml
  -p, --profile profile   the installed profile to use; KONG_HARNESSES_PROFILE sets it too
      --report            print a JSON report to attach to a support ticket

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}