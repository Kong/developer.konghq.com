```ansi
Manage connection profiles and the coding harnesses that use them.

Usage:
  kong-harnesses profile [flags]
  kong-harnesses profile [command]

Aliases:
  profile, profiles

Examples:
  # List the installed profiles
  kong-harnesses profile list
  # Install a profile from a URL your admin gave you
  kong-harnesses profile import <profile-url>

Available Commands:
  apply           Apply a profile to the installed coding harnesses and set it as the default
  cleanup         Remove the settings that kong-harnesses added
  convert         Convert a legacy profile to the native format
  create          Create a profile from your identity provider's details
  default         Choose the default profile
  delete          Delete an installed profile from this computer
  diff            Show changes to client and gateway settings
  edit            Change a saved profile
  get             Show the settings of an installed profile
  import          Install a profile from a file or HTTPS URL
  import-settings Merge a settings file into a native profile
  list            List installed profiles
  pull            Save changes from a client or the gateway in a native profile

Flags:
  -h, --help   help for profile

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import

Use "kong-harnesses profile [command] --help" for more information about a command.
```
{:.no-copy-code}