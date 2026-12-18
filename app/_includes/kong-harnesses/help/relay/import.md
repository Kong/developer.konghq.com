```ansi
Install a profile that a relay serves into this environment.

It works as the command of the same name does, on the profiles that relay
import installed. These profiles have no sign-in here: their tokens come from
relay on your computer.

Usage:
  kong-harnesses relay import <source> [flags]

Examples:
  # Install a profile that a relay serves from a file
  kong-harnesses relay import work.json
  # Install a profile from a URL, without typing its name
  kong-harnesses relay import <profile-url> --auto-approve

Flags:
      --auto-approve   install the profile without asking you to type its name
  -h, --help           help for import

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}