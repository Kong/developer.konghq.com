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
  ai-gateway: '2.2'

tags:
  - cli

breadcrumbs:
  - /kong-harnesses/

related_resources:
  - text: Sign in to {{ site.claude_code }} with kong-harnesses
    url: /kong-harnesses/sign-in/claude-code/
  - text: kong-harnesses profile create
    url: /kong-harnesses/profile/create/
  - text: kong-harnesses setup
    url: /kong-harnesses/setup/
  - text: kong-harnesses profile cleanup
    url: /kong-harnesses/profile/cleanup/
  - text: Serve Claude subscriptions and company Claude models on one {{site.ai_gateway}} base URL
    url: /ai-gateway/use-claude-subscriptions-with-ai-gateway/
---

A {{site.kong_harnesses}} profile is a JSON file that names the gateway, how developers sign in, and the {{ site.claude_code }} settings they get.
It doesn't contain secrets.
Create one for your developers, and each developer runs [`kong-harnesses setup`](/kong-harnesses/setup/) with the file or URL.

## Profile creation

1. For an identity provider sign-in, register a public [OIDC](/ai-gateway/openid-connect/) client with these settings:
   * No client secret
   * The authorization code flow with PKCE and refresh tokens
   * The redirect URI `http://localhost:9876/callback`

   See [Register kong-harnesses in your identity provider](/kong-harnesses/identity-provider/).
1. Choose a [provider mode](#provider-modes) and a [sign-in kind](#sign-in-kinds).
1. Run [`kong-harnesses profile create`](/kong-harnesses/profile/create/) on your own computer, which must trust the identity provider's certificate.
   It installs the profile there.
1. Try {{ site.claude_code }} settings on your computer.
   Save them in the profile with [`profile diff`](/kong-harnesses/profile/diff/) and [`profile pull`](/kong-harnesses/profile/pull/), or merge an existing settings file with [`profile import-settings`](/kong-harnesses/profile/import-settings/).
   Settings that can run commands need each developer's approval at `setup`, or `setup --approve-native-settings` in an onboarding script.
1. [Host the profile](#profile-hosting).

## Provider modes

`--provider` sets the API format that {{ site.claude_code }} uses with the gateway.
Use `anthropic` unless the gateway serves Claude only through Microsoft Foundry or Amazon Bedrock Mantle.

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
    picker: "The built-in models and the models that the gateway lists at `GET /v1/models`. When the gateway doesn't serve a model list, the picker shows the models listed in the profile."
  - mode: "`foundry`"
    model: "The Foundry deployment name"
    picker: "Only the models listed in the profile."
  - mode: "`mantle`"
    model: "The Bedrock model ID"
    picker: "Only the models listed in the profile."
{% endtable %}

To add a model:

* When the gateway serves a model list, add the model on the gateway in the `anthropic` mode.
  Developers see it in the next session.
  An ID without `claude` or `anthropic` in it also needs a model picker entry in the `GET /v1/models` response.
  Developers then run `profile apply` again.
* When the gateway doesn't serve a model list, and in the `foundry` and `mantle` modes, set the model variables in [`clients.claude-code.settings.env`](/kong-harnesses/profile-file/#settings) of the profile.
  Host the profile again.

`profile edit --model` changes only the starting model.

Each model ID needs an [AI Model](/ai-gateway/entities/ai-model/) on one gateway path, in the Anthropic format.
For `foundry`, see [Azure](/ai-gateway/use-claude-code-with-ai-gateway-azure/).
For `mantle`, see [Bedrock Mantle](/ai-gateway/route-openai-traffic-to-bedrock-mantle/).

## Sign-in kinds

The following table describes the different sign-in kinds:

{% table %}
columns:
  - title: "`--sign-in`"
    key: kind
  - title: Use
    key: use
rows:
  - kind: "Omitted"
    use: "Developers sign in through your identity provider."
  - kind: "`static-key`"
    use: "A key that you give each developer. The AI Model needs a `key-auth` [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/#api-key-authentication)."
  - kind: "`environment-key`"
    use: "A CI job reads the key from `KONG_HARNESSES_STATIC_KEY`. On Linux, set `XDG_RUNTIME_DIR`. In GitHub Actions, use `echo \"XDG_RUNTIME_DIR=$(mktemp -d)\" >> \"$GITHUB_ENV\"`."
  - kind: "`subscription`"
    use: "Each developer's own Claude subscription, in the `anthropic` mode. See [Serve Claude subscriptions](/ai-gateway/use-claude-subscriptions-with-ai-gateway/)."
{% endtable %}

## Private certificate authorities

Add a private CA of the gateway, the identity provider, or the profile server to the system trust store of every computer, for example through MDM.
Where you can't, set these instead:

* `NODE_EXTRA_CA_CERTS` in the `env` of each computer's {{ site.claude_code }} user settings, not in the profile.
* `SSL_CERT_FILE`, exported with the system roots and the CA, in the shells that run kong-harnesses and start {{ site.claude_code }}.

On macOS and Windows, also export `GODEBUG=x509sslcertoverrideplatform=1`.
`kong-harnesses doctor` checks the CA for each server.

## Profile hosting

Export the profile, and give developers the file or an HTTPS URL to it:

```sh
kong-harnesses profile get PROFILE_NAME -o json | jq '.profile' > PROFILE_NAME.json
```

{:.warning}
> Host the profile where only administrators can change it: the file decides where developers' sign-ins go.

The server must meet these requirements:

* It answers without a sign-in.
* It uses TLS 1.2 or later.
* It serves uncompressed `application/json` of at most 65,536 bytes.
* The URL doesn't have a query string.
* It redirects at most 3 times, within the same origin.

To change the profile, publish the new file at the same URL, and developers run `setup` again.
If the change alters the [security identity](/kong-harnesses/profile-file/#security-identity), developers run `kong-harnesses profile cleanup` first.
