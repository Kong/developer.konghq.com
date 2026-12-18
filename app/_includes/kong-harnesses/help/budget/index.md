```ansi
Show your budgets, or refresh the numbers that the status bar shows.

Use budget show to see what you spent, what is left and when each budget
resets.

Usage:
  kong-harnesses budget [flags]
  kong-harnesses budget [command]

Examples:
  # Show the budgets of profile work
  kong-harnesses budget show --profile work
  # Refresh the budget numbers of profile work
  kong-harnesses budget refresh --profile work

Available Commands:
  refresh     Refresh the budget numbers of one profile
  show        Show what you spent, what is left and when each budget resets

Flags:
  -h, --help   help for budget

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import

Use "kong-harnesses budget [command] --help" for more information about a command.
```
{:.no-copy-code}