```ansi
Usage:
  kongctl listen [flags]
  kongctl listen [command]

Aliases:
  listen, lsn

Examples:
  # Konnect-first shorthand
  kongctl listen --public-url https://example.ngrok.app --authorization "Bearer <token>"
  # Resource form
  kongctl listen audit-logs --public-url https://example.ngrok.app --authorization "Bearer <token>"
  # Explicit product form
  kongctl listen konnect audit-logs --public-url https://example.ngrok.app --authorization "Bearer <token>"

Available Commands:
  audit-logs  Create Konnect audit-log destination and listen for events locally
  konnect     Manage Konnect resources


Flags:
      --authorization string                 Value for the Authorization header Konnect includes when sending audit logs. The local listener validates this value on every incoming request.
      --base-url string                      Base URL for Konnect API requests.
                                             - Config path: [ konnect.base-url ]
                                             - Default   : [ https://us.api.konghq.com ]
      --color-theme string                   Configures the CLI UI/theme (prompt, tables, TUI elements).
                                             - Config path: [ color-theme ]
                                             - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                             - List       : [ kongctl list themes ] (default "auto")
      --config-file string                   Path to the configuration file to load.
                                             - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                             - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
      --configure-webhook[=true|false]       Automatically bind and enable the organization webhook with the created destination. (default true)
  -d, --detach[=true|false]                  Run listener in background as a detached kongctl process (not compatible with --tail).
      --endpoint string                      Explicit destination endpoint URL used for Konnect destination creation.
  -h, --help[=true|false]                    help for listen
      --jq string                            Filter streamed JSON records using a jq expression (only used with --tail).
      --listen-address string                HTTP listen address for incoming audit-log webhooks. (default "127.0.0.1:19090")
      --log-file string                      Write execution logs to the specified file instead of STDERR.
                                             - Config path: [ log-file ]
      --log-format string                    Audit-log payload format. Allowed: cef|json|cps. (default "json")
      --log-level string                     Configures the logging level. Execution logs are written to STDERR.
                                             - Config path: [ log-level ]
                                             - Allowed    : [ trace|debug|info|warn|error ] (default "error")
      --max-body-bytes int                   Maximum accepted request body size in bytes. (default 1048576)
      --name string                          Destination name. Default: kongctl-<hostname>-<pid>.
      --no-telemetry[=true|false]            Disable telemetry for this command invocation. Overrides config and env.
                                             - Config path: [ telemetry.enabled ]
                                             - Env var    : [ KONGCTL_NO_TELEMETRY ]
                                             - Default    : [ false ]
      --no-trunc[=true|false]                Preserve full cell widths in static text tables beyond terminal width.
                                             Does not change column selection, UUID formatting, or explicit string slices.
                                             - Config path: [ text.no-trunc ]
                                             - Default    : [ false ]
  -o, --output string                        Configures the format of data written to STDOUT.
                                             - Config path: [ output ]
                                             - Allowed    : [ json|yaml|text ] (default "text")
      --pat string                           Konnect Personal Access Token (PAT) used to authenticate the CLI.
                                             Setting this value overrides tokens obtained from the login command.
                                             - Config path: [ konnect.pat ]
      --path string                          HTTP path that accepts webhook requests. (default "/audit-logs")
  -p, --profile string                       Specify the profile to use for this command. (default "default")
      --public-url string                    Externally reachable base URL for this listener; used to build destination endpoint when --endpoint is omitted.
      --region string                        Konnect region identifier (for example "eu"). Used to construct the base URL when --base-url is not provided.
                                             - Config path: [ konnect.region ]
      --skip-ssl-verification[=true|false]   Skip TLS certificate verification for destination delivery.
      --tail[=true|false]                    Stream received audit-log records to stdout.
      --text-id-format string                Configure UUID rendering in static text-table ID columns.
                                             - Config path: [ text.id-format ]
                                             - Allowed    : [ compact|full ]
                                             - Default    : [ compact ]
      --text-layout string                   Configure static text-table column selection.
                                             - Config path: [ text.layout ]
                                             - Allowed    : [ compact|auto|wide ]
                                             - Default    : [ compact ]

Use "kongctl listen [command] --help" for more information about a command.

```
{:.no-copy-code}