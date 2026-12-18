```ansi
Sign gateway settings with an Ed25519 private key.

A folder or file input is signed in place. Use - as the input to read stdin.
Use --output <file> to write the signed result to a separate file, which must
be a regular file outside a fleet build folder. An --output that names the
input signs it in place, with the build folder's lock.
Use --output - to write the result to stdout. Without --output, stdin input
also writes to stdout.

Usage:
  kong-harnesses fleet sign <folder|file|-> [flags]

Examples:
  # Sign the gateway settings in a build folder
  kong-harnesses fleet sign fleet --private-key policy.key
  # Sign gateway settings from stdin and write the result to stdout
  kong-harnesses fleet sign - --private-key policy.key
  # Sign a file and write the result to a separate file
  kong-harnesses fleet sign body.json --private-key key.pem --output signed.json

Flags:
  -h, --help               help for sign
      --output file        write the result to this file, or - for stdout
      --private-key file   Ed25519 PKCS#8 private key PEM file

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}