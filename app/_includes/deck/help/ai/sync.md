```ansi
Usage:
  deck ai sync [flags] [ai-gateway-state-files...]

Flags:
  -h, --help[=true|false]                         help for sync
      --include-policy-definitions[=true|false]   allow deck to sync AI Gateway policy definitions.
                                                  Policy definitions work with AI Gateway versions >= 2.2
      --json-output[=true|false]                  generate command execution report in a JSON format.
      --min-runtime-version string                The AI Gateway version to convert the sources for, in MAJOR.MINOR form (e.g. 2.2).
                                                  Conversion omits (and warns about) features newer than that version.
                                                  Defaults to the newest AI Gateway version this deck supports, like file ai2kong.
      --parallelism int                           Maximum number of concurrent operations. (default 10)
  -w, --workspace string                          Sync configuration to a specific workspace (Kong Enterprise only).
                                                  This takes precedence over _workspace fields in state files.
      --yes[=true|false]                          assume yes to prompts and run non-interactively.

```