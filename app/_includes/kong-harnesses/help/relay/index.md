```ansi
Pass short-lived access tokens of a profile from this computer into a
container or an SSH session, where you run a coding harness.

relay runs the command after --, with no shell, and talks to relay serve at
its other end. Use the command that you already use to reach that place, such
as ssh <host>, docker exec -i <container>, or kubectl exec -i <pod> --. The
sign-in stays on this computer. The other side gets one access token at a
time, and only while relay runs.

Start relay only into a place that you trust with a working access token.
When relay stops, no new token goes there, but a token already given keeps
working until it expires.

Usage:
  kong-harnesses relay --profile <name> -- <command> kong-harnesses relay serve --profile <name> [flags]
  kong-harnesses relay [command]

Examples:
  # Relay tokens for profile work over SSH
  kong-harnesses relay --profile work -- ssh host kong-harnesses relay serve --profile work
  # Relay tokens for profile work into a Docker container
  kong-harnesses relay --profile work -- docker exec -i box kong-harnesses relay serve --profile work

Available Commands:
  activate    Set up coding harnesses here to get tokens from the relay
  cleanup     Remove settings owned by profiles that a relay serves
  delete      Remove a profile that a relay serves
  doctor      Check the setup of a profile that a relay serves
  import      Install a profile that a relay serves into this environment
  status      Show whether a relay serves a profile here, and the coding harness setup

Flags:
  -h, --help              help for relay
      --no-browser        print the sign-in URL instead of opening a browser, when the profile has no sign-in yet; open the URL on this computer
  -p, --profile profile   the installed profile to use; KONG_HARNESSES_PROFILE sets it too

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import

Use "kong-harnesses relay [command] --help" for more information about a command.
```
{:.no-copy-code}