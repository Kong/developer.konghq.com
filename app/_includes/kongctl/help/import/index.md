```ansi
Usage:
  kongctl import [flags]
  kongctl import [command]

Examples:
  kongctl import id org-chart \
    --file roster.csv --dry-run --report-output-dir ./import-reports

  kongctl import konnect identity org-chart \
    --file roster.csv --execute --report-output-dir ./import-reports

Available Commands:
  identity    Manage Kong Identity resources
  konnect     Manage Konnect resources


Flags:
      --base-url string             Base URL for Konnect API requests.
                                    - Config path: [ konnect.base-url ]
      --color-theme string          Configures the CLI UI/theme (prompt, tables, TUI elements).
                                    - Config path: [ color-theme ]
                                    - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                    - List       : [ kongctl list themes ] (default "auto")
      --config-file string          Path to the configuration file to load.
                                    - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                    - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
  -h, --help[=true|false]           help for import
      --log-file string             Write execution logs to the specified file instead of STDERR.
                                    - Config path: [ log-file ]
      --log-level string            Configures the logging level. Execution logs are written to STDERR.
                                    - Config path: [ log-level ]
                                    - Allowed    : [ trace|debug|info|warn|error ] (default "error")
      --no-telemetry[=true|false]   Disable telemetry for this command invocation. Overrides config and env.
                                    - Config path: [ telemetry.enabled ]
                                    - Env var    : [ KONGCTL_NO_TELEMETRY ]
                                    - Default    : [ false ]
      --no-trunc[=true|false]       Preserve full cell widths in static text tables beyond terminal width.
                                    Does not change column selection, UUID formatting, or explicit string slices.
                                    - Config path: [ text.no-trunc ]
                                    - Default    : [ false ]
  -o, --output string               Configures the format of data written to STDOUT.
                                    - Config path: [ output ]
                                    - Allowed    : [ json|yaml|text ] (default "text")
      --pat string                  Konnect Personal Access Token (PAT).
                                    - Config path: [ konnect.pat ]
  -p, --profile string              Specify the profile to use for this command. (default "default")
      --region string               Konnect region identifier (for example eu).
                                    - Config path: [ konnect.region ]
      --text-id-format string       Configure UUID rendering in static text-table ID columns.
                                    - Config path: [ text.id-format ]
                                    - Allowed    : [ compact|full ]
                                    - Default    : [ compact ]
      --text-layout string          Configure static text-table column selection.
                                    - Config path: [ text.layout ]
                                    - Allowed    : [ compact|auto|wide ]
                                    - Default    : [ compact ]

Use "kongctl import [command] --help" for more information about a command.

```
{:.no-copy-code}