```ansi
Usage:
  deck file ai2kong [flags]

Flags:
      --format string                output format: yaml or json (default "yaml")
  -h, --help[=true|false]            help for ai2kong
      --min-runtime-version string   The AI Gateway version to convert the source for, in MAJOR.MINOR form (e.g. 2.2).
                                     Conversion omits (and warns about) features newer than that version.
                                     Defaults to the newest AI Gateway version this deck supports.
  -o, --output-file string           Output Kong decK file (optional, defaults to stdout)
  -s, --source string                AI Gateway source file (required)

```