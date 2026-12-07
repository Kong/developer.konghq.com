```ansi
Remove the settings that kong-harnesses added to the agent CLIs.

Without --client, cleanup removes them from every supported agent CLI, so no
agent CLI is left half set up. With --client, it cleans up only that agent
CLI: claude-code.
With --profile, cleanup changes only settings owned by that profile.

An earlier release recorded only the command of the hooks it wrote, so its
record cannot tell them apart from copies of your own. cleanup then lists
them and, in a terminal, asks once before it removes exactly
them. Without a terminal, --claim-earlier-hooks answers yes in advance. Without
your yes, cleanup changes nothing.

cleanup also removes the gateway rates for /cost that apply installed in
managed settings, which needs administrator rights. A file at a drop-in name of this tool that
holds rates alone, but that no record shows this tool wrote, stays unless you
agree to remove it: cleanup asks in a terminal, and --remove-unrecorded-rates
agrees in advance.

Usage:
  kong-harnesses profile cleanup [flags]

Examples:
  # Show what cleanup would remove
  kong-harnesses profile cleanup --dry-run
  # Remove the settings that kong-harnesses added
  kong-harnesses profile cleanup

Flags:
      --claim-earlier-hooks        remove the hooks that an earlier release wrote, which cleanup lists
      --claude-config-dir folder   the Claude Code folder to use
      --dry-run                    show the changes without making them
  -h, --help                       help for cleanup
      --profile string             remove only the settings owned by this profile
      --remove-unrecorded-rates    remove the files with gateway rates alone at a drop-in name of this tool that no record shows this tool wrote

Global Flags:
      --client client     the one agent client to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```