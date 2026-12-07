---
title: "{{site.kong_harnesses}} profiles for administrators"
description: "Choose a provider mode and a sign-in kind, and create and host a {{site.kong_harnesses}} profile for the developers of your organization."
content_type: reference
layout: reference

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses

min_version:
  ai-gateway: '2.3'

tags:
  - cli

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Set up {{ site.claude_code }} with kong-harnesses
    url: /ai-gateway/set-up-claude-code-with-kong-harnesses/
  - text: kong-harnesses profile create
    url: /kong-harnesses/profile/create/
  - text: kong-harnesses setup
    url: /kong-harnesses/setup/
  - text: kong-harnesses profile cleanup
    url: /kong-harnesses/profile/cleanup/
  - text: Serve Claude subscriptions and company Claude models on one {{site.ai_gateway}} base URL
    url: /ai-gateway/use-claude-subscriptions-with-ai-gateway/
---

A {{site.kong_harnesses}} profile holds the connection settings for your [{{site.ai_gateway}}](/ai-gateway/): the gateway that agent CLIs call, the identity provider that developers sign in with, and the model that {{ site.claude_code }} starts with.
It doesn't contain secrets.
You create it once, and every developer runs [`kong-harnesses setup`](/kong-harnesses/setup/) with the same file or URL, which installs the profile, signs them in, and configures their agent CLIs.

Before you create the profile, choose a [provider mode](#provider-modes) and a [sign-in kind](#sign-in-kinds), and [trust any private CA](#private-certificate-authorities).

## Provider modes

`--provider` sets the API format that {{ site.claude_code }} uses with the gateway.
Use `anthropic` unless the gateway serves Claude only through Microsoft Foundry or Amazon Bedrock Mantle.
The `anthropic` mode is the default, and it's the only mode that reads the model list from the gateway, so you add models on the gateway and not in the profile.

{% table %}
columns:
  - title: Mode
    key: mode
  - title: "`--model` value"
    key: model
  - title: Models in the picker
    key: picker
rows:
  - mode: "`anthropic` (default)"
    model: "The model name that the gateway serves"
    picker: "The built-in models and the models that the gateway lists at `GET /v1/models`."
  - mode: "`foundry`"
    model: "The Foundry deployment name"
    picker: "Only the models listed in the profile."
  - mode: "`mantle`"
    model: "The Bedrock model ID"
    picker: "Only the models listed in the profile."
{% endtable %}

`profile create` sets every model role to the `--model` value.
To add a model in the `anthropic` mode, add it on the gateway.
If its ID contains `claude` or `anthropic` and `GET /v1/models` lists it, it appears in the next {{ site.claude_code }} session.
Any other ID requires a model picker entry in that response, and developers run `kong-harnesses profile apply PROFILE_NAME` again.
In the other modes, change the models with [`kong-harnesses profile edit PROFILE_NAME`](/kong-harnesses/profile/edit/), then [host the new file](#profile-hosting).

Every mode requires an [AI Model](/ai-gateway/entities/ai-model/) on the gateway for each model ID that the route accepts, all on one path.
{{ site.claude_code }} sends Anthropic Messages API requests to `/v1/messages`:

* Use the Anthropic format, set `config.route.model` to `body_param: model` with that ID as the only entry of `values`, and set `targets[].name` to the upstream deployment name or model ID.
* `foundry`: Point the AI Model at your Foundry deployment, as in [Route Claude CLI traffic through {{site.ai_gateway}} and Azure](/ai-gateway/use-claude-code-with-ai-gateway-azure/).
* `mantle`: Use a `bedrock` [AI Model Provider](/ai-gateway/entities/ai-model-provider/), set `targets[].config.endpoint_type: mantle`, and use `formats: [type: anthropic]`, as in [Route OpenAI traffic to Amazon Bedrock Mantle](/ai-gateway/route-openai-traffic-to-bedrock-mantle/).

## Sign-in kinds

By default, developers sign in through your identity provider, and the gateway checks their access token.
`--sign-in` selects another kind:

* `static-key`: A key that you give each developer, without `--issuer`, `--client-id`, or `--audience`.
* `environment-key`: A key read from `KONG_HARNESSES_STATIC_KEY` on every call, for a CI job, without the identity provider flags.
* `subscription`: Each developer's own Claude subscription, with the default sign-in flags.
  It requires the `anthropic` mode, and the profile can't list gateway [MCP](/ai-gateway/mcp/) servers.
  See [Serve Claude subscriptions and company Claude models](/ai-gateway/use-claude-subscriptions-with-ai-gateway/).

A key profile requires a `key-auth` [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/#api-key-authentication) on the AI Model that accepts the key and hides it from the model provider.
In the `anthropic` mode, {{ site.claude_code }} sends the key in `Authorization: Bearer` and `x-api-key`, and in the other modes only in `Authorization: Bearer`.

On Linux, {{site.kong_harnesses}} requires `XDG_RUNTIME_DIR` for its locks, which most CI containers don't set.
In GitHub Actions, add this step before the first step that runs {{site.kong_harnesses}}:

```yaml
- run: echo "XDG_RUNTIME_DIR=$(mktemp -d)" >> "$GITHUB_ENV"
```

## Private certificate authorities

When the gateway, identity provider, or profile server uses a private certificate authority (CA), add the CA to the system trust store of each developer's computer and your own, for example through MDM.
{{site.kong_harnesses}}, {{ site.claude_code }} (see [network configuration](https://code.claude.com/docs/en/network-config)), and the sign-in browser all read it.

When you can't change the system trust store, set the CA for each program:

* {{ site.claude_code }}: Set `NODE_EXTRA_CA_CERTS` to the CA file in the `env` block of its user settings.
  `profile apply` doesn't set it.
* {{site.kong_harnesses}}: Export `SSL_CERT_FILE` as a bundle with the public root CAs of the system and each private CA.
  Export it in the shell that runs {{site.kong_harnesses}} and in the shell that starts {{ site.claude_code }}.
  On macOS and Windows, also export `GODEBUG=x509sslcertoverrideplatform=1`, which makes the file replace the system trust store.

Then run `kong-harnesses doctor`, which checks the CA bundle for each server.

## Profile creation

Run [`kong-harnesses profile create`](/kong-harnesses/profile/create/) on your own computer, which saves and installs the profile there.
Before you run it:

* Register a public [OIDC](/ai-gateway/openid-connect/) client with your identity provider, without a client secret, for the authorization code flow with [PKCE](https://www.rfc-editor.org/rfc/rfc7636) (S256) and refresh tokens.
  Register `http://localhost:9876/callback`, or another loopback URI that you pass with `--redirect-uri`.
  For an Okta example, see [Set up {{ site.claude_code }} with kong-harnesses](/ai-gateway/set-up-claude-code-with-kong-harnesses/).
* Make sure that your computer trusts the identity provider's certificate, because `profile create` reads its OIDC discovery endpoints, and that developers' computers trust the `--gateway-origin` certificate.

If `setup` can't test a gateway route that matches only on a header that the agent CLI sends, developers run it with `--skip-route-check`.

## {{ site.claude_code }} settings

A profile holds the {{ site.claude_code }} [settings](https://code.claude.com/docs/en/settings) that developers get, in [`clients.claude-code.settings`](/kong-harnesses/profile-file/#settings).
[`profile apply`](/kong-harnesses/profile/apply/) writes them to the user settings, in `~/.claude/settings.json` or in `settings.json` under `CLAUDE_CONFIG_DIR`.
It remembers that folder for the profile, so later commands for the profile use it without `CLAUDE_CONFIG_DIR`, and `--claude-config-dir` chooses another folder.
To see the changes first, run `kong-harnesses profile apply PROFILE_NAME --dry-run`.

To build the settings, try them in {{ site.claude_code }} on your own computer, and save them in the profile:

1. Change the settings in {{ site.claude_code }}.
1. Run [`kong-harnesses profile diff PROFILE_NAME`](/kong-harnesses/profile/diff/) to see what changed since the last apply.
1. Run [`kong-harnesses profile pull PROFILE_NAME`](/kong-harnesses/profile/pull/) to save the changes in the profile, or name only the settings to save, such as `permissions.deny`.
1. [Host the new file](#profile-hosting).

To start from an existing settings file, merge it into the profile with [`kong-harnesses profile import-settings`](/kong-harnesses/profile/import-settings/).

Settings that can run commands, contact other hosts, or install plugins need each developer's approval at a terminal.
In an onboarding script, `setup --approve-native-settings` approves them.

## Profile hosting

Export the installed profile, and give the file to developers or host it at an HTTPS URL:

```sh
kong-harnesses profile get PROFILE_NAME -o json | jq '.profile' > PROFILE_NAME.json
```

{:.warning}
> Host the profile where only administrators can change it.
> Anyone who can change the file can send developers' sign-ins somewhere else, because the file sets the gateway and identity provider.

{{site.kong_harnesses}} doesn't send cookies or credentials, so the server must answer without a sign-in, over TLS 1.2 or later, with a certificate that the system trust store trusts.
The response must be uncompressed `application/json` of at most 65,536 bytes, and the URL can't have a query string or fragment.
{{site.kong_harnesses}} follows at most 3 redirects, all to the same origin.
Use `--auto-approve` with `setup` only in an onboarding script that your organization controls, because it skips the developer's check of the gateway and the identity provider.
It doesn't approve the {{ site.claude_code }} settings that need approval.

To change the profile, publish the new file at the same URL, and developers run `setup` again.
If the change alters the [security identity](/kong-harnesses/profile-file/#security-identity), `setup` stops while an agent CLI still uses the old profile.
Developers run `kong-harnesses profile cleanup` and then `setup` again, which signs them in again.
