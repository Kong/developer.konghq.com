```ansi
Usage:
  kongctl adopt konnect analytics [flags]
  kongctl adopt konnect analytics [command]

Aliases:
  analytics, analytic

Examples:
  # Adopt a dashboard by ID
  kongctl adopt analytics dashboard 22cd8a0b-72e7-4212-9099-0764f8e9c5ac --namespace analytics
  # Adopt a dashboard using explicit konnect product
  kongctl adopt konnect analytics dashboard 22cd8a0b-72e7-4212-9099-0764f8e9c5ac --namespace analytics

Available Commands:
  dashboard   Adopt an existing Konnect dashboard into namespace management


Flags:
      --base-url string                    Base URL for Konnect API requests.
                                           - Config path: [ konnect.base-url ]
                                           - Default   : [ https://us.api.konghq.com ]
      --color-theme string                 Configures the CLI UI/theme (prompt, tables, TUI elements).
                                           - Config path: [ color-theme ]
                                           - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                           - List       : [ kongctl list themes ] (default "auto")
      --config-file string                 Path to the configuration file to load.
                                           - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                           - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
      --dry-run[=true|false]               Validate adoption and show ownership metadata changes without writing resources
  -h, --help[=true|false]                  help for analytics
      --log-file string                    Write execution logs to the specified file instead of STDERR.
                                           - Config path: [ log-file ]
      --log-level string                   Configures the logging level. Execution logs are written to STDERR.
                                           - Config path: [ log-level ]
                                           - Allowed    : [ trace|debug|info|warn|error ] (default "error")
      --namespace string                   Namespace ownership metadata to apply to the resource (required)
      --no-telemetry[=true|false]          Disable telemetry for this command invocation. Overrides config and env.
                                           - Config path: [ telemetry.enabled ]
                                           - Env var    : [ KONGCTL_NO_TELEMETRY ]
                                           - Default    : [ false ]
      --no-trunc[=true|false]              Preserve full cell widths in static text tables beyond terminal width.
                                           Does not change column selection, UUID formatting, or explicit string slices.
                                           - Config path: [ text.no-trunc ]
                                           - Default    : [ false ]
  -o, --output string                      Configures the format of data written to STDOUT.
                                           - Config path: [ output ]
                                           - Allowed    : [ json|yaml|text ] (default "text")
      --overwrite-namespace[=true|false]   Overwrite existing namespace ownership metadata on the resource
      --pat string                         Konnect Personal Access Token (PAT) used to authenticate the CLI.
                                           Setting this value overrides tokens obtained from the login command.
                                           - Config path: [ konnect.pat ]
  -p, --profile string                     Specify the profile to use for this command. (default "default")
      --region string                      Konnect region identifier (for example "eu"). Used to construct the base URL when --base-url is not provided.
                                           - Config path: [ konnect.region ]
      --text-id-format string              Configure UUID rendering in static text-table ID columns.
                                           - Config path: [ text.id-format ]
                                           - Allowed    : [ compact|full ]
                                           - Default    : [ compact ]
      --text-layout string                 Configure static text-table column selection.
                                           - Config path: [ text.layout ]
                                           - Allowed    : [ compact|auto|wide ]
                                           - Default    : [ compact ]

Use "kongctl adopt konnect analytics [command] --help" for more information about a command.

```
{:.no-copy-code}