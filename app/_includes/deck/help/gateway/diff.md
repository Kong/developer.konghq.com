```ansi
Usage:
  deck gateway diff [flags] [kong-state-files...]

Flags:
      --consumer-group-policy-overrides[=true|false]       allow deck to diff consumer-group policy overrides.
                                                           This allows policy overrides to work with Kong GW versions >= 3.4
                                                           Warning: do not mix with consumer-group scoped plugins
  -W, --errors-as-warnings string                          Treat the given comma-separated diagnostic codes as warnings.
  -h, --help[=true|false]                                  help for diff
      --include-plugin-definitions[=true|false]            allow deck to diff plugin definitions.
                                                           Plugin definitions work with Konnect and Gateway versions >= 3.15.
      --json-output[=true|false]                           generate command execution report in a JSON format
      --no-mask-deck-env-vars-value[=true|false]           do not mask DECK_ environment variable values at diff output.
      --non-zero-exit-code[=true|false]                    return exit code 2 if there is a diff present,
                                                           exit code 0 if no diff is found,
                                                           and exit code 1 if an error occurs.
      --parallelism int                                    Maximum number of concurrent operations. (default 10)
      --rbac-resources-only[=true|false]                   sync only the RBAC resources (Kong Enterprise only).
      --select-tag strings                                 only entities matching tags specified via this flag are diffed.
                                                           When this setting has multiple tag values, entities must match each of them.
      --silence-events[=true|false]                        disable printing events to stdout
      --skip-ca-certificates[=true|false]                  do not diff CA certificates.
      --skip-consumers[=true|false]                        do not diff consumers or any plugins associated with consumers
      --skip-consumers-with-consumer-groups[=true|false]   do not show the association between consumer and consumer-group.
                                                           If set to true, deck skips listing consumers with consumer-groups,
                                                           thus gaining some performance with large configs.
                                                           Usage of this flag without apt select-tags and default-lookup-tags can be problematic.
  -E, --warnings-as-errors string                          Treat the given comma-separated diagnostic codes as errors.
  -w, --workspace string                                   Diff configuration with a specific workspace (Kong Enterprise only).
                                                           This takes precedence over _workspace fields in state files.
      --yes[=true|false]                                   assume yes to prompts and run non-interactively.

```
{:.no-copy-code}