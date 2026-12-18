```ansi
Usage:
  kongctl get event-gateway listener-policies [flags]

Aliases:
  listener-policies, listener-policy, lp, lps

Examples:
  # List listener policies for a listener by ID
  kongctl get event-gateway listener-policies --gateway-id <gateway-id> --listener-id <listener-id>
  # List listener policies for a listener by name
  kongctl get event-gateway listener-policies --gateway-name my-gateway --listener-name my-listener
  # Get a specific listener policy by ID (positional argument)
  kongctl get event-gateway listener-policies --gateway-id <gateway-id> --listener-id <listener-id> <policy-id>
  # Get a specific listener policy by name (positional argument)
  kongctl get event-gateway listener-policies --gateway-id <gateway-id> --listener-id <listener-id> my-policy
  # Get a specific listener policy by ID (flag)
  kongctl get event-gateway listener-policies --gateway-id <gateway-id> --listener-id <listener-id> --policy-id <policy-id>
  # Get a specific listener policy by name (flag)
  kongctl get event-gateway listener-policies --gateway-name my-gateway --listener-name my-listener --policy-name my-policy


Flags:
      --base-url string              Base URL for Konnect API requests.
                                     - Config path: [ konnect.base-url ]
                                     - Default   : [ https://us.api.konghq.com ]
      --color-theme string           Configures the CLI UI/theme (prompt, tables, TUI elements).
                                     - Config path: [ color-theme ]
                                     - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                     - List       : [ kongctl list themes ] (default "auto")
      --columns stringArray          Select text columns as HEADER=.field (repeatable or comma-separated).
                                     Supports nested fields, quoted keys, array indexes, and string slices.
      --config-file string           Path to the configuration file to load.
                                     - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                     - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
      --gateway-id string            The ID of the event gateway that owns the resource.
                                     - Config path: [ konnect.event-gateway.id ]
      --gateway-name string          The name of the event gateway that owns the resource.
                                     - Config path: [ konnect.event-gateway.name ]
  -h, --help[=true|false]            help for listener-policies
      --jq string                    Filter JSON responses using jq expressions (powered by gojq for full jq compatibility)
      --jq-color string              Controls colorized output for jq filter results.
                                     - Config path: [ jq.color.enabled ]
                                     - Allowed    : [ auto|always|never ] (default "auto")
      --jq-color-theme string        Select the color theme used for jq filter results.
                                     - Config path: [ jq.color.theme ]
                                     - Examples   : [ friendly, github-dark, dracula ]
                                     - Reference  : [ https://xyproto.github.io/splash/docs/ ] (default "friendly")
  -r, --jq-raw-output[=true|false]   Output string jq results without JSON quotes (like jq -r).
                                     - Config path: [ jq.raw-output ]
      --listener-id string           The ID of the listener to retrieve.
                                     - Config path: [ konnect.event-gateway.listener.id ]
      --listener-name string         The name of the listener to retrieve.
                                     - Config path: [ konnect.event-gateway.listener.name ]
      --log-file string              Write execution logs to the specified file instead of STDERR.
                                     - Config path: [ log-file ]
      --log-level string             Configures the logging level. Execution logs are written to STDERR.
                                     - Config path: [ log-level ]
                                     - Allowed    : [ trace|debug|info|warn|error ] (default "error")
      --no-telemetry[=true|false]    Disable telemetry for this command invocation. Overrides config and env.
                                     - Config path: [ telemetry.enabled ]
                                     - Env var    : [ KONGCTL_NO_TELEMETRY ]
                                     - Default    : [ false ]
      --no-trunc[=true|false]        Preserve full cell widths in static text tables beyond terminal width.
                                     Does not change column selection, UUID formatting, or explicit string slices.
                                     - Config path: [ text.no-trunc ]
                                     - Default    : [ false ]
  -o, --output string                Configures the format of data written to STDOUT.
                                     - Config path: [ output ]
                                     - Allowed    : [ json|yaml|text ] (default "text")
      --page-size int                Max number of results to include per response page for get and list operations.
                                     - Config path: [ konnect.page-size ] (default 10)
      --pat string                   Konnect Personal Access Token (PAT) used to authenticate the CLI. 
                                     Setting this value overrides tokens obtained from the login command.
                                     - Config path: [ konnect.pat ]
      --policy-id string             The ID of the listener policy to retrieve.
                                     - Config path: [ konnect.event-gateway.listener-policy.id ]
      --policy-name string           The name of the listener policy to retrieve.
                                     - Config path: [ konnect.event-gateway.listener-policy.name ]
  -p, --profile string               Specify the profile to use for this command. (default "default")
      --region string                Konnect region identifier (for example "eu"). Used to construct the base URL when --base-url is not provided.
                                     - Config path: [ konnect.region ]
      --text-id-format string        Configure UUID rendering in static text-table ID columns.
                                     - Config path: [ text.id-format ]
                                     - Allowed    : [ compact|full ]
                                     - Default    : [ compact ]
      --text-layout string           Configure static text-table column selection.
                                     - Config path: [ text.layout ]
                                     - Allowed    : [ compact|auto|wide ]
                                     - Default    : [ compact ]

```
{:.no-copy-code}