```ansi
Sign out of a profile.

Without --profile or KONG_HARNESSES_PROFILE, logout uses the only installed
profile, or the default profile if there are several.

To confirm, you type the profile name. This needs a terminal. --auto-approve
confirms in advance and prints the confirmation to stderr.

Usage:
  kong-harnesses logout [flags]

Examples:
  # Sign out of profile work and remove its saved sign-in
  kong-harnesses logout --profile work

Flags:
      --auto-approve               sign out without asking you to type the profile name
      --claude-config-dir folder   the Claude Code folder to use
  -h, --help                       help for logout
  -p, --profile profile            the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}