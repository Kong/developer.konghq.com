```ansi
Build the settings that an administrator installs on every managed computer,
or find out how to remove them again.

Usage:
  kong-harnesses fleet [flags]
  kong-harnesses fleet [command]

Examples:
  # Build the managed settings for work without a base policy
  kong-harnesses fleet build --profile work --no-policy --output-dir fleet

Available Commands:
  build       Build the managed settings and files for one profile
  check       Check a fleet build or a gateway settings file
  keygen      Generate an Ed25519 key pair for signing gateway policies
  migrate     Show how to move fleet policy options to a profile
  remove      Show how to remove a fleet build from the managed computers
  sign        Sign gateway settings with an Ed25519 private key

Flags:
  -h, --help   help for fleet

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import

Use "kong-harnesses fleet [command] --help" for more information about a command.
```
{:.no-copy-code}