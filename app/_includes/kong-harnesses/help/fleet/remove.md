```ansi
Show how to remove a fleet build from every managed computer: which files to
delete, and what remains of the Claude Code and Desktop policies.

Usage:
  kong-harnesses fleet remove [flags]

Examples:
  # Show which files to delete to remove a file build, from the Record file that fleet build printed
  kong-harnesses fleet remove --record <record-file>
  # Also remove an MDM build from the policy that the computers get now
  kong-harnesses fleet remove --record <record-file> --policy Settings.json --output-dir removed

Flags:
      --desktop-delivery string   Windows Desktop policy delivery: mdm or registry
      --desktop-policy file       current Claude Desktop policy file
  -h, --help                      help for remove
      --mcp-config file           managed-mcp.json file that the computers have now
      --output-dir folder         folder for the policy files that remain
      --policy file               MDM policy file that the computers get now
      --record file               record file of the build

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}