```ansi
Usage:
  deck gateway apply [flags] [kong-state-files...]

Flags:
      --db-update-propagation-delay db_update_propagation   artificial delay (in seconds) that is injected between insert operations 
                                                            for related entities (usually for Cassandra deployments).
                                                            See db_update_propagation in kong.conf.
  -W, --errors-as-warnings string                           Treat the given comma-separated diagnostic codes as warnings.
  -h, --help[=true|false]                                   help for apply
      --include-plugin-definitions[=true|false]             allow deck to apply plugin definitions.
                                                            Plugin definitions work with Konnect and Gateway versions >= 3.15.
      --json-output[=true|false]                            generate command execution report in a JSON format
      --parallelism int                                     Maximum number of concurrent operations. (default 10)
      --silence-events[=true|false]                         disable printing events to stdout
      --skip-hash-for-basic-auth[=true|false]               do not sync hash for basic auth credentials.
                                                            This flag is only valid with Konnect.
  -E, --warnings-as-errors string                           Treat the given comma-separated diagnostic codes as errors.
  -w, --workspace string                                    Apply configuration to a specific workspace (Kong Enterprise only).
                                                            This takes precedence over _workspace fields in state files.

```
{:.no-copy-code}