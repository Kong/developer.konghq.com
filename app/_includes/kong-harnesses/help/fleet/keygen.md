```ansi
Generate an Ed25519 PKCS#8 private key and SPKI public key PEM pair.
Add the public key to the profile with profile edit --gateway-settings-public-key-file.
Keep the private key for fleet sign --private-key.

Usage:
  kong-harnesses fleet keygen [flags]

Examples:
  # Generate a new Ed25519 private and public key pair for signing gateway policies
  kong-harnesses fleet keygen --private-key policy.key --public-key policy.pub

Flags:
  -h, --help               help for keygen
      --private-key file   new file for the Ed25519 PKCS#8 private key PEM (mode 0600)
      --public-key file    new file for the Ed25519 SPKI public key PEM

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}