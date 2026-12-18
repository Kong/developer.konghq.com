```ansi
Check that a profile works from start to end, and show a fix for each
problem found.

Without --profile or KONG_HARNESSES_PROFILE, doctor checks the only installed
profile, or the default profile if there are several. Without --client, it
checks every coding harness that the profile lists, with one report for each.

Unlike status, doctor uses the network. It connects to the identity provider
and to the gateway for each coding harness. It reads the gateway model list
without a prompt. It does not open a browser or change settings. It also
checks that:

  - with --inference, the gateway routes each coding harness that is set up
    and accepts your sign-in there
  - for Claude Code, /model offers only the models that the gateway lists,
    the selected model is one of them, and no setting still sends Claude
    Code to Anthropic
  - on Windows, when kong-harnesses runs from Program Files, only
    administrators can change it and the folders above it

-o json prints the report as one JSON document with a schema_version and one
entry for each coding harness. -o yaml prints the same document as YAML.

--report prints a JSON report to attach to a support ticket. It includes
skipped checks, full paths, the kong-harnesses version and the platform.
For Claude Code it adds settings, shell variables and the Claude Code version. Each value that can hold a secret is replaced with <redacted>,
so you can attach the report as it is.

Without --inference, doctor sends no request to a model route, so each route
is "not checked", with the command or step that checks it. --inference sends one small
model request for each client in the request that the client sends: its
API, its model, its sign-in, the system trust store and the proxy. It checks
for a complete answer, streamed or not. The gateway and its provider bill
the request and can log it, so doctor says so first and, in a terminal, asks
before it sends. The prompt is "Reply with OK." and the request asks for at
most 16 tokens, but the gateway route can set a larger limit and bill for it.
It sends no files and no chat history, and a Responses request asks
the provider not to store the answer. It does not open a browser, retry, or
switch to another provider. For a coding harness that picks its model itself,
such as Claude Code without a gateway model, name the model with --model <id>.

Usage:
  kong-harnesses doctor [flags]

Examples:
  # Check the default profile and every coding harness it lists
  kong-harnesses doctor
  # Also send one small model request through Claude Code's route (this can cost money)
  kong-harnesses doctor --profile work --inference
  # Print a report to attach to a support ticket
  kong-harnesses doctor --profile work --report

Flags:
      --claude-config-dir folder   the Claude Code folder to use
  -h, --help                       help for doctor
      --inference                  send one small model request through each client's route; the gateway bills it and can log it
      --model string               with --inference, the model that the client sends, when it picks one itself
  -o, --output format              output format: text (the default), json, or yaml
  -p, --profile profile            the installed profile to use; KONG_HARNESSES_PROFILE sets it too
      --report                     print a JSON report to attach to a support ticket

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}