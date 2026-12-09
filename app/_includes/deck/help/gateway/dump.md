```ansi
Usage:
  deck gateway dump [flags]

Flags:
      --all-workspaces[=true|false]                        dump configuration of all Workspaces (Kong Enterprise only).
      --consumer-group-policy-overrides[=true|false]       allow deck to dump consumer-group policy overrides.
                                                           This allows policy overrides to work with Kong GW versions >= 3.4
                                                           Warning: do not mix with consumer-group scoped plugins
      --format string                                      output file format: json or yaml. (default "yaml")
  -h, --help[=true|false]                                  help for dump
      --include-plugin-definitions[=true|false]            allow deck to dump plugin definitions.
                                                           Plugin definitions work with Konnect and Gateway versions >= 3.15.
  -o, --output-file -                                      file to which to write Kong's configuration.Use - to write to stdout. (default "-")
      --rbac-resources-only[=true|false]                   export only the RBAC resources (Kong Enterprise only).
      --sanitize[=true|false]                              dumps a sanitized version of the gateway configuration.
                                                           This feature hashes passwords, keys and other sensitive details.
      --select-tag strings                                 only entities matching tags specified with this flag are exported.
                                                           When this setting has multiple tag values, entities must match every tag.
      --skip-ca-certificates[=true|false]                  do not dump CA certificates.
      --skip-consumers[=true|false]                        skip exporting consumers, consumer-groups and any plugins associated with them.
      --skip-consumers-with-consumer-groups[=true|false]   do not show the association between consumer and consumer-group.
                                                           If set to true, deck skips listing consumers with consumer-groups,
                                                           thus gaining some performance with large configs.
      --skip-defaults[=true|false]                         skip exporting default values.
      --with-id[=true|false]                               write ID of all entities in the output
  -w, --workspace string                                   dump configuration of a specific Workspace(Kong Enterprise only).
      --yes[=true|false]                                   assume yes to prompts and run non-interactively.

```
{:.no-copy-code}