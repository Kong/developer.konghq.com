```ansi
Apply a profile to the installed coding harnesses and set it as the
default.

Run apply again to restore settings that the profile controls. The report lists each restored key.

Apply remembers the Claude Code folder it writes to on this computer. Later
commands that name the profile use that folder while CLAUDE_CONFIG_DIR is
not set. --claude-config-dir chooses another folder.

Without --client, apply sets up every coding harness that the profile lists,
that is installed on this computer, and that the gateway has a route for. It
shows the list and asks once before it changes anything, because you may want
to keep an installed coding harness off the gateway. If one coding harness
on the list cannot use the profile, apply changes nothing.

With --client, apply sets up only that coding harness (claude-code),
and does not ask about the list.

--auto-approve approves the list of coding harnesses in advance. Native
profile settings can run commands on this computer, so --auto-approve does
not approve them. Confirm them at a terminal, or add --approve-native-settings to
approve them in advance.
--dry-run shows the changes without making them, so it asks nothing. With
both, --dry-run wins. Apply reads the gateway model list automatically.

For Claude Code's /cost, the gateway prices need administrator rights to
install. Apply asks about this in a terminal. With --auto-approve, it does
not install them. A file at a drop-in name of this tool that holds rates
alone, but that no record shows this tool wrote, stays unless you agree to
remove it: apply asks in a terminal, and --remove-unrecorded-rates agrees
in advance.

Apply sends no request to a model route, because one can cost money. For
each coding harness it names how to check the route: doctor --inference,
which sends one small model request, or a prompt from the coding harness
when no request of this tool can copy what the coding harness sends. It
warns when Claude Code names a client certificate that cannot be loaded.

--skip-route-check skips these checks, also in the doctor checks at the end,
and leaves no coding harness out.

At the end, apply runs the doctor checks for each coding harness it set
up, and shows each problem with its fix. Like doctor, these checks use the network.
They do not change the exit code. --dry-run skips them.

Usage:
  kong-harnesses profile apply <name> [flags]

Aliases:
  apply, activate

Examples:
  # Preview the settings for profile work
  kong-harnesses profile apply work --dry-run
  # Set up every installed coding harness that profile work lists
  kong-harnesses profile apply work
  # Set up only Claude Code
  kong-harnesses profile apply work --client claude-code

Flags:
      --approve-native-settings    approve in advance the native profile settings that apply lists
      --auto-approve               approve the list of coding harnesses in advance
      --claim-earlier-hooks        replace the earlier hooks that this command lists
      --claude-config-dir folder   the Claude Code folder to use
      --dry-run                    show the changes without making them
  -h, --help                       help for apply
      --remove-unrecorded-rates    remove the files with gateway rates alone at a drop-in name of this tool that no record shows this tool wrote
      --skip-route-check           skip the checks of each coding harness's gateway route

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}