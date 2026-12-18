```ansi
Install or create a profile, sign in, and set up the coding harnesses,
all in one run.

setup runs these three commands in this order, and asks the same questions
they ask:

  kong-harnesses profile import <source>   (or profile create, without <source>)
  kong-harnesses login --profile <name> [--no-browser]
  kong-harnesses profile apply <name> [--auto-approve] [--skip-route-check]

<source> is a profile file or an HTTPS URL. With <source>, setup shows the
gateway and identity provider of the profile, and asks you to type the
profile name before it installs it. Without <source>, setup asks the
questions of profile create, which needs a terminal. With --profile <name>,
setup uses that installed profile and starts at the sign-in.

Setup shows one review of the profile, the coding harnesses it sets up and
the native profile settings to approve. At a terminal, a yes to it approves them
all. If the review does not reach that terminal, setup asks about the
settings again.
Without --client, setup sets up every installed coding harness that the
profile lists, as profile apply does. --auto-approve answers yes to the import and
to the coding harness list, and prints the import summary to stderr. Native
profile settings can run commands on this computer, so --auto-approve does
not approve them. Add --approve-native-settings to approve them in advance.
With --no-browser, open the printed URL in a browser on this computer.

You can run setup again safely. It does not import a profile file that is
already installed with the same content, and keeps a sign-in that still works.
It keeps the settings of a coding harness only while they still match what
the profile asks for, and updates them when the profile asks for something
else, such as other model aliases. If a step fails, setup stops and names the
step and the command that continues from there. After profile create has
saved the profile, that command is setup --profile <name>, so the questions
are not asked again. If the gateway or this computer refuses a coding
harness, setup names it with the fix.

After setup, use kong-harnesses login to fix a sign-in. Use profile apply to
switch profiles. To undo the setup, run kong-harnesses --client <client> profile
cleanup for each coding harness whose setup you want to remove. Without
--client, profile cleanup cleans up every coding harness.

Usage:
  kong-harnesses setup [source] [flags]

Examples:
  # Set up with a profile URL from your admin
  kong-harnesses setup <profile-url>
  # Set up without one, and answer questions to create a profile
  kong-harnesses setup
  # Approve the import and the client list in advance
  kong-harnesses setup work.json --auto-approve

Flags:
      --approve-native-settings    approve in advance the native profile settings that setup lists
      --auto-approve               approve the import and the list of coding harnesses in advance
      --claude-config-dir folder   the Claude Code folder to use
  -h, --help                       help for setup
      --no-browser                 print the sign-in URL instead of opening a browser; open the URL on this computer
  -p, --profile profile            use the installed profile in place of a source, and skip the profile step
      --skip-route-check           skip the checks of each coding harness's gateway route

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}