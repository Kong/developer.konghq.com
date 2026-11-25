```ansi
Usage:
  kongctl login [flags]
  kongctl login [command]

Examples:
  # Login to Kong Konnect (default)
  kongctl login
  
  # Login to Kong Konnect (explicit)
  kongctl login konnect

Available Commands:
  konnect     Login to Konnect


Flags:
      --auth-path string            URL path used to initiate Konnect Authorization.
                                    - Config path: [ konnect.auth-path ]
                                    - (default "/v3/internal/oauth/device/authorize")
      --base-auth-url string        Base URL used for Konnect Authorization requests.
                                    - Config path: [ konnect.base-auth-url ]
                                    - (default "https://global.api.konghq.com")
      --color-theme string          Configures the CLI UI/theme (prompt, tables, TUI elements).
                                    - Config path: [ color-theme ]
                                    - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                    - List       : [ kongctl list themes ] (default "auto")
      --config-file string          Path to the configuration file to load.
                                    - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                    - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
  -h, --help[=true|false]           help for login
      --log-file string             Write execution logs to the specified file instead of STDERR.
                                    - Config path: [ log-file ]
      --log-level string            Configures the logging level. Execution logs are written to STDERR.
                                    - Config path: [ log-level ]
                                    - Allowed    : [ trace|debug|info|warn|error ] (default "error")
      --no-animate[=true|false]     Print a static login banner instead of animating when the terminal supports animation.
      --no-image[=true|false]       Show only login text without animation or static image output.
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
  -p, --profile string              Specify the profile to use for this command. (default "default")
      --refresh-path string         URL path used to refresh the Konnect auth token.
                                    - Config path: [ konnect.refresh-path ]
                                    - (default "/kauth/api/v1/refresh")
      --text-id-format string       Configure UUID rendering in static text-table ID columns.
                                    - Config path: [ text.id-format ]
                                    - Allowed    : [ compact|full ]
                                    - Default    : [ compact ]
      --text-layout string          Configure static text-table column selection.
                                    - Config path: [ text.layout ]
                                    - Allowed    : [ compact|auto|wide ]
                                    - Default    : [ compact ]
      --token-path string           URL path used to poll for the Konnect Authorization response token.
                                    - Config path: [ konnect.token-path ]
                                    - (default "/v3/internal/oauth/device/token")

Use "kongctl login [command] --help" for more information about a command.

```
{:.no-copy-code}