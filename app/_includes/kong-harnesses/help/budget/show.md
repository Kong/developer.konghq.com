```ansi
Show what you spent, what is left and when each budget resets.

The command reads the budget numbers saved on this computer. If they are old,
it asks the gateway once first, with your saved access token. It never signs
you in or renews the token. If the gateway does not answer, it shows the last
numbers and says why they are out of date.

Usage:
  kong-harnesses budget show [flags]

Examples:
  # Show the budgets of profile work
  kong-harnesses budget show --profile work
  # Print them as JSON for a script
  kong-harnesses budget show --profile work --json

Flags:
  -h, --help              help for show
      --json              print the budgets as one JSON object
  -p, --profile profile   the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```