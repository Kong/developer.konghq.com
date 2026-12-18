```ansi
Show how to move the policy options from a 0.23.x fleet build to a profile.
Pass the original options after -- to see the steps with your values.

The build in the steps leaves out the options a build with a gateway route
refuses, and each step says what replaces them.

This command shows instructions. It makes no changes.

Usage:
  kong-harnesses fleet migrate [-- <old build options>] [flags]

Examples:
  # Show how to move a policy route to the profile
  kong-harnesses fleet migrate -- --policy-route /claude-policy

Flags:
  -h, --help   help for migrate

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}