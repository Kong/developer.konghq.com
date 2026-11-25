```ansi
Usage:
  deck gateway sync [flags] [kong-state-files...]

Flags:
      --consumer-group-policy-overrides[=true|false]        allow deck to sync consumer-group policy overrides.
                                                            This allows policy overrides to work with Kong GW versions >= 3.4
                                                            Warning: do not mix with consumer-group scoped plugins
      --db-update-propagation-delay db_update_propagation   artificial delay (in seconds) that is injected between insert operations 
                                                            for related entities (usually for Cassandra deployments).
                                                            See db_update_propagation in kong.conf.
  -W, --errors-as-warnings string                           Treat the given comma-separated diagnostic codes as warnings.
  -h, --help[=true|false]                                   help for sync
      --include-plugin-definitions[=true|false]             allow deck to sync plugin definitions.
                                                            Plugin definitions work with Konnect and Gateway versions >= 3.15.
      --json-output[=true|false]                            generate command execution report in a JSON format
      --no-mask-deck-env-vars-value[=true|false]            do not mask DECK_ environment variable values at diff output.
      --parallelism int                                     Maximum number of concurrent operations. (default 10)
      --rbac-resources-only[=true|false]                    diff only the RBAC resources (Kong Enterprise only).
      --select-tag strings                                  only entities matching tags specified via this flag are synced.
                                                            When this setting has multiple tag values, entities must match every tag.
                                                            All entities in the state file will get the select-tags assigned if not present already.
      --silence-events[=true|false]                         disable printing events to stdout
      --skip-ca-certificates[=true|false]                   do not sync CA certificates.
      --skip-consumers[=true|false]                         do not sync consumers, consumer-groups or any plugins associated with them.
      --skip-consumers-with-consumer-groups[=true|false]    do not show the association between consumer and consumer-group.
                                                            If set to true, deck skips listing consumers with consumer-groups,
                                                            thus gaining some performance with large configs.
                                                            Usage of this flag without apt select-tags and default-lookup-tags can be problematic.
      --skip-hash-for-basic-auth[=true|false]               do not sync hash for basic auth credentials.
                                                            This flag is only valid with Konnect.
  -E, --warnings-as-errors string                           Treat the given comma-separated diagnostic codes as errors.
  -w, --workspace string                                    Sync configuration to a specific workspace (Kong Enterprise only).
                                                            This takes precedence over _workspace fields in state files.
      --yes[=true|false]                                    assume yes to prompts and run non-interactively.

```
{:.no-copy-code}