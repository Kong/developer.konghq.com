```ansi
Open a copy of a saved profile as JSON in your editor: VISUAL, else EDITOR,
else vi. --guided opens the review screen instead.
Use flags to change only the fields that you specify.

Save applies the changes to the coding harnesses that use this profile.

Usage:
  kong-harnesses profile edit <name> [flags]

Examples:
  # Edit a profile in your editor
  kong-harnesses profile edit <name>
  # Review a profile on screens
  kong-harnesses profile edit <name> --guided
  # Change the gateway URL
  kong-harnesses profile edit <name> --gateway-origin <url>

Flags:
      --advisor on|off                                      Claude Code's advisor tool: on|off, on when given alone
      --anthropic-telemetry on|off                          Claude Code usage metrics and feature-flag requests sent to Anthropic (it sends error reports only on a direct Anthropic API connection, so a profile sends none): on|off, on when given alone
      --audience uri                                        resource identifier of the gateway, as an absolute uri; the sign-in request sends it unless --audience-parameter is none, and the token's aud can differ, as with Entra ID
      --audience-parameter resource                         how the sign-in request sends the audience: resource, audience or none
      --auto-mode-gateway-check on|off                      Claude Code runs auto mode's check through the gateway: on|off, on when given alone
      --auto-updates on|off                                 Claude Code auto-updates: on|off, on when given alone
      --claude-config-dir folder                            the Claude Code folder to use
      --client-id id                                        OIDC client id (a public client, with no secret)
      --gateway-origin origin                               HTTPS address of the gateway (its origin), or http:// on localhost; a path, such as /ai/claude, goes to the profile's one route
      --gateway-settings-public-key-file file               Ed25519 public key PEM file for gateway settings
      --gateway-settings-refresh-interval-ms milliseconds   gateway settings refresh interval in milliseconds
      --gateway-settings-route path                         gateway settings path, such as /claude-policy
      --gateway-settings-timeout-ms milliseconds            gateway settings timeout in milliseconds
      --guided                                              change the profile on the review screen instead of in your editor
  -h, --help                                                help for edit
      --issuer url                                          OIDC issuer url
      --max-token-lifetime-seconds seconds                  longest token lifetime to accept, in seconds, from 365 to 86400; a renewed token must still have 360 seconds left when a client gets it
      --mcp-gateway-host host                               another host or host:port of your gateway that serves MCP servers and gets the same sign-in as the models, or the identity-provider sign-in with --sign-in subscription, where no port means HTTPS on 443; repeat for each
      --mcp-key-header name=header                          header that a --mcp-key-server server reads its key from, as name=header (default apikey); repeat for each
      --mcp-key-server name=/path                           MCP server that takes a key your administrator gives each developer, as name=/path on the gateway or name=URL; login asks for the key; repeat for each
      --mcp-oauth-server name=/path                         MCP server with its own OAuth sign-in, as name=/path on the gateway or name=URL; repeat for each
      --mcp-public-server name=/path                        MCP server that gets no sign-in from kong-harnesses, as name=/path on the gateway or name=URL; repeat for each
      --mcp-server name=/path                               MCP server that uses the same sign-in as the models, or the identity-provider sign-in with --sign-in subscription, as name=/path on the gateway or name=URL on a --mcp-gateway-host; repeat for each
      --model id                                            id of the model the coding harnesses start with; for Claude Code, repeat as <family>=<id> to give the opus, sonnet, haiku or fable family its own model, or as another id that names one family
      --prompt-cache lifetime                               prompt cache lifetime: off, 5m or 1h
      --provider provider                                   model provider: anthropic, bedrock, mantle, foundry
      --public-client-evidence deployment                   accept a provider whose discovery does not list none as a token endpoint auth method: deployment; it skips only that check, so first show on a test deployment that sign-in and renewal work without a client secret
      --redirect-uri url                                    local redirect url that the sign-in returns to
      --route-path route=path                               path that the gateway serves a route under, as route=path, such as anthropic-messages=/ai/claude; repeat for each route
      --scope scope                                         OIDC scope to request; repeat for each, at most 16
      --sign-in kind                                        kind of sign-in: static-key, a key from the administrator in place of an identity provider; or environment-key, the same key read from KONG_HARNESSES_STATIC_KEY on every call, for a CI job; or subscription, each developer's own Claude subscription, with --issuer, --client-id and --audience too; use oidc to sign in through an identity provider
      --tool-reference on|off                               Claude Code tool references: on|off, on when given alone

Global Flags:
      --client client     the one coding harness (client) to work on: claude-code
      --log-file path     write the debug log to this path instead of stderr
      --log-level level   the log level: trace, debug, info, warn, error; debug and trace also write the debug log (default error)
      --verbose           print every row of a report on a terminal, also the rows that say nothing changed, and every field of a profile to import
```
{:.no-copy-code}