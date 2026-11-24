```ansi
Show the sign-in of a profile and the agent CLIs set up to use it. For
each agent CLI that looks ready, status names how to check its gateway
route. It sends no request to a model route, because one can cost money:
only doctor --inference shows that the gateway routes an agent CLI, so status
names that command, or the step that must come first. It never prompts or
opens a browser for the sign-in.

Without --profile or KONG_HARNESSES_PROFILE, status lists every installed
profile, its sign-in and the agent CLIs that use it, without using the
network. Without --client, it shows every agent CLI that the profile
lists, one block for each.

When the client may apply none of the settings file that holds the setup,
the next action is to run doctor, which names the setting.

Usage:
  kong-harnesses status [flags]

Examples:
  # Show every installed profile, its sign-in and the agent CLIs that use it
  kong-harnesses status
  # Show profile work as JSON
  kong-harnesses status --profile work -o json

Flags:
      --claude-config-dir folder   the Claude Code folder to use
  -h, --help                       help for status
  -o, --output format              output format: text (the default), json, or yaml
  -p, --profile profile            the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one agent client to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}