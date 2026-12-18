```ansi
Remove a profile that a relay serves.

It works as the command of the same name does, on the profiles that relay
import installed. These profiles have no sign-in here: their tokens come from
relay on your computer.

Usage:
  kong-harnesses relay delete <name> [flags]

Examples:
  # Remove profile work from the relay store in this environment
  kong-harnesses relay delete work

Flags:
      --auto-approve   delete the profile without asking you to type its name
  -h, --help           help for delete

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}