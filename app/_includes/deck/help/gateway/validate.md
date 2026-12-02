```ansi
Usage:
  deck gateway validate [flags] [kong-state-files...]

Flags:
  -W, --errors-as-warnings string      Treat the given comma-separated diagnostic codes as warnings.
  -h, --help                           help for validate
      --konnect-compatibility          validate that the state file(s) are ready to be deployed to Konnect
      --online-entities-list strings   indicate the list of entities that should be validated online validation.
      --parallelism int                Maximum number of concurrent requests to Kong. (default 10)
      --rbac-resources-only            indicate that the state file(s) contains RBAC resources only (Kong Enterprise only).
      --require-bulk-validation        Konnect only. Fail if the control plane does not support the configuration validation
                                       endpoint, instead of validating each entity with a separate request. Implies
                                       --use-bulk-validation.
      --use-bulk-validation            Konnect only. Validate the configuration with the Konnect bulk configuration validation
                                       endpoint when the control plane supports it, instead of validating each entity with a
                                       separate request. Falls back to per-entity validation if the control plane does not
                                       support the endpoint.
  -E, --warnings-as-errors string      Treat the given comma-separated diagnostic codes as errors.
  -w, --workspace string               validate configuration of a specific workspace (Kong Enterprise only).
                                       This takes precedence over _workspace fields in state files.

```