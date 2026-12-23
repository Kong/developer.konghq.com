---
title: "Token Vault credentials manager"
content_type: reference
layout: reference
permalink: /identity/token-vault/credentials-manager/
products:
  - identity
  - konnect
works_on:
  - konnect
min_version:
  ai-gateway: '2.3'
tools:
  - konnect-api
  - kongctl

breadcrumbs:
  - /identity/
  - /identity/token-vault/

description: "Let users connect their third-party accounts to {{site.identity}} Token Vault from a self-service page that {{site.ai_gateway}} hosts."

api_specs:
    - konnect/ai-gateway

faqs:
  - q: Why does {{site.konnect_short_name}} report `AG103` or `AG105` for my data plane?
    a: |
      If {{site.konnect_short_name}} reports `AG103` or `AG105` in the [data plane's compatibility status](/api/konnect/ai-gateway/v1/#/operations/list-ai-gateway-nodes), check which routes the warnings refer to.
      {{site.ai_gateway_name}} overrides or omits some OIDC settings on Token Vault routes for browser sign-in.
      For example, the credentials manager page uses `session` so users can see the sign-in button before the `/login` route starts the authorization code flow.

related_resources:
  - text: "{{site.identity}} Token Vault"
    url: /identity/token-vault/
  - text: "{{site.identity}} Token Vault credentials"
    url: /identity/token-vault/credentials/
  - text: Manage connections in Token Vault credentials manager
    url: /how-to/manage-token-vault-connections/
---

Credentials manager is a self-service page that {{site.ai_gateway}} hosts at `<PROXY_URL>/vuc/<AUTH_STRATEGY_NAME>`.
Users can [connect their third-party accounts](/how-to/manage-token-vault-connections/) to Token Vault before an agent calls a tool, instead of [enrolling](/identity/token-vault/credentials/#credential-enrollment) the first time an agent needs a credential.
For example, if your [MCP servers](/ai-gateway/entities/ai-mcp-server/) use GitHub and Atlassian, users can authorize both providers on the same page and revoke either connection later.

## How credentials manager works

Users sign in with their work account through an [OIDC AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), not with a {{site.konnect_short_name}} account.
In credentials manager, each user sees the directory's enabled providers, connects the ones they need, and can delete a connection to revoke their stored credential.

Enabling credentials manager also enables [enrollment protection](/identity/token-vault/credentials/#enrollment-protection) for the linked Token Vault.
To complete enrollment, users must sign in with the account that requested the enrollment link.
Credentials manager signs users in through a browser, so it needs an OIDC strategy that supports the authorization code flow.
Your MCP servers can keep a separate strategy.

## Set up credentials manager

To set up credentials manager, you need the following:

* An {{site.ai_gateway}} with a [minimum supported data plane version](/ai-gateway/data-plane-version-compatibility/#set-the-minimum-supported-data-plane-version) of 2.3 or later.
* A [Token Vault data store](/ai-gateway/use-token-vault-with-github-mcp-server/#create-a-token-vault-data-store) on that gateway.
  The data store connects the gateway to your {{site.identity}} directory.
  It stores a reference to the private half of your [vault key](/identity/token-vault/credentials/#credential-storage-and-encryption), the key pair whose public key you registered on the directory.
* An enabled [provider](/identity/token-vault/#providers) that uses per-user OAuth credentials in the same directory.
* An [OpenID Connect (OIDC) AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) on the same gateway.
  The strategy needs a client ID for the [authorization code flow](/ai-gateway/openid-connect/#authorization-code-flow) through a [trusted IdP](/identity/token-vault/#trusted-idp). With no secret, the IdP must allow public clients and support Proof Key for Code Exchange (PKCE).
  A strategy that only validates bearer tokens can't sign users in to credentials manager.

### Register the redirect URL

In your IdP's application settings, register `<PROXY_URL>/vuc/<AUTH_STRATEGY_NAME>/login` as a redirect URL. The UI displays a pre-filled URL in your gateway > **Token Vault** tab > **Credentials manager** > **URL**.
Replace `<PROXY_URL>` with the proxy URL your users can reach and `<AUTH_STRATEGY_NAME>` with the OIDC strategy's `name`.

For example, if your strategy is named `credential-manager-oidc`, register `https://gateway.example.com/vuc/credential-manager-oidc/login`.
The [third-party provider's OAuth callback](/identity/token-vault/#providers) uses a separate URL, `https://gateway.example.com/_vault/callback`.

If your data plane listens on a different port from the public proxy, verify that the redirect URL uses the public port.
For example, if you forward HTTPS traffic from port `443` to `8443`, set [`KONG_PORT_MAPS`](/gateway/configuration/#port-maps) to `443:8443` on the data plane.

### Enable credentials manager

{% navtabs "enable-credential-manager" %}
{% navtab "Konnect API" %}

A [`PUT` request](/api/konnect/ai-gateway/v1/#/operations/update-ai-gateway-auth-strategy) replaces the whole strategy, so you send your existing OIDC strategy with two fields added: `datastores` and `token_vault`.

Set the following environment variables for the request:

* `KONNECT_TOKEN` is your [personal access token](/konnect-api/#personal-access-tokens).
* `AI_GATEWAY_ID` is your gateway ID.
* `AUTH_STRATEGY_NAME` is the name of your OIDC strategy, such as `credential-manager-oidc`.

Create an `auth-strategy.json` file with your strategy's current settings and the two new fields:

```json
{
  "name": "credential-manager-oidc",
  "display_name": "Credentials manager OIDC",
  "type": "openid-connect",
  "datastores": [
    { "name": "token-vault-datastore" }
  ],
  "token_vault": {
    "enable_credential_manager": true
  },
  "config": {
    "issuer": "https://YOUR-IDP-ISSUER",
    "client_id": ["YOUR-CLIENT-ID"],
    "client_secret": ["YOUR-CLIENT-SECRET"],
    "auth_methods": ["authorization_code", "session"],
    "scopes": ["openid"],
    "cache_tokens_salt": "YOUR-CACHE-SALT"
  }
}
```

* Keep every field your strategy already has.
  To see them, send a [`GET` request for the strategy](/api/konnect/ai-gateway/v1/#/operations/get-ai-gateway-auth-strategy), then remove `id`, `created_at`, `updated_at`, and `token_vault.storage` from the response.
* Replace `token-vault-datastore` with your Token Vault data store's name.
  If the strategy already references another data store, such as a `redis-ee` data store, keep it in `datastores`.
* Add `config.client_secret` yourself, and `config.http_proxy_authorization`, `config.https_proxy_authorization`, or `config.principals_cache.pepper` if your strategy uses them.
  The `GET` response never includes these values.

Send the file to update the strategy.
Replace `us` in the hostname with your {{site.konnect_short_name}} region.

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/auth-strategies/$AUTH_STRATEGY_NAME
method: PUT
status_code: 200
body_cmd: '@auth-strategy.json'
{% endkonnect_api_request %}
<!--vale on-->

Retrieve the [updated strategy](/api/konnect/ai-gateway/v1/#/operations/get-ai-gateway-auth-strategy).
Verify that `datastores` includes your Token Vault data store and `token_vault.enable_credential_manager` is `true`.

{% endnavtab %}
{% navtab "kongctl" %}

Use this method if kongctl already manages your OIDC strategy.
If the strategy is unmanaged, [adopt the strategy](/kongctl/declarative/adoption/#ai-gateway-children) first or use the {{site.konnect_short_name}} API or UI.

Edit the existing strategy in your [declarative configuration](/kongctl/declarative/).
Add your Token Vault data store to `datastores` and set `token_vault.enable_credential_manager` to `true`.
Keep the strategy's existing namespace, `ref`, `name`, OIDC settings, and other data store references.
If you adopted the strategy, its `ref` is the strategy's ID and `kongctl.namespace` is the namespace you adopted it into.

This example links `credential-manager-oidc` in the `ai-platform` namespace to `token-vault-datastore`.
Set `AI_GATEWAY_ID` to your gateway ID and the `OIDC_*` environment variables to the values from your existing strategy.
Use [`!secret`](/kongctl/declarative/secrets/) for the client secret.

```yaml
ai_gateway_auth_strategies:
  - ref: credential-manager-oidc
    kongctl:
      namespace: ai-platform
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: credential-manager-oidc
    display_name: Credentials manager OIDC
    type: openid-connect
    datastores:
      - name: token-vault-datastore
    token_vault:
      enable_credential_manager: true
    config:
      issuer: !env OIDC_ISSUER
      client_id:
        - !env OIDC_CLIENT_ID
      client_secret:
        - !secret {source: !env OIDC_CLIENT_SECRET}
      auth_methods:
        - authorization_code
        - session
      scopes:
        - openid
      cache_tokens_salt: !env OIDC_CACHE_TOKENS_SALT
```

If you manage the strategy under `ai_gateways[].auth_strategies`, update that entry in place.
[Authenticate kongctl](/kongctl/authentication/) and preview the changes to the strategy, replacing `gateway.yaml` with your configuration file.

```bash
kongctl diff --mode apply -f gateway.yaml
```

The preview can redact the value of `enable_credential_manager`.
If the preview shows only the expected changes to the OIDC strategy, apply the configuration.

```bash
kongctl apply -f gateway.yaml
```

Run the same `kongctl diff` command again to verify that there are no pending changes.

{% endnavtab %}
{% navtab "Konnect UI" %}

1. In the {{site.konnect_short_name}} sidebar, click **AI**.
1. In the AI sidebar, click [**Gateways**](https://cloud.konghq.com/ai-manager/v2/gateways).
1. Select your {{site.ai_gateway}}.
1. Click the **Token vault** tab.
1. In **Credentials manager**, click **Set up**.
   If **Set up** is unavailable, use **Set key reference** to configure the gateway's private key reference first.
1. From the **Auth strategy** dropdown menu, select your OIDC strategy.
   To create a strategy here instead, select **Create a new auth strategy** and enter your IdP's **Issuer URL**, **Client ID**, and **Client secret**.
1. Click **Set up**.
1. In **Credentials manager**, verify that **Status** is **Enabled**. Refresh the page if you don't see it.
1. Copy the **URL**.
1. Replace `<PROXY_URL>` with your proxy URL.

{% endnavtab %}
{% endnavtabs %}

### Share the credentials manager URL

The credentials manager URL is the redirect URL without the `/login` suffix.
For example, users sign in at `https://gateway.example.com/vuc/credential-manager-oidc`.

1. Open the credentials manager URL in a private browser window.
1. Click the sign-in button.
1. Verify that **Credential Providers** lists your enabled providers.
1. Share the URL and the [guide to managing provider connections](/how-to/manage-token-vault-connections/) with your users.

## Turn off credentials manager

Turn off credentials manager to take the self-service page offline.
Users can still enroll when an agent asks them to, and credentials they already connected keep working.

{% navtabs "disable-credential-manager" %}
{% navtab "Konnect API" %}

Update the strategy the same way you did in [Enable credentials manager](#enable-credentials-manager), but set `token_vault.enable_credential_manager` to `false` in `auth-strategy.json`:

```json
"token_vault": {
  "enable_credential_manager": false
}
```

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/auth-strategies/$AUTH_STRATEGY_NAME
method: PUT
status_code: 200
body_cmd: '@auth-strategy.json'
{% endkonnect_api_request %}
<!--vale on-->

{% endnavtab %}
{% navtab "kongctl" %}

In your declarative configuration, set `token_vault.enable_credential_manager` to `false` on the strategy:

```yaml
    token_vault:
      enable_credential_manager: false
```

Preview and apply the change:

```bash
kongctl diff --mode apply -f gateway.yaml
kongctl apply -f gateway.yaml
```

{% endnavtab %}
{% navtab "Konnect UI" %}

1. In the {{site.konnect_short_name}} sidebar, click **AI**.
1. In the AI sidebar, click [**Gateways**](https://cloud.konghq.com/ai-manager/v2/gateways).
1. Select your {{site.ai_gateway}}.
1. Click the **Token vault** tab.
1. In **Credentials manager**, open the **Actions** menu and click **Disable**.

{% endnavtab %}
{% endnavtabs %}

Users can no longer use the credentials manager page.
[Enrollment protection](/identity/token-vault/credentials/#enrollment-protection) stays on, if an MCP server or other entity still uses this strategy.
To also turn off enrollment protection, remove the Token Vault datastore from the strategy's `datastores`.
