```ansi
Set up coding harnesses here to get tokens from the relay.

Use a profile that relay import installed in this environment. These profiles
have no sign-in here. The relay on your computer supplies their tokens.

Usage:
  kong-harnesses relay activate <name> [flags]

Examples:
  # Set up Claude Code in this environment to get tokens for profile work from the relay
  kong-harnesses relay activate work
  # Show what activating profile work would change
  kong-harnesses relay activate work --dry-run

Flags:
      --approve-native-settings   approve in advance the native profile settings that apply lists
      --auto-approve              approve the list of coding harnesses in advance
      --claim-earlier-hooks       replace the earlier hooks that this command lists
      --dry-run                   show the changes without making them
  -h, --help                      help for activate
      --remove-unrecorded-rates   remove the files with gateway rates alone at a drop-in name of this tool that no record shows this tool wrote
      --skip-route-check          skip the checks of each coding harness's gateway route

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}