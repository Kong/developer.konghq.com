```ansi
Usage:
  kongctl api <endpoint> [field=value ...] [flags]
  kongctl api [command]

Examples:
  # Get the current user
  kongctl api /v3/users/me
  
  # Explicit GET
  kongctl api get /v3/users/me
  
  # Create a resource with JSON fields
  kongctl api post /v3/apis name=my-api config:={"enabled":true}
  
  # Update a resource
  kongctl api put /v3/apis/123 name="my-updated-api"
  
  # Partially update a resource
  kongctl api patch /v3/apis/123 config:={"enabled":false}
  
  # Delete a resource
  kongctl api delete /v3/apis/123

Available Commands:
  delete      Send an HTTP DELETE request to a Konnect endpoint
  get         Send an HTTP GET request to a Konnect endpoint
  patch       Send an HTTP PATCH request to a Konnect endpoint
  post        Send an HTTP POST request to a Konnect endpoint
  put         Send an HTTP PUT request to a Konnect endpoint


Flags:
      --base-url string                         Base URL for Konnect API requests.
                                                - Config path: [ konnect.base-url ]
                                                - Default   : [ https://us.api.konghq.com ]
  -f, --body-file string                        Read request body from file ('-' to read from standard input)
      --color-theme string                      Configures the CLI UI/theme (prompt, tables, TUI elements).
                                                - Config path: [ color-theme ]
                                                - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                                - List       : [ kongctl list themes ] (default "auto")
      --config-file string                      Path to the configuration file to load.
                                                - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                                - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
  -h, --help[=true|false]                       help for api
      --include-response-headers[=true|false]   Include response headers in error output
      --jq string                               Filter JSON responses using jq expressions (powered by gojq for full jq compatibility)
      --jq-color string                         Controls colorized output for jq filter results.
                                                - Config path: [ jq.color.enabled ]
                                                - Allowed    : [ auto|always|never ] (default "auto")
      --jq-color-theme string                   Select the color theme used for jq filter results.
                                                - Config path: [ jq.color.theme ]
                                                - Examples   : [ friendly, github-dark, dracula ]
                                                - Reference  : [ https://xyproto.github.io/splash/docs/ ] (default "friendly")
  -r, --jq-raw-output[=true|false]              Output string jq results without JSON quotes (like jq -r).
                                                - Config path: [ jq.raw-output ]
      --log-file string                         Write execution logs to the specified file instead of STDERR.
                                                - Config path: [ log-file ]
      --log-level string                        Configures the logging level. Execution logs are written to STDERR.
                                                - Config path: [ log-level ]
                                                - Allowed    : [ trace|debug|info|warn|error ] (default "error")
      --no-telemetry[=true|false]               Disable telemetry for this command invocation. Overrides config and env.
                                                - Config path: [ telemetry.enabled ]
                                                - Env var    : [ KONGCTL_NO_TELEMETRY ]
                                                - Default    : [ false ]
      --no-trunc[=true|false]                   Preserve full cell widths in static text tables beyond terminal width.
                                                Does not change column selection, UUID formatting, or explicit string slices.
                                                - Config path: [ text.no-trunc ]
                                                - Default    : [ false ]
  -o, --output string                           Configures the format of data written to STDOUT.
                                                - Config path: [ output ]
                                                - Allowed    : [ json|yaml|text ] (default "text")
      --pat string                              Konnect Personal Access Token (PAT) used to authenticate the CLI.
                                                Setting this value overrides tokens obtained from the login command.
                                                - Config path: [ konnect.pat ]
  -p, --profile string                          Specify the profile to use for this command. (default "default")
      --region string                           Konnect region identifier (for example "eu"). Used to construct the base URL when --base-url is not provided.
                                                - Config path: [ konnect.region ]
      --text-id-format string                   Configure UUID rendering in static text-table ID columns.
                                                - Config path: [ text.id-format ]
                                                - Allowed    : [ compact|full ]
                                                - Default    : [ compact ]
      --text-layout string                      Configure static text-table column selection.
                                                - Config path: [ text.layout ]
                                                - Allowed    : [ compact|auto|wide ]
                                                - Default    : [ compact ]

Use "kongctl api [command] --help" for more information about a command.

```
{:.no-copy-code}