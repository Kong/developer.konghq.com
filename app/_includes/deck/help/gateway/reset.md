```ansi
Usage:
  deck gateway reset [flags]

Flags:
      --all-workspaces[=true|false]                reset configuration of all workspaces (Kong Enterprise only).
  -f, --force[=true|false]                         Skip interactive confirmation prompt before reset.
  -h, --help[=true|false]                          help for reset
      --json-output[=true|false]                   generate command execution report in a JSON format
      --no-mask-deck-env-vars-value[=true|false]   do not mask DECK_ environment variable values at diff output.
      --rbac-resources-only[=true|false]           reset only the RBAC resources (Kong Enterprise only).
      --select-tag strings                         only entities matching tags specified via this flag are deleted.
                                                   When this setting has multiple tag values, entities must match every tag.
      --skip-ca-certificates[=true|false]          do not reset CA certificates.
      --skip-consumers[=true|false]                do not reset consumers, consumer-groups or any plugins associated with consumers.
      --skip-plugin-definitions[=true|false]       do not reset plugin definitions.
  -w, --workspace string                           reset configuration of a specific workspace(Kong Enterprise only).

```
{:.no-copy-code}