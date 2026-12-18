---
title: "Token Vault"
content_type: reference
layout: reference
permalink: /identity/token-vault/
products:
  - identity
  - konnect
works_on:
  - konnect
tools:
  - konnect-api
  - kongctl

breadcrumbs:
  - /identity/

description: "Store third-party credentials with {{site.identity}} Token Vault"

api_specs:
    - konnect/kong-identity-principals
    - konnect/ai-gateway

related_resources:
  - text: Get started with the {{site.identity}} Token Vault
    url: /how-to/get-started-with-token-vault/
  - text: "{{site.identity}} Token Vault credentials"
    url: /identity/token-vault/credentials/
  - text: Authenticate to a GitHub MCP server with Token Vault and Okta
    url: /ai-gateway/use-token-vault-with-github-mcp-server/
  - text: Principals
    url: /identity/principals/
  - text: Directories
    url: /identity/directories/

faqs:
  - q: "Why should I use the {{site.identity}} Token Vault instead of connectors in LLM services?"
    a: |
      Connectors are client-owned: each time a user needs to connect an LLM to a service, they need to set up a connector inside each service. Token Vault makes the Gateway sit in front of any client. You can use different agents with a single credential store, with a way to revoke access locally. Using Token Vault prevents agents from accessing authorization tokens and provides a way of federating identities around corp IdP like Okta.  
---


The {{site.identity}} Token Vault is a {{ site.konnect_short_name }} built-in credential broker. 
It stores your users' credentials for third-party upstream services (for example, GitHub, Slack, 
or Workday) and releases them to {{ site.ai_gateway_name }} so agents can call those protected 
services on a user's behalf, without the agent ever holding the credential itself.

## Use cases

Set up the {{site.identity}} Token Vault in the following cases:

<!--vale off-->
{% table %}
columns:
  - title: Use case
    key: case
  - title: Examples
    key: examples
rows:
  - case: "Credentials brokering"
    examples: |
      * An agent calls a third-party API on a user's behalf, without ever touching the credentials
      * Token storage for future calls after a one-time OAuth
  - case: "Choose per-user vs. shared credentials"
    examples: |
      * Per-user: each principal keeps their own GitHub identity, enrolled and refreshed independently
      * Shared: an admin enrolls one Slack bot token once, released to any authorized caller
  - case: "Store and reuse different secret types"
    examples: |
      * Static API keys or tokens (`static_secret`)
      * Authorization code, with optional PKCE and dynamic client registration (DCR)
  - case: "Federate identity"
    examples: |
      Use Token Vault as a single broker for users authenticated with a corp IdP (like Okta), without provisioning them in {{site.identity}} first.
  - case: "Enforce auth governance"
    examples: |
      * Disable a provider as an enterprise kill switch
      * Audit credential releases without logging the credential itself
{% endtable %}
<!--vale on-->


## How Token Vault works

The following diagram shows how a request flows from a principal to a third-party credential provider through the {{site.identity}} Token Vault:

1. A principal (your users, agents, and applications) sends a request through {{site.ai_gateway}}.
1. {{site.ai_gateway}} routes the request to an MCP server or a Model Provider with a Token Vault provider attached for outbound authentication.
1. Token Vault verifies the caller's token with the trusted IdP, using the token's issuer (`iss`) and subject (`sub`) to identify the principal.
1. Token Vault releases the matching credential for the credential provider, such as GitHub or Slack. If the principal doesn't have a credential for that provider yet, {{site.ai_gateway}} returns an enrollment URL so they can connect their account first. The URL is a link for the MCP servers that support the [URL elicitation mode](https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation) and text for other clients. See [Credential enrollment](/identity/token-vault/credentials/#credential-enrollment).

The IdP token only identifies the principal. It never becomes the stored credential.

{% include diagrams/token-vault.md %}


The following table shows what using Token Vault brings to your authentication setup and flows:

<!--vale off-->
{% table %}
columns:
  - title: "Setup"
    key: aspect
  - title: Without Token Vault
    key: without
  - title: With Token Vault
    key: with
rows:
  - aspect: "**Where the credential lives**"
    without: |
      Stored separately by each connector or client, for example in its own database or encrypted configuration, and scoped to that one product.
    with: |
      Centralized in the vault, scoped to the org's {{site.identity}} directory.
  - aspect: "**Who manages it**"
    without: |
      Each connector/extension vendor, independently: no shared admin control across tools.
    with: |
      One admin surface, across every agent/client behind {{site.ai_gateway_name}}.
  - aspect: "**Reuse across agents**"
    without: |
      Not reusable. Claude's Slack connector token can't be used by Cursor or a custom agent. Each re-does its own OAuth consent.
    with: |
      One enrollment, reusable by any agent that calls through {{site.ai_gateway}}.
  - aspect: "**Revocation/audit**"
    without: |
      Depends entirely on that connector vendor's own tooling. May or may not be centrally visible.
    with: |
      Uniform audit trail and revocation regardless of which agent triggered the original consent.
{% endtable %}
<!--vale on-->

Token Vault operates under the following constraints:
* Only the {{site.ai_gateway}} can request credentials from Token Vault, and that connection is locked down over mutual TLS (mTLS): both sides prove their identity with certificates.
* Agents and MCP clients never call Token Vault directly: if an agent needs a credential, it has to go through the {{site.ai_gateway}}.
* Token Vault never queries the corporate IdP about a user. It only fetches the IdP's public keys (JWKS) to verify that:
  * The token's signature is valid.
  * The token was issued by the IdP that an admin set as trusted for that directory.

### The {{site.ai_gateway}} role

{{site.ai_gateway}} acts as a bridge between the user and the third-party service.

You attach policies to the {{site.ai_gateway}}, which is where you scope and enforce call behaviors. Token Vault doesn't hold any policies, it only verifies whose token this is and returns the matching credential if one exists. For example, in a workflow configured with Okta as the IdP, the {{site.ai_gateway}}:

1. Receives a caller's Okta-issued token.
1. Presents it to Token Vault to request a credential for a specific provider.
1. After it gets one back, it injects the credential into the actual outbound request to the third-party service.

By default, {{site.ai_gateway}} sends the credential in an `Authorization: Bearer` header. To use a different header or a query parameter, set [`config.upstream.auth.token_vault.credential.outbound`](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-config-upstream) on the AI MCP Server.

## Directory

The [{{site.identity}} directory](/identity/principals/) is the tenant boundary that scopes identities and access in Token Vault. To use Token Vault, you activate it in your directory with the `vault_enabled` flag.

The directory is also the encryption boundary for Token Vault.
After you enable Token Vault on your directory, register a public vault key on it by sending a `POST` request to the [`createVaultKey` endpoint](/api/konnect/kong-identity-principals/v2/#/operations/createVaultKey).
The vault key protects the credentials you store. See [Credential storage and encryption](/identity/token-vault/credentials/#credential-storage-and-encryption).
Trusted IdPs, providers, and credentials are all scoped to the directory, so no other directory can access them.

## Trusted IdP

The trusted IdP is what tells Token Vault whose tokens to trust. A {{site.identity}} admin configures a trusted IdP (for example, Okta) on the directory using the `issuer_url`, and optionally a `jwks_uri` ({{site.identity}} can automatically discover the `jwks_uri` from the IdP). 
A directory can have more than one trusted IdP, each identified by a unique `issuer_url`. Token Vault only accepts an IdP's tokens when you set `vault_access_enabled` to `true` on that trusted IdP (for example, your corporate IdP).

Token Vault verifies tokens and never queries the IdP about a user directly.
When it receives a token, it:

1. Checks that the token's signature matches the trusted IdP's published public keys, and confirms the IdP actually issued it. Only asymmetric signing algorithms (RS, PS, and ES families) are accepted.
1. Checks the token's expiry (`exp`) and not-before (`nbf`) claims.
1. Reads the subject already embedded in the token, to determine who it was issued to. By default, the subject is the `sub` claim.

Users don't need to exist in {{site.identity}} beforehand. Token Vault supports just-in-time (JIT) provisioning, also called automatic user provisioning, on its identity providers (IdPs). When `jit_provisioning_enabled` is `true` (the default) and no [{{site.identity}} principal](/identity/principals/) matches the token's issuer and subject, Token Vault creates one. Per-user credentials are stored for that principal.

To enable JIT provisioning in the {{site.konnect_short_name}} UI, go to **AI** > **Access Management** > **Identity Providers**, then create a new IdP or edit an existing one, and enable **Automatic user provisioning**.


To add a trusted IdP, send a `POST` request to the [`createTrustedIdp` endpoint](/api/konnect/kong-identity-principals/v2/#/operations/createTrustedIdp) endpoint. The `issuer_url` must be unique within the directory, so a `POST` reusing an existing issuer returns a `409`. The comparison ignores case and trailing slashes, so `https://example.com/` and `https://EXAMPLE.com` count as the same issuer. The request accepts the following body parameters:

<!--vale off-->
{% table %}
columns:
  - title: Parameter
    key: param
  - title: Required
    key: required
  - title: Description
    key: description
rows:
  - param: "`issuer_url`"
    required: Yes
    description: |
      The IdP's issuer URL. Must use `https` and can't include a query string or fragment. Token Vault only trusts subject tokens whose `iss` claim matches this value.
  - param: "`jwks_uri`"
    required: No
    description: |
      Where Token Vault fetches the IdP's public keys to verify token signatures. Must use `https`. If you omit it, {{site.identity}} discovers it from the issuer's `/.well-known/openid-configuration` document when a token is exchanged, and caches the result. When you create the trusted IdP, {{site.identity}} only checks that it can retrieve the IdP's signing keys.
  - param: "`display_name`"
    required: No
    description: |
      A human-readable name for the IdP.
  - param: "`vault_access_enabled`"
    required: No
    description: |
      Whether Token Vault accepts tokens from this IdP. Defaults to `false`: set it to `true` to use the IdP with Token Vault.
  - param: "`jit_provisioning_enabled`"
    required: No
    description: |
      Whether {{site.identity}} creates a principal just in time for a token subject that doesn't match an existing principal. Defaults to `true`.
  - param: "`jit.mapping.identifier`"
    required: No
    description: |
      The token claim that identifies the user. Defaults to `sub`.
{% endtable %}

A `PUT` on the [`updateTrustedIdp` endpoint](/api/konnect/kong-identity-principals/v2/#/operations/updateTrustedIdp) replaces the whole configuration, so omitted fields reset to their defaults. Use [`PATCH`](/api/konnect/kong-identity-principals/v2/#/operations/patchTrustedIdp) to change individual fields.
<!--vale on-->

## Providers

You connect third-party services by adding a provider to the {{site.identity}} Token Vault. This lets an organization centralize identities and shared connections in one place, instead of configuring each service separately in every agent or client.

{{site.identity}} provides templates to bind external services. The template supplies the third-party service's secret type, default OAuth endpoints, default scopes, and the credential placements the service supports.

To list the templates and their defaults, send a `GET` request to the [`listCredentialProviderTemplates` endpoint](/api/konnect/kong-identity-principals/v2/#/operations/listCredentialProviderTemplates). You create a provider by sending a `POST` request to the [`createVaultProvider` endpoint](/api/konnect/kong-identity-principals/v2/#/operations/createVaultProvider) with the following fields:

* `template_name`: The provider template to bind, listed in the following table.
* `name`: The custom name for this provider. Use it to tell apart several providers built from the same template. Must be unique in the directory, and match `^[a-zA-Z0-9_-]+$`.

When you register an OAuth app with the third-party service, set its redirect URI to the {{site.ai_gateway}}'s `/_vault/callback` endpoint, for example `https://gateway.example.com/_vault/callback`. For a local data plane, use `http://localhost:8000/_vault/callback`.

The following provider templates are available:

<!--vale off-->
{% table %}
columns:
  - title: Provider type
    key: provider
  - title: Value (`template_name`)
    key: value
  - title: Required parameters
    key: param
rows:
  - provider: "OAuth authorization code providers"
    value: |
      * `github`
      * `slack`
      * `atlassian`
      * `google`
    param: |
      `client_id` and `client_secret` of an app you own in the third-party service.
  - provider: "OAuth authorization code providers hosted on your own account or workspace"
    value: |
      * `snowflake`
      * `databricks`
    param: |
      `client_id`, `client_secret`, `authorization_endpoint`, and `token_endpoint`, using your account or workspace URLs. The template doesn't supply usable endpoints.
  - provider: "OAuth authorization code providers that support dynamic client registration (DCR)"
    value: |
      * `atlassian-rovo`
      * `datadog` (requires PKCE)
      * `miro` (requires PKCE)
    param: |
      None. Don't send a `client_id`: set `dcr_enabled` (it defaults to `true` for templates that ship a registration endpoint, such as `datadog` and `miro`), and {{site.ai_gateway}} registers the client with the provider on first use.
  - provider: "OAuth authorization code provider that isn't in the catalog"
    value: "`custom-oauth`"
    param: |
      `client_id`, `client_secret`, `authorization_endpoint`, and `token_endpoint`.
  - provider: "Provider that authenticates with a pre-issued API key or token in a header or query parameter"
    value: "`static_secret`"
    param: |
      None. You store the secret as a credential after creating the provider. `client_id` and `client_secret` aren't allowed.
{% endtable %}
<!--vale on-->


## Credentials

The {{site.identity}} Token Vault stores the credentials that providers use to connect to third-party services. For details on credential types, encryption, enrollment, static secrets, and credential management, see [Token Vault credentials](/identity/token-vault/credentials/).

## Set up Token Vault

To set up Token Vault:

1. Enable it on the directory.
1. Add a trusted IdP.
1. Add your first provider (see [Get started with the {{site.identity}} Token Vault](/how-to/get-started-with-token-vault/)).
1. [Register a vault key](/how-to/get-started-with-token-vault/#register-a-vault-key) to start using the provider.

To disable a provider without deleting it, for example as a kill switch, send a `PATCH` request to the [`updateVaultProvider` endpoint](/api/konnect/kong-identity-principals/v2/#/operations/updateVaultProvider) with `enabled: false`.

A [`PUT`](/api/konnect/kong-identity-principals/v2/#/operations/replaceVaultProvider) on the same endpoint also sets `enabled` to `false` if you omit it.

## Set up Credential Manager

{{site.ai_gateway_name}} hosts Credential Manager, a self-service page where users can connect their accounts before an agent calls a tool.
For example, if your [MCP servers](/ai-gateway/entities/ai-mcp-server/) use GitHub and Atlassian, users can authorize both providers on the same page and revoke either connection later.

### Prerequisites

* An {{site.ai_gateway}} with a [minimum supported data plane version](/ai-gateway/data-plane-version-compatibility/#set-the-minimum-supported-data-plane-version) of 2.3 or later.
* A [Token Vault data store](/ai-gateway/use-token-vault-with-github-mcp-server/#create-a-token-vault-data-store) on that gateway with a reference to the private key that matches your directory's public vault key.
* An enabled [provider](#providers) that uses per-user OAuth credentials in the same directory.
* An [OpenID Connect (OIDC) AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) on the same gateway.
  The strategy needs a client ID and client secret for the [authorization code flow](/ai-gateway/openid-connect/#authorization-code-flow) through a [trusted IdP](#trusted-idp).
  A strategy that only validates bearer tokens can't sign users in to Credential Manager.

### Register the redirect URL

In your IdP's application settings, register `<PROXY_URL>/vuc/<AUTH_STRATEGY_NAME>/login` as a redirect URL.
Replace `<PROXY_URL>` with the proxy URL your users can reach and `<AUTH_STRATEGY_NAME>` with the OIDC strategy's `name`.

For example, if your strategy is named `credential-manager-oidc`, register `https://gateway.example.com/vuc/credential-manager-oidc/login`.
The [third-party provider's OAuth callback](#providers) uses a separate URL, `https://gateway.example.com/_vault/callback`.

If your data plane listens on a different port from the public proxy, verify that the redirect URL uses the public port.
For example, if you forward HTTPS traffic from port `443` to `8443`, set [`KONG_PORT_MAPS`](/gateway/configuration/#port-maps) to `443:8443` on the data plane.

### Enable Credential Manager

Enabling Credential Manager also enables enrollment protection for the linked Token Vault.
To complete enrollment, users must sign in with the account that requested the enrollment link.
You can use a different strategy to protect your MCP servers.

{% navtabs "enable-credential-manager" %}
{% navtab "Konnect API" %}

Save your OIDC strategy's complete JSON request body as `auth-strategy.json`.
If you start from a [`GET` response](/api/konnect/ai-gateway/v1/#/operations/get-ai-gateway-auth-strategy), remove `id`, `created_at`, `updated_at`, and `token_vault.storage` if present.
Restore any write-only values, such as `config.client_secret`, from your original configuration.

Merge the following fields into `auth-strategy.json` at the same level as `config`.
Replace `token-vault-datastore` with your Token Vault data store's name and keep any other data store references.

```json
{
  "datastores": [
    { "name": "token-vault-datastore" }
  ],
  "token_vault": {
    "enable_credential_manager": true
  }
}
```

Set the following environment variables for the request.

* `KONNECT_TOKEN` is your [personal access token](/konnect-api/#personal-access-tokens).
* `AI_GATEWAY_ID` is your gateway ID.
* `AUTH_STRATEGY_NAME` is the name of your OIDC strategy, such as `credential-manager-oidc`.

Replace `us` in the hostname with your {{site.konnect_short_name}} region.
Send the complete file in a [`PUT` request to update the AI Auth Strategy](/api/konnect/ai-gateway/v1/#/operations/update-ai-gateway-auth-strategy).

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

This example links `credential-manager-oidc` to `token-vault-datastore`.
Set `AI_GATEWAY_ID` to your gateway ID and the `OIDC_*` environment variables to the values from your existing strategy.
Use [`!secret`](/kongctl/declarative/secrets/) for the client secret.

```yaml
ai_gateway_auth_strategies:
  - ref: credential-manager-oidc
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: credential-manager-oidc
    display_name: Credential Manager OIDC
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

1. In the {{site.konnect_short_name}} sidebar, click [**{{site.ai_gateway}}**](https://cloud.konghq.com/ai-manager/v2/gateways).
1. Select your {{site.ai_gateway}}.
1. In the {{site.ai_gateway}} sidebar, click **Token vault**.
1. In **Credentials manager**, click **Set up**.
   If **Set up** is unavailable, use **Set key reference** to configure the gateway's private key reference first.
1. From the **Auth strategy** dropdown menu, select your OIDC strategy, such as `credential-manager-oidc`.
1. Check that the **Redirect URL** matches the URL you registered with your IdP.
   Substitute your proxy URL for `<PROXY_URL>` when you compare the URLs.
1. Click **Set up**.
1. In **Credentials manager**, verify that **Status** is **Enabled**.
1. Copy the **URL**.
1. Replace `<PROXY_URL>` with your proxy URL.

{% endnavtab %}
{% endnavtabs %}

If {{site.konnect_short_name}} reports `AG103` or `AG105` in the [data plane's compatibility status](/api/konnect/ai-gateway/v1/#/operations/list-ai-gateway-nodes), check which routes the warnings refer to.
{{site.ai_gateway_name}} overrides or omits some OIDC settings on Token Vault routes for browser sign-in.
For example, the Credential Manager page uses `session` so users can see **Sign in** before the `/login` route starts the authorization code flow.

### Share the Credential Manager URL

The Credential Manager URL is the redirect URL without the `/login` suffix.
For example, users sign in at `https://gateway.example.com/vuc/credential-manager-oidc`.

1. Open the Credential Manager URL in a private browser window.
1. Click **Sign in**.
1. Sign in with your work account.
1. Verify that **Credential Providers** lists your enabled providers.
1. Share the URL and the [guide to managing provider connections](/how-to/manage-token-vault-connections/) with your users.

## Limitations

The following limitations apply to Token Vault:

* **Policy enforcement:** Token Vault isn't a policy enforcement point, only {{site.ai_gateway_name}} can enforce policies. Token Vault doesn't handle authorization logic.
* **Customer-managed encryption key:** You register a public key on the directory by sending a `POST` request to the [`createVaultKey` endpoint](/api/konnect/kong-identity-principals/v2/#/operations/createVaultKey) to encrypt Token Vault data. The key must be a PEM-encoded RSA (≥2048-bit) or EC (≥256-bit) key. The matching private key stays on the {{site.ai_gateway_name}}, so Kong can't decrypt stored credentials. A directory can hold up to 5 vault keys for rotation.
* **{{site.konnect_short_name}} only:** Token Vault isn't available for self-hosted/on-prem deployments. 
* **Unique issuer per trusted IdP:** Within a directory, each trusted IdP must have a distinct `issuer_url`.
* **No vault purge:** You can't disable Token Vault and delete all of its data in one step. Delete providers and credentials individually, or delete the directory.
