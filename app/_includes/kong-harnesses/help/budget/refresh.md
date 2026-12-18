```ansi
Refresh the budget numbers that the status bar shows.

The command asks the gateway for your budgets with your saved access token,
and saves the answer next to the profile. It never signs in, renews the
token, or asks questions. Without a valid saved token, it saves nothing.

The status bar runs this command in the background and shows the numbers it
saved last time, so the command always exits with success, even when the
refresh fails.

Usage:
  kong-harnesses budget refresh [flags]

Examples:
  # Refresh the budget numbers of profile work
  kong-harnesses budget refresh --profile work

Flags:
  -h, --help              help for refresh
  -p, --profile profile   the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}