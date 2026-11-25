```ansi
Usage:
  kongctl dump [flags]
  kongctl dump [command]

Aliases:
  dump, d, D

Examples:
  # Export all portals as Terraform import blocks to stdout
  kongctl dump tf-import --resources=portal
  
  # Export all portals and their child resources (documents, specifications, pages, settings)
  kongctl dump tf-import --resources=portal --include-child-resources
  
  # Export all portals as Terraform import blocks to a file
  kongctl dump tf-import --resources=portal --output-file=portals.tf
  
  # Export all APIs with their child resources and include debug logging
  kongctl dump tf-import --resources=api --include-child-resources --log-level=debug
  
  # Export declarative configuration with a default namespace
  kongctl dump declarative --resources=portal,api --default-namespace=team-alpha
  
  # Export adopted dashboards as declarative configuration
  kongctl dump declarative --resources=analytics.dashboards --default-namespace=analytics
  
  # Export all organization teams
  kongctl dump declarative --resources=organization.teams
  
  # Filter by name (exact match)
  kongctl dump declarative --resources=portal --filter-name=my-dev-portal
  
  # Filter by name (substring match using wildcards)
  kongctl dump declarative --resources=portal --filter-name='*dev*'
  
  # Filter by ID
  kongctl dump declarative --resources=portal --filter-id=abc12345-def6-7890-abcd-ef1234567890

Available Commands:
  declarative Export resources as kongctl declarative configuration
  mesh        Export Kong Mesh resources as YAML
  tf-import   Export resources as Terraform import blocks


Flags:
      --color-theme string          Configures the CLI UI/theme (prompt, tables, TUI elements).
                                    - Config path: [ color-theme ]
                                    - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                    - List       : [ kongctl list themes ] (default "auto")
      --config-file string          Path to the configuration file to load.
                                    - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                    - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
  -h, --help[=true|false]           help for dump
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
  -p, --profile string              Specify the profile to use for this command. (default "default")
      --text-id-format string       Configure UUID rendering in static text-table ID columns.
                                    - Config path: [ text.id-format ]
                                    - Allowed    : [ compact|full ]
                                    - Default    : [ compact ]
      --text-layout string          Configure static text-table column selection.
                                    - Config path: [ text.layout ]
                                    - Allowed    : [ compact|auto|wide ]
                                    - Default    : [ compact ]

Use "kongctl dump [command] --help" for more information about a command.

```
{:.no-copy-code}