```ansi
Usage:
  deck file convert [flags]

Flags:
  -W, --errors-as-warnings string         Treat the given comma-separated diagnostic codes as warnings.
      --format string                     output file format: json or yaml. (default "yaml")
      --from string                       format of the source file, allowed formats: [kong-gateway kong-gateway-2.x 2.8 3.4 3.10]
  -h, --help[=true|false]                 help for convert
      --input-file -                      configuration file to be converted. Use - to read from stdin. (default "-")
      --no-expand-env-vars[=true|false]   do not expand {% raw %}${{ env "DECK_VAR_NAME" }}{% endraw %} placeholders in the output.
  -o, --output-file -                     file to write configuration to after conversion. Use - to write to stdout. (default "-")
      --to string                         desired format of the output, allowed formats: [konnect kong-gateway-3.x 3.4 3.10 3.14]
  -E, --warnings-as-errors string         Treat the given comma-separated diagnostic codes as errors.
      --yes[=true|false]                  assume yes to prompts and run non-interactively.

```
{:.no-copy-code}