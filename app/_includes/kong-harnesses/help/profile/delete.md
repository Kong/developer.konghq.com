```ansi
Delete an installed profile from this computer.

This deletes only the saved profile. It does not sign you out and does not
change coding harness settings. So it refuses while you are still signed in
to the profile, because logout needs the profile to end the sign-in. It also
refuses while a coding harness still uses the profile, and names that coding
harness. First run logout for the profile and, for each coding harness it
names, kong-harnesses --client <client> profile cleanup, then delete the
profile.

To confirm, you type the profile name. This needs a terminal. --auto-approve
confirms in advance and prints the confirmation to stderr.

Usage:
  kong-harnesses profile delete <name> [flags]

Aliases:
  delete, d, del, rm, D, DEL, RM

Examples:
  # Delete profile work from this computer
  kong-harnesses profile delete work

Flags:
      --auto-approve               delete the profile without asking you to type its name
      --claude-config-dir folder   the Claude Code folder to use
  -h, --help                       help for delete

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}