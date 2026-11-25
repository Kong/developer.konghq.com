```ansi
Usage:
  kongctl list ai-gateway credentials [credential-id|credential-name] [flags]

Aliases:
  credentials, credential, consumer-credential, consumer-credentials

Examples:
  # List Credentials for an AI Gateway Consumer by names
  kongctl get ai-gateway credentials --gateway-name "Customer Support Gateway" --consumer-name support-user
  # List Credentials for an AI Gateway Consumer by IDs
  kongctl get ai-gateway credentials --gateway-id <gateway-id> --consumer-id <consumer-id>
  # Get a Credential by name
  kongctl get ai-gateway credentials --gateway-name "Customer Support Gateway" --consumer-name support-user support-user-key
  # Get a Credential by ID
  kongctl get ai-gateway credentials --gateway-id <gateway-id> --consumer-id <consumer-id> --credential-id <credential-id>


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
      --consumer-id string           The ID of the AI Gateway Consumer to retrieve.
                                     - Config path: [ konnect.ai-gateway.consumer.id ]
      --consumer-name string         The name of the AI Gateway Consumer to retrieve.
                                     - Config path: [ konnect.ai-gateway.consumer.name ]
      --credential-id string         The ID of the AI Gateway Consumer Credential to retrieve.
                                     - Config path: [ konnect.ai-gateway.consumer.credential.id ]
      --credential-name string       The name of the AI Gateway Consumer Credential to retrieve.
                                     - Config path: [ konnect.ai-gateway.consumer.credential.name ]
      --gateway-id string            The ID of the AI Gateway that owns the resource.
                                     - Config path: [ konnect.ai-gateway.id ]
      --gateway-name string          The name or display_name of the AI Gateway that owns the resource.
                                     - Config path: [ konnect.ai-gateway.name ]
  -h, --help[=true|false]            help for credentials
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