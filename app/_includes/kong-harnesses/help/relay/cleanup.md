```ansi
Remove settings owned by profiles that a relay serves.

It works as the command of the same name does, on the profiles that relay
import installed. These profiles have no sign-in here: their tokens come from
relay on your computer.

Usage:
  kong-harnesses relay cleanup [flags]

Examples:
  # Show which settings cleanup would remove for profile work
  kong-harnesses relay cleanup --profile work --dry-run
  # Remove the settings for profile work
  kong-harnesses relay cleanup --profile work

Flags:
      --claim-earlier-hooks       remove the hooks that an earlier release wrote, which cleanup lists
      --dry-run                   show the changes without making them
  -h, --help                      help for cleanup
      --profile string            remove only the settings owned by this profile
      --remove-unrecorded-rates   remove the files with gateway rates alone at a drop-in name of this tool that no record shows this tool wrote

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}