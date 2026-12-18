```ansi
Usage:
  deck gateway validate [flags] [kong-state-files...]

Flags:
      --config-chunk-size int                Konnect only. Maximum size in MB of one configuration validation request.
                                             Slower networks may benefit from a smaller size. (default 5)
  -W, --errors-as-warnings string            Treat the given comma-separated diagnostic codes as warnings.
  -h, --help[=true|false]                    help for validate
      --konnect-compatibility[=true|false]   validate that the state file(s) are ready to be deployed to Konnect
      --online-entities-list strings         indicate the list of entities that should be validated online validation.
      --parallelism int                      Maximum number of concurrent requests to Kong. (default 10)
      --rbac-resources-only[=true|false]     indicate that the state file(s) contains RBAC resources only (Kong Enterprise only).
  -E, --warnings-as-errors string            Treat the given comma-separated diagnostic codes as errors.
  -w, --workspace string                     validate configuration of a specific workspace (Kong Enterprise only).
                                             This takes precedence over _workspace fields in state files.

```
{:.no-copy-code}