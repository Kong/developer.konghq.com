```ansi
Usage:
  kongctl dump mesh [flags]

Examples:
  # Export what a new global control plane needs
  kongctl dump mesh --control-plane-id <id> > mesh.yaml

  # Include the targetRef policies
  kongctl dump mesh --export-profile federation-with-policies --control-plane-id <id>

  # Export everything except dataplanes
  kongctl dump mesh --export-profile no-dataplanes --control-plane-id <id>

  # Apply an export back to another control plane
  kongctl apply mesh -f mesh.yaml --control-plane-id <other>


Flags:
      --all-meshes[=true|false]        List mesh scoped resources across every mesh instead of one. Ignored for global types.
                                       - Config path: [ konnect.mesh.all-meshes ]
      --base-url string                Base URL for Konnect API requests.
                                       - Config path: [ konnect.base-url ]
                                       - Default   : [ https://us.api.konghq.com ]
      --ca-cert-file string            Path to a CA certificate that verifies a self managed control plane.
                                       - Config path: [ konnect.mesh.control-plane.ca-cert-file ]
      --client-cert-file string        Path to a client certificate presented to a self managed control plane.
                                       - Config path: [ konnect.mesh.control-plane.client-cert-file ]
      --client-key-file string         Path to the key for --client-cert-file.
                                       - Config path: [ konnect.mesh.control-plane.client-key-file ]
      --color-theme string             Configures the CLI UI/theme (prompt, tables, TUI elements).
                                       - Config path: [ color-theme ]
                                       - Examples   : [ auto, 0_x_96_f, 12_bit_rainbow, 13_th_floor, 3024_day ]
                                       - List       : [ kongctl list themes ] (default "auto")
      --config-file string             Path to the configuration file to load.
                                       - Environment variable: KONGCTL_CONFIG_FILE (overridden by this flag)
                                       - Default: [ $XDG_CONFIG_HOME/kongctl/config.yaml ]
      --control-plane-id string        ID of the Konnect Kong Mesh control plane to use.
                                       - Config path: [ konnect.mesh.control-plane.id ]
      --control-plane-name string      Name of the Konnect Kong Mesh control plane to use.
                                       - Config path: [ konnect.mesh.control-plane.name ]
      --control-plane-token string     Bearer token for a self managed control plane. Not used for a Konnect hosted one.
                                       - Config path: [ konnect.mesh.control-plane.token ]
      --control-plane-url string       API URL of a self managed Kong Mesh control plane. Provide only one control plane selector flag.
                                       - Config path: [ konnect.mesh.control-plane.url ]
      --export-profile string          Which resource types to export. One of: all, federation, federation-with-policies, no-dataplanes.
                                       - Config path: [ konnect.mesh.export-profile ] (default "federation")
  -h, --help[=true|false]              help for mesh
      --log-file string                Write execution logs to the specified file instead of STDERR.
                                       - Config path: [ log-file ]
      --log-level string               Configures the logging level. Execution logs are written to STDERR.
                                       - Config path: [ log-level ]
                                       - Allowed    : [ trace|debug|info|warn|error ] (default "error")
  -m, --mesh string                    Mesh that mesh scoped resources belong to.
                                       - Config path: [ konnect.mesh.mesh ] (default "default")
      --no-telemetry[=true|false]      Disable telemetry for this command invocation. Overrides config and env.
                                       - Config path: [ telemetry.enabled ]
                                       - Env var    : [ KONGCTL_NO_TELEMETRY ]
                                       - Default    : [ false ]
      --no-trunc[=true|false]          Preserve full cell widths in static text tables beyond terminal width.
                                       Does not change column selection, UUID formatting, or explicit string slices.
                                       - Config path: [ text.no-trunc ]
                                       - Default    : [ false ]
      --pat string                     Konnect Personal Access Token.
                                       - Config path: [ konnect.pat ]
  -p, --profile string                 Specify the profile to use for this command. (default "default")
      --text-id-format string          Configure UUID rendering in static text-table ID columns.
                                       - Config path: [ text.id-format ]
                                       - Allowed    : [ compact|full ]
                                       - Default    : [ compact ]
      --text-layout string             Configure static text-table column selection.
                                       - Config path: [ text.layout ]
                                       - Allowed    : [ compact|auto|wide ]
                                       - Default    : [ compact ]
      --tls-skip-verify[=true|false]   Do not verify a self managed control plane's certificate. Prefer --ca-cert-file.
                                       - Config path: [ konnect.mesh.control-plane.tls-skip-verify ]

```
{:.no-copy-code}