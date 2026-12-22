---
title: 'OpenID Connect'
name: 'OpenID Connect'

content_type: plugin
tier: enterprise
publisher: kong-inc
description: 'Integrate {{site.base_gateway}} with a third-party OpenID Connect provider'

products:
    - gateway
    - identity

works_on:
    - on-prem
    - konnect

topologies:
  on_prem:
    - hybrid
    - db-less
    - traditional
  konnect_deployments:
    - hybrid
    - cloud-gateways
    - serverless
icon: openid-connect.png

categories:
  - authentication

search_aliases:
  - oidc
  - oauth2
  - openid-connect
  - idp
  - identity provider

tags:
  - authentication

related_resources:
  - text: OpenID Connect in {{site.base_gateway}}
    url: /gateway/openid-connect/
  - text: Authentication in {{site.base_gateway}}
    url: /gateway/authentication/
  - text: OpenID Connect tutorials
    url: /how-to/?query=openid-connect
  - text: Conditional expressions for plugins
    url: /gateway/plugins/conditions/
  - text: CEL expressions for plugins
    url: /gateway/plugins/expressions/

examples_groups:
  - slug: identity
    text: Using Kong Identity
  - slug: authentication
    text: Authentication flows and grants
  - slug: client-auth
    text: Client authentication
  - slug: authorization
    text: Authorization
  - slug: providers
    text: Common provider configurations
  - slug: fapi
    text: Financial-grade API
  - slug: other
    text: Other examples

basic_examples: false

notes: |
  In Serverless gateways, only the `cookie` config session storage is supported.


faqs:
  - q: Why does the OIDC plugin not use cached tokens with the client credentials grant, and instead connects to the IdP on every request?
    a: |
      Token caching doesn't work if both `client_credentials` and `password` are set as auth methods in the [`config.auth_methods`](/plugins/openid-connect/reference/#schema--config-auth-methods) parameter, and credentials are sent using the `Authorization: Basic` header. 
      
      In this scenario, either authentication method could match, but the plugin prioritises the password grant, based on its [order of precedence](#authentication-flows-and-grants).
      To resolve this caching issue, make sure you only have the `client_credentials` method enabled.
  - q: Is it possible to avoid using a token from a cache that is almost expired?
    a: |
      Yes. You'll need to adjust the following settings:
      * Access token lifetime, configured in the IdP.
      * Max time-to-live for the OIDC plugin cache, configured using [`config.cache_ttl_max`](/plugins/openid-connect/reference/#schema--config-cache-ttl-max) and with [`config.cache_tokens`](/plugins/openid-connect/reference/#schema--config-cache-tokens) set to `true`.

      Set the max TTL on the Kong side based on the lifetime of the access token in the IdP. 
      
      For example, if the access token lifetime is 180 seconds and you want to get a new token 15 seconds before the access token expires,
      you would set `config.cache_ttl_max=165`.
  - q: Can one OIDC plugin support JWT token validation for multiple IdPs?
    a: |
      Yes, but since the OIDC plugin only accepts one issuer URL, this requires some extra configuration.

      You can verify tokens issued by multiple IdP using the [`extra_jwks_uris`](/plugins/openid-connect/reference/#schema--config-extra-jwks-uris) configuration option with the following considerations:

      * Since the plugin only accepts a single issuer, any `iss` claim verification will fail for tokens that come from a different IdP than the one that was used in the issuer configuration option. Add all issuers as they appear in the `iss` claims of your tokens to the [`config.issuers_allowed`](/plugins/openid-connect/reference/#schema--config-issuers-allowed) setting.
      * If you change the `extra_jwks_uris` value, the plugin fetches the discovery data for the new value on the next request; you don't need to clear the cache manually. To remove the old cache entries immediately, use the [Delete a Discovery Cache Object](/plugins/openid-connect/api/#/operations/deleteDiscoveryCache) endpoint.

      You can also use [token exchange](#token-exchange), which allows exchanging an existing security token for a new one.

      See the [OIDC multi-IdP](/plugins/openid-connect/multi-idp/) reference for more detail.
  - q: How do I enable the Proof Key for Code Exchange (PKCE) extension to the authorization code flow in the OIDC plugin?
    a: |
      The OIDC plugin supports PKCE out of the box, so you don't need to configure anything. 
      When [`config.auth_methods`](/plugins/openid-connect/reference/#schema--config-auth-methods) is set to `authorization_code`, the plugin sends the required `code_challenge` parameter automatically with the authorization code flow request. 
      
      If the IdP connected to the plugin enforces PKCE, it will be used during the authorization code flow. 
      If the IdP doesn't support or enforce PCKE, it won't be used.
 
min_version:
  gateway: '1.0'
---

The OpenID Connect (OIDC) plugin lets you integrate {{site.base_gateway}} with an identity provider (IdP).
This plugin can be used to implement {{site.base_gateway}} as a proxying [OAuth 2.0](https://tools.ietf.org/html/rfc6749) resource server 
(RS) and as an OpenID Connect relying party (RP) between the client and the upstream service.

## What does OpenID Connect do?

OpenID Connect provides a way to form a **federation** with **identity providers (IdPs)**. 
Identity providers are third parties that store account credentials. 
If an identity provider authenticates a user to an application, the application trusts that provider and allows access to the user. This shifts the responsibility of authentication from the application to the identity provider. {{site.konnect_short_name}} provides [{{site.identity}}](/identity/), a managed {{site.base_gateway}} native IdP provider.

Besides delegating responsibility to an identity provider, OpenID Connect also makes single sign-on possible without storing any credentials on a user’s local machine.

## What does Kong’s OpenID Connect plugin do?

The OpenID Connect plugin enables you to integrate OpenID Connect with {{site.base_gateway}} without having to write custom integrations.
Instead of manually writing code for OpenID Connect within an upstream service, you can place {{site.base_gateway}} in front of the upstream service and have {{site.base_gateway}} handle authentication.
This separation lets developers focus on the business logic within their application, easily swap out upstream services while preserving authentication at the front door, and effortlessly spread the same authentication to new upstream services.

Unlike other authentication types like Key Auth and Basic Auth, with OpenID Connect you don't need to manage user credentials directly. 
Instead, you can offload the task to a trusted identity provider of your choice.

## Discovery cache
When you configure `config.issuer` in the OIDC plugin, {{site.base_gateway}} automatically retrieves the provider’s discovery metadata. 
The OIDC plugin stores the metadata as a discovery cache object and uses the cache to avoid repeated fetches. This cache includes the discovery document endpoints, JWKS keys, and the token endpoint. 

{{site.base_gateway}} uses the discovery cache whenever validation needs issuer metadata. The cache behaves in the following way:
- Discovery data is stored in the **{{site.base_gateway}} database** when using DB mode, or in **worker memory** when using DB‑less mode.  
- The cache TTL (time-to-live) is managed by the {{site.base_gateway}} [`db_cache_ttl`](/gateway/configuration/#db-cache-ttl) configuration setting. The default value is `0`, which means that cached entries never expire. Entries are invalidated when their configuration changes. When you use DB-less mode, the cache also doesn't expire; it is invalidated when the configuration is synced. To clear the discovery cache manually, use the [DELETE endpoints in the Admin API](/plugins/openid-connect/api/#/operations/deleteAllDiscoveryCache/).  

   {:.info}
   > **Note:** The plugin parameter `config.cache_ttl` applies to the plugin's own caches, such as token caching, not to the discovery cache.
- If a request requires discovery information that isn't in the cache, the plugin attempts to “rediscover” it using the value in `config.issuer`. After a rediscovery occurs, no further rediscovery attempts are made until the time period defined in `config.rediscovery_lifetime` has elapsed, which helps avoid excessive requests to the identity provider.  
- If a JWT can't be validated due to missing discovery data, and a rediscovery request returns a non‑2xx status code, the plugin falls back to using any sufficient discovery information that remains in the cache.

### Manually clear discovery cache

To manually clear discovery cache entries, you can use the Admin API DELETE endpoints for the OpenID Connect plugin. These endpoints let you:
* Delete a JWKS
* Delete all caches or a specific cache

Refer to the [OIDC API reference](/plugins/openid-connect/api/) for details.

## Supported flows and grants

The OpenID Connect plugin suits many different use cases and extends other plugins 
such as [JWT](/plugins/jwt/) (JSON Web Token), [ACL](/plugins/acl/), and [0Auth 2.0](/plugins/oauth2/).
The most common use case is the [authorization code flow](#authorization-code-flow).

### Authentication flows and grants

The OIDC plugin supports several types of credentials and grants.

You can configure multiple auth grants or flows on the plugin.
The plugin searches for credentials in the following order of precedence:

1. [Session authentication](#session-authentication-workflow)
2. [JWT access token authentication](#jwt-access-token-authentication-flow)
3. [Kong OAuth token authentication](#kong-oauth-token-authentication-flow)
4. [Introspection authentication](#introspection-authentication-flow)
5. [User info authentication](#user-info-authentication-flow)
6. [Refresh token grant](#refresh-token-grant-workflow)
7. [Password grant](#password-grant-workflow) (username and password)
8. [Client credentials grant](#client-credentials-grant-workflow)
9. [Authorization code flow](#authorization-code-flow) (with client secret or PKCE)

Once it finds a set of credentials, the plugin stops searching, and won't look for any further credential types.
This precedence order is hardcoded and can't be changed.

Multiple grants may share the same credentials. For example, both the password and client credentials grants can use 
basic authentication through the `Authorization` header.

#### Session authentication workflow

The OpenID Connect plugin can issue a session cookie that can be used for further session authentication. 
To make OpenID Connect issue a session cookie, you need to first authenticate with one of the other grants or flows that this plugin supports. 
For example, the [authorization code flow](#authorization-code-flow) demonstrates session authentication when it uses the redirect login action.

The session authentication portion of the flow works like this:

{% include_cached plugins/oidc/diagrams/session.md %}

Set up session auth:
* [Plugin configuration example](/plugins/openid-connect/examples/session-auth/)
* [Session auth tutorial with Keycloak](/how-to/configure-oidc-with-session-auth/)

#### JWT access token authentication flow

For legacy reasons, the stateless `JWT Access Token` authentication is named `bearer` (see [`config.auth_methods`](/plugins/openid-connect/reference/#schema--config-auth-methods)). 
Stateless authentication means that the signature verification uses the identity provider to publish public keys and the standard claims verification, for example `exp` (expiry). 
The client may receive the token directly from the identity provider or by other means.

{% include_cached plugins/oidc/diagrams/jwt-access-token.md %}

Set up JWT access token auth:
* [Plugin configuration example](/plugins/openid-connect/examples/jwt-access-token/)
* [JWT access token auth tutorial with Keycloak](/how-to/configure-oidc-with-jwt-auth/)

#### Kong OAuth token authentication flow

The OpenID Connect plugin can verify the tokens issued by the [OAuth 2.0 plugin](/plugins/oauth2/).
This is very similar to third party identity provider issued [JWT access token authentication](#jwt-access-token-authentication-flow) or [introspection authentication](#introspection-authentication-flow):

{% include_cached plugins/oidc/diagrams/kong-oauth2.md %}

Set up Kong OAuth2 token auth:
* [Plugin configuration example](/plugins/openid-connect/examples/kong-oauth-token/)
* [Kong OAuth token tutorial with Keycloak](/how-to/configure-oidc-with-kong-oauth2/)

#### Introspection authentication flow

As with [JWT access token authentication](#jwt-access-token-authentication-flow), 
the introspection authentication relies on a bearer token that the client has already gotten from somewhere. 
The difference between introspection and stateless JWT authentication is that the plugin needs to call the introspection endpoint of the identity provider to find out whether the token is valid and active. 
This makes it possible to issue opaque tokens to the clients.

{% include_cached plugins/oidc/diagrams/introspection.md %}

Set up introspection auth:
* [Plugin configuration example](/plugins/openid-connect/examples/introspection-auth/)
* [Introspection auth tutorial with Keycloak](/how-to/configure-oidc-with-introspection/)

#### User info authentication flow

The user info authentication uses OpenID Connect standard user info endpoint to verify the access token.
In most cases, you would use [introspection authentication](#introspection-authentication-flow) instead of user info, as introspection is meant for retrieving information from the token itself, whereas the user info endpoint is meant for retrieving information about the user to whom the token was given. 
The flow is almost identical to introspection authentication:

{% include_cached plugins/oidc/diagrams/user-info.md %}

Set up user info auth:
* [Plugin configuration example](/plugins/openid-connect/examples/user-info-auth/)
* [User info auth tutorial with Keycloak](/how-to/configure-oidc-with-user-info-auth/)

#### Refresh token grant workflow

The refresh token grant can be used when the client has a refresh token available. 
There is a caveat with this: in general, identity providers only allow the refresh token grant to be executed with the same client that originally got the refresh token, and if there is a mismatch, it may not work. 
The mismatch is likely when the OpenID Connect plugin is configured to use one client, and the refresh token is retrieved with another. 

The grant itself is very similar to the [password grant](#password-grant-workflow) and
the [client credentials grant](#client-credentials-grant-workflow):

{% include_cached plugins/oidc/diagrams/refresh-token.md %}

Set up refresh token auth:
* [Plugin configuration example](/plugins/openid-connect/examples/refresh-token/)
* [Refresh token auth tutorial with Keycloak](/how-to/configure-oidc-with-refresh-token/)

#### Password grant workflow

Password grant is a **legacy** authentication grant. 
This is a less secure way of authenticating end users than the authorization code flow, because, for example, the passwords are shared with third parties.

{% include_cached plugins/oidc/diagrams/password.md %}

Set up password grant auth:
* [Plugin configuration example](/plugins/openid-connect/examples/password/)
* [Password grant tutorial with Keycloak](/how-to/configure-oidc-with-password-grant/)

#### Client credentials grant workflow

The client credentials grant is very similar to the [password grant](#password-grant-workflow).
The most important difference is that the plugin itself doesn't try to authenticate, and instead 
forwards the credentials passed by the client to the identity server's token endpoint.

{% include_cached plugins/oidc/diagrams/client-credentials.md %}

Set up client credentials grant auth:
* [Plugin configuration example](/plugins/openid-connect/examples/client-credentials/)
* [Client credentials grant tutorial with Keycloak](/how-to/configure-oidc-with-client-credentials/)
* [Dynamically set upstream based on the authenticated caller with Datakit](/how-to/configure-oidc-datakit-upstream-routing/)
* [Dynamically set host based on the authenticated caller with Datakit](/how-to/configure-oidc-datakit-host-routing/)

#### Authorization code flow

The authorization code flow is the three-legged OAuth/OpenID Connect flow.
The following sequence diagram describes the participants and their interactions
for this scenario, including the use of session cookies:

{% include_cached plugins/oidc/diagrams/auth-code.md %}

{:.info}
> If using PKCE, the identity provider *must* contain the `code_challenge_methods_supported` object 
in the `/.well-known/openid-configuration` issuer discovery endpoint response, as required by 
[RFC 8414](https://www.rfc-editor.org/rfc/rfc8414.html).
If it's not included, the PKCE `code_challenge` query parameter won't be sent.

Set up the auth code flow:
* [Plugin configuration example](/plugins/openid-connect/examples/authorization-code/)
* [Authorization code tutorial with Keycloak](/how-to/configure-oidc-with-auth-code-flow/)
* [Configure OpenID Connect with the authorization code flow and Okta](/how-to/configure-oidc-with-auth-code-flow-and-okta/)

### Authorization

The OpenID Connect plugin has several options for performing coarse-grained authorization:

1. [Claims-based authorization](#claims-based-authorization)
2. [ACL plugin authorization](#acl-plugin-authorization)
3. [Consumer authorization](#consumer-authorization)
4. [Consumer Group authorization](#consumer-group-authorization) {% new_in 3.12 %}
5. [CEL-based authorization using token claims](#cel-based-authorization-using-token-claims) {% new_in 3.17 %}

#### Claims-based authorization

Claims-based authorization uses a pair of options to manage claims verification during authorization.
The pair can be any of:

1. [`config.scopes_claim`](/plugins/openid-connect/reference/#schema--config-scopes-claim) and 
[`config.scopes_required`](/plugins/openid-connect/reference/#schema--config-scopes-required)
2. [`config.audience_claim`](/plugins/openid-connect/reference/#schema--config-audience-claim) and 
[`config.audience_required`](/plugins/openid-connect/reference/#schema--config-audience-required)
3. [`config.groups_claim`](/plugins/openid-connect/reference/#schema--config-groups-claim) and 
[`config.groups_required`](/plugins/openid-connect/reference/#schema--config-groups-required)
4. [`config.roles_claim`](/plugins/openid-connect/reference/#schema--config-roles-claim) and 
[`config.roles_required`](/plugins/openid-connect/reference/#schema--config-roles-required)

In each parameter pair, the `*_claim` parameter points to a source, and the `*_required` parameter defines a set of claims values to check against.

Claims-based auth adheres to the following rules:
* You can validate a maximum of 4 claims at the same time
* You can [traverse an array or object for the claim name](#claim-type)
* You can validate multiple values of the same claim [using `OR` and `AND` logic](#claim-requirements)

Both the claim type and the required claim content take an array of string elements.

Set up claims-based auth:
* [Plugin configuration example](/plugins/openid-connect/examples/claims-based-auth/)
* [Claims-based auth tutorial with Keycloak](/how-to/configure-oidc-with-claims-based-auth/)

##### Claim type

For the claim type (for example, `config.groups_claim`), the array is a list of JSON objects listed in nested order. 
The plugin uses the order of the items in the array to look up data in a JSON payload.

The value of a claim can be:

* A space-separated string (common for scope claims)
* An JSON array of strings (common for groups claims)
* A simple value, such as a string

For example, let's look at the following sample payload, where `groups` is nested inside `user`:

```json
{
    "user": {
        "name": "alex",
        "groups": [
            "employee",
            "marketing"
        ]
    }
}
```

In this case, you would use `config.groups_claim` to traverse to the groups you need, where `groups` is the JSON object that contains the list of groups:

```yaml
config:
  groups_claim:
  - user
  - groups
```

##### Claim requirements

The `config.*_required` parameters (for example, `config.groups_required`) are arrays that allow logical `AND`/`OR` types of checks:

* `AND`: Space-separated values

  This claim has to have both `employee` AND `marketing`:

  ```yaml
  config:
    groups_required:
    - employee marketing
  ```

  In an Admin API request, it would look like this:

  ```sh
  --data 'config.scopes_required=employee marketing'
  ```

* `OR`: Values in separate array indices

  This claim has to have either `employee` OR `marketing`:

  ```yaml
  config:
    groups_required:
    - employee
    - marketing
  ```

  In an Admin API request, it would look like this:
  ```sh
  --data 'config.scopes_required=employee' \
  --data 'config.scopes_required=marketing'
  ```

#### ACL plugin authorization

The OpenID Connect plugin can be integrated with the [ACL plugin](/plugins/acl/), which provides access control functionality in the form of allow and deny lists.

You can also pair ACL-based authorization with {{site.base_gateway}} Consumer authorization.

Set up ACL auth:
* [Plugin configuration example](/plugins/openid-connect/examples/acl-auth/)
* [Session auth tutorial with Keycloak](/how-to/configure-oidc-with-acl-auth/)

#### Consumer authorization

You can use {{site.base_gateway}} [Consumers](/gateway/entities/consumer/) for authorization and dynamically map claim values to Consumers. 
This means that we restrict the access to only those that do have a matching Consumer. 
Consumers can have ACL groups attached to them and be further authorized with the [ACL plugin](/plugins/acl/).

Set up Consumer auth:
* [Plugin configuration example](/plugins/openid-connect/examples/consumer-auth/)
* [Consumer auth tutorial with Keycloak](/how-to/configure-oidc-with-consumers/)

#### Consumer Group authorization {% new_in 3.12 %}

You can use {{site.base_gateway}} [Consumer Groups](/gateway/entities/consumer-group/) for authorization and dynamically map claim values to Consumer Groups. 
This means that we restrict the access to only those that do have a matching Consumer Group. 

Set up Consumer Group auth:
* [Plugin configuration example](/plugins/openid-connect/examples/consumer-group-auth/)
* [Consumer Group auth tutorial with Keycloak](/how-to/configure-oidc-with-consumer-groups/)

#### CEL-based authorization using token claims {% new_in 3.17 %}

After the OIDC plugin has validated a caller's token, a [CEL expression](/gateway/plugins/expressions/) can read that token's claims through `access_token.claims`.

This is useful when your IdP already records what each caller is entitled to, such as their tier, team, or roles.
The expression reads those claims directly, so you don't have to map each caller to a Consumer, Consumer Group, or Principal.

You can access the claims in any of the following places:

* A plugin's [`condition`](/gateway/plugins/conditions/) field, to run or skip that plugin per request.
* The [ACL plugin](/plugins/acl/)'s `allow_when` or `deny_when` fields, to allow or deny the request itself.
* A plugin's [`expressions`](/gateway/plugins/expressible-fields/) object, to compute a config field per request, such as a rate limit or its counter key.

For example, the following condition runs a plugin only for callers whose token has a `tier` claim set to `free`:

```yaml
condition: 'has(access_token.claims.tier) && access_token.claims.tier == "free"'
```

Keep the following in mind when you read claims:

* The OpenID Connect plugin must run before the plugin that reads the claims, because it exposes them only after it validates the token.
  By default, it runs before the ACL and Rate Limiting plugins.
* Nested claims keep their structure.
  For example, read the `realm_access.roles` claim as `access_token.claims.realm_access.roles`.
* `has()` only checks the last element of a path, so check each level that might be absent.
  For example, use `has(access_token.claims.realm_access) && has(access_token.claims.realm_access.roles) && "editor" in access_token.claims.realm_access.roles`.
* A claim name that contains a hyphen needs the index form, for example `access_token.claims["other-claim"]`.
* If you set [`config.verify_signature`](/plugins/openid-connect/reference/#schema--config-verify-signature) to `false`, {{site.base_gateway}} still exposes the claims but doesn't verify that the token is genuine.

The `access_token.token` field contains the raw bearer token.

{:.warning}
> Don't write `access_token.token` to a log, a header, or any other place outside {{site.base_gateway}}, because it contains the caller's credential.

For more information about the available fields, see [CEL expressions for plugins](/gateway/plugins/expressions/#available-fields).

Set up CEL-based authorization:
* [ACL plugin configuration example](/plugins/acl/examples/allow-when-token-claims/)
* [Rate Limiting Advanced plugin configuration example](/plugins/rate-limiting-advanced/examples/rate-limit-by-token-claims/)
* [How-to: Authorize and rate limit requests by IdP claims](/how-to/authorize-and-rate-limit-by-idp-claims/)

### Client authentication

#### Mutual TLS client authentication

The OpenID Connect plugin supports mutual TLS (mTLS) client authentication with the IdP. 
When mTLS authentication is enabled, {{site.base_gateway}} establishes mTLS connections with the IdP using the configured client certificate.
You can use mTLS client authentication with the following IdP endpoints and corresponding flows:

* `token`
  * [Authorization Code Flow](#authorization-code-flow)
  * [Password Grant](#password-grant-workflow)
  * [Refresh Token Grant](#refresh-token-grant-workflow)
* `introspection`
  * [Introspection Authentication flow](#introspection-authentication-flow)
* `revocation`
  * [Session Authentication](#session-auth-workflow)

For all these endpoints and for the flows supported, the plugin uses mTLS client authentication as the authentication method when communicating with the IdP, for example, to fetch the token from the token endpoint.

## Financial-grade API (FAPI) {% new_in 3.7 %}

The OpenID Connect plugin supports various features of the FAPI standard, aimed to protect APIs that expose high-value and sensitive data.

{% table %}
columns:
  - title: Specification
    key: spec
  - title: Description
    key: description
  - title: Example
    key: example
rows:
  - spec: "Pushed authorization requests (PAR)"
    description:
      With PAR enabled, {{site.base_gateway}} (as the OAuth client) sends the payload of an authorization request to the IdP. 
      As a result, it obtains a `request_uri` value. 
      The client uses this value in a call to the authorization endpoint as a reference to obtain the authorization request payload data.
      <br><br>
      Use [`config.pushed_authorization_request_endpoint`](./reference/#schema--config-pushed-authorization-request-endpoint) to enable PAR.
    example: --
  - spec: "JWT-secured authorization requests (JAR)"
    description:
      With JAR enabled, when sending requests to the authorization endpoint, {{site.base_gateway}} provides request parameters in a JSON Web Token (JWT) instead of using a query string. 
      This allows for request data to be signed with JSON Web Signature (JWS).
      <br><br>
      Use [`config.require_signed_request_object`](./reference/#schema--config-require-signed-request-object) to enable JAR.
    example: --
  - spec: "JWT-secured authorization response mode (JARM)"
    description: |
      With JARM enabled, {{site.base_gateway}} requests the authorization server to return the authorization response parameters encoded in a JWT, which allows the response data to be signed with JSON Web Signature (JWS).
      <br><br>
      Set [`config.response_mode`](./reference/#schema--config-response-mode) to any of the following values: `query.jwt`, `form_post.jwt`, `fragment.jwt`, `jwt` to enable JARM.
    example: --
  - spec: "Certificate-bound access tokens"
    description: |
      Certificate-bound access tokens allow binding tokens to clients. 
      This guarantees the authenticity of the token by verifying whether the sender is authorized to use the token for accessing protected resources.
      <br><br>
      Set [`config.proof_of_possession_mtls`](./reference/#schema--config-proof-of-possession-mtls) to `strict` and [`config.client_id`](./reference/#schema--config-client-id) to `cert-bound` to enable cert-bound access tokens.
    example: "[Set up certificate-bound access tokens](/plugins/openid-connect/examples/cert-bound-access-tokens/)"

  - spec: "Mutual TLS (mTLS) client authentication with certificate-bound access tokens"
    description: |
      When mTLS client authentication is enabled, {{site.base_gateway}} establishes mTLS connections with the IdP using the configured X.509 certificate as client credentials.
      <br><br>
      If the authorization server is configured to bind the client certificate with the issued access token, {{site.base_gateway}} can validate the access token using mTLS proof of possession.
      <br><br>
      Set [`config.client_auth`](./reference/#schema--config-client-auth) to `tls_client_auth` and provide a certificate at [`config.tls_client_auth_cert_id`](./reference/#schema--config-tls-client-auth-cert-id) to enable mTLS auth.
    example: |
      [Set up mTLS client authentication](/plugins/openid-connect/examples/mtls-client-auth/)
      <br><br>
      [Set up certificate-bound access tokens](/plugins/openid-connect/examples/cert-bound-access-tokens/)
  - spec: "Demonstrating proof-of-possession (DPoP)"
    description: |
      Demonstrating Proof of Possession (DPoP) is an application-level mechanism for proving the sender's ownership of OAuth access and refresh tokens.
      With DPoP, a client can prove the possession of a public/private key pair associated with a token by using a header.
      The header contains a signed JWT that includes a reference to the associated access token.
      <br><br>
      When DPoP is enabled, {{site.base_gateway}} validates the DPoP header in the request to ensure that the sender is authorized to use the access token.
      <br><br>
      Set [`config.proof_of_possession_dpop`](./reference/#schema--config-proof-of-possession-dpop) to `strict` to enable DPoP.
    example: "[Demonstrating Proof-of-Possession](/plugins/openid-connect/examples/dpop/)"
  - spec: | 
      mTLS Proof-of-Possession via HTTP header {% new_in 3.15 %}
    description: |
      In enterprise deployments where TLS is terminated at a WAF or load balancer before {{site.base_gateway}},
      the downstream connection carries no client certificate.
      <br><br>
      {{site.base_gateway}} can read the certificate from an HTTP header injected by the WAF or proxy and validate its thumbprint against the `cnf.x5t#S256` claim bound in the access token.
      <br><br>
      Set [`config.proof_of_possession_mtls`](./reference/#schema--config-proof-of-possession-mtls) to `strict` and configure [`config.proof_of_possession_mtls_from_header`](./reference/#schema--config-proof-of-possession-mtls-from-header) with the header name and a trusted CA certificate.
    example: |
      [mTLS PoP via header example](/plugins/openid-connect/examples/mtls-pop-from-header/)
      <br><br>
      [How-to: Configure OpenID Connect with mTLS Proof-of-Possession via header](/how-to/configure-oidc-with-pop-token-in-header/)
{% endtable %}

### Certificate-bound access tokens

One of the main vulnerabilities of OAuth is bearer tokens. With OAuth, presenting a valid bearer token is enough proof to access a resource.
This can create problems since the client presenting the token isn't validated as the legitimate user that the token was issued to.

Certificate-bound access tokens can solve this problem by binding tokens to clients. 
This ensures the legitimacy of the token because the it requires proof that the sender is authorized to use a particular token to access protected resources. 

Certificate-bound access tokens are supported by the following auth methods:

* [JWT Access Token authentication](#jwt-access-token-authentication-flow)
* [Introspection authentication](#introspection-authentication-flow)
* [Session authentication](#session-authentication-workflow)

Session authentication is only compatible with certificate-bound access tokens when used along with one of the other supported authentication methods:

* When the configuration option [`config.proof_of_possession_auth_methods_validation`](/plugins/openid-connect/reference/#schema--config-proof-of-possession-auth-methods-validation) is set to `false` and other non-compatible methods are enabled, if a valid session is found, the proof of possession validation will only be performed if the session was originally created using one of the compatible methods. 
* If multiple `openid-connect` plugins are configured with the `session` auth method, we strongly recommend configuring different values of [`config.session_secret`](/plugins/openid-connect/reference/#schema--config-session-secret) across plugin instances for additional security. This avoids sessions being shared across plugins and possibly bypassing the proof of possession validation.

To enable certificate-bound access for OpenID Connect:
* Ensure that the auth server (IdP) that you're using is set up to generate OAuth 2.0 Mutual TLS certificate-bound access tokens.
* Use the [`proof_of_possession_mtls`](/plugins/openid-connect/reference/#schema--config-proof-of-possession-mtls) configuration option to ensure that the supplied access token belongs to the client by verifying its binding with the client certificate provided in the request.

See the [cert-bound configuration example](/plugins/openid-connect/examples/cert-bound-access-tokens/) for more detail and [Configure OpenID Connect with cert-bound access tokens](/how-to/configure-oidc-with-cert-bound-tokens/) for a complete tutorial.

### mTLS Proof-of-Possession via HTTP header {% new_in 3.15 %}

Many enterprise deployments terminate TLS at a WAF or Layer-7 proxy before traffic reaches {{site.base_gateway}}.
In these environments, the TLS connection between the proxy and {{site.base_gateway}} carries no client certificate, which prevents the standard mTLS PoP flow from working.

You can enable the OIDC plugin to validate mTLS Proof-of-Possession (PoP) via a header.
When configured, the plugin reads the client certificate from an HTTP header injected by the WAF or proxy, validates it against a trusted CA, and verifies that its thumbprint matches the `cnf.x5t#S256` claim bound in the access token.

To enable mTLS PoP via header:
* Configure your IdP to generate OAuth 2.0 mTLS certificate-bound access tokens.
* Configure your WAF or L7 proxy to inject the client certificate into a known HTTP header.
* Set [`config.proof_of_possession_mtls`](/plugins/openid-connect/reference/#schema--config-proof-of-possession-mtls) to `strict` and configure [`config.proof_of_possession_mtls_from_header`](/plugins/openid-connect/reference/#schema--config-proof-of-possession-mtls-from-header) with the header name, expected certificate format, and a trusted CA certificate.

See the [mTLS PoP via header example](/plugins/openid-connect/examples/mtls-pop-from-header/) and [Configure OpenID Connect with mTLS Proof-of-Possession via header](/how-to/configure-oidc-with-pop-token-in-header/) for a complete tutorial.

### Demonstrating Proof-of-Possession (DPoP)

Demonstrating Proof-of-Possession (DPoP) is an alternative technique to the [mutual TLS certificate-bound access tokens](#mutual-tls-client-authentication). Unlike its alternative, which binds the token to the mTLS client certificate, it binds the token to a JSON Web Key (JWK) provided by the client.

{% include_cached plugins/oidc/diagrams/dpop.md %}

You can use the Demonstrating Proof-of-Possession option without mTLS, and even with plain HTTP, although HTTPS is recommended for enhanced security.

When verification of the DPoP proof is enabled, {{site.base_gateway}} removes the `DPoP` header and changes the token type from `dpop` to `bearer`.
This effectively downgrades the request to use a conventional bearer token, and allows an OAuth2 upstream without DPoP support to work with the DPoP token without losing the protection of the key binding mechanism.

DPoP is compatible with the following authentication methods:

* [JWT Access Token authentication](#jwt-access-token-authentication-flow)
* [Introspection authentication](#introspection-authentication-flow)
* [Session authentication](#session-authentication-workflow)

Session authentication is only compatible with DPoP when used along with one of the other supported authentication methods. If multiple `openid-connect` plugins are configured with the `session` authentication method, we strongly recommend configuring different values of [`config.session_secret`](/plugins/openid-connect/reference/#schema--config-session-secret) across plugin instances for additional security. This avoids sessions being shared across plugins and possibly bypassing the proof of possession validation.

To enable DPoP for OpenID Connect:
* Ensure that the auth server (IdP) that you're using has DPoP enabled.
* Use the [`config.proof_of_possession_dpop`](/plugins/openid-connect/reference/#schema--config-proof-of-possession-dpop) configuration option to ensure that the supplied access token is bound to the client by verifying its association with the JWT provided in the request.

See the [DPoP configuration example](/plugins/openid-connect/examples/dpop/) for more detail.

#### DPoP nonces

A DPoP nonce is a value that {{site.base_gateway}} sends to the client, and that the client must put in its next DPoP proof, as described in [RFC 9449, section 9](https://www.rfc-editor.org/rfc/rfc9449#section-9).
Nonces stop a client from creating proofs in advance.
To require a nonce in each DPoP proof, set [`config.dpop_use_nonce`](/plugins/openid-connect/reference/#schema--config-dpop-use-nonce) to `true`.

When a proof doesn't contain a nonce, {{site.base_gateway}} rejects the request with a `401` response and `error="use_dpop_nonce"` in the `WWW-Authenticate` header.
The client must send the request again with a new proof that contains the nonce from the `DPoP-Nonce` response header.
Every `401` response for a failed DPoP check contains a new nonce in the `DPoP-Nonce` header.
A nonce is valid for [`config.dpop_proof_lifetime`](/plugins/openid-connect/reference/#schema--config-dpop-proof-lifetime) seconds.
When a nonce has less than 60 seconds left, a successful response also contains a new nonce.

{{site.base_gateway}} doesn't store nonces.
It signs each nonce with the private key in [`config.client_jwk`](/plugins/openid-connect/reference/#schema--config-client-jwk), and accepts a nonce only if the same key verifies it.
If `config.client_jwk` isn't set, {{site.base_gateway}} uses a default key:
* In traditional mode with a database, all nodes share the default key that is stored in the database.
* In hybrid mode with a self-managed control plane, data plane nodes get the default key from the control plane, so they all share it.
* In DB-less mode, each node generates its own default key in memory when it starts.
  A nonce from one node fails on all other nodes with `error="invalid_dpop_proof"`.
  All nonces from a node also become invalid when the node restarts.

{:.warning}
> If you enable `config.dpop_use_nonce` and run more than one data plane node in DB-less mode or in {{site.konnect_short_name}}, for example behind a load balancer, set `config.client_jwk` to the same private JWK on every node.
> If you set more than one [`config.client_id`](/plugins/openid-connect/reference/#schema--config-client-id), set the same key at each position in `config.client_jwk`.
> {{site.base_gateway}} uses the key at the same position as the `client_id` that it uses for the request.

{{site.base_gateway}} also uses `config.client_jwk` for `private_key_jwt` client authentication, and you can use the same key for both purposes.
If the plugin authenticates to the IdP with `private_key_jwt`, the IdP must have the public key.
If the plugin doesn't use `private_key_jwt`, you can use a new key that only signs nonces, for example an `ES256` key.

## Multi-IdP support

If your APIs serve clients that authenticate with different identity providers, the OIDC plugin can validate tokens from multiple issuers at the gateway layer, so backends don't need per-IdP logic.

You can implement this in one of the following ways:

* **Trusted issuers registry**: Configure the OIDC plugin with a list of trusted issuers and their JWKS endpoints using [`config.issuers_allowed`](/plugins/openid-connect/reference/#schema--config-issuers-allowed) and [`config.extra_jwks_uris`](/plugins/openid-connect/reference/#schema--config-extra-jwks-uris).
{{site.base_gateway}} validates incoming tokens against the appropriate public keys and forwards them to the backend as-is.
This works best when token formats are consistent across IdPs.

* **Token exchange** {% new_in 3.14 %}: Configure the OIDC plugin to swap incoming tokens for a canonical token from one trusted issuer using [`config.token_exchange`](/plugins/openid-connect/reference/#schema--config-token-exchange).
The backend always receives tokens from a single issuer regardless of which IdP the client used.
This works best when backends must trust one issuer, or when you need to normalize scopes and claims across IdPs.

For a detailed comparison, configuration parameters, and examples, see [Multi-IdP token validation at the gateway layer](/plugins/openid-connect/multi-idp/).

## Protected resource metadata {% new_in 3.16 %}

Some clients, including MCP (Model Context Protocol) clients that follow the [MCP authorization specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization), need to know which authorization server protects an API before they can request a token.

[RFC 9728](https://www.rfc-editor.org/rfc/rfc9728) (OAuth 2.0 Protected Resource Metadata) solves this by letting a resource server advertise itself, including which authorization servers protect it and what scopes it supports, at a well-known URI that clients can discover automatically.

When you configure [`config.protected_resource_metadata`](/plugins/openid-connect/reference/#schema--config-protected-resource-metadata), the OIDC plugin:
* Serves an RFC 9728 metadata document at a well-known URI, with no authentication required.
* Rejects a request with no bearer token with a `401 Unauthorized` response instead of `403 Forbidden`, and adds a `resource_metadata` attribute, and optionally a `scope` attribute, to its `WWW-Authenticate` header, so clients that receive a challenge can locate the metadata document.

{:.info}
> Configuring this setting only advertises protected resource metadata and adds it to unauthorized responses.
It doesn't change how the OIDC plugin authenticates requests, and the authorization server URLs you configure here aren't validated against `config.issuer`.

### Well-known metadata endpoint

By default, the OIDC plugin derives the metadata document's path from [`config.protected_resource_metadata.resource`](/plugins/openid-connect/reference/#schema--config-protected-resource-metadata-resource) by appending `/.well-known/oauth-protected-resource` to its path component. For example:

* `resource`: `https://api.example.com/mcp`
* Metadata document served at: `https://api.example.com/mcp/.well-known/oauth-protected-resource`

To serve the document at a different path, set [`config.protected_resource_metadata.metadata_endpoint`](/plugins/openid-connect/reference/#schema--config-protected-resource-metadata-metadata-endpoint).

The plugin intercepts requests to this path before any authentication logic runs:
* `GET` requests receive a `200` response with the metadata document as a JSON body (`Content-Type: application/json`, `Cache-Control: no-store`).
The document always includes `resource`, and includes `authorization_servers` and `scopes_supported` when they're configured.
* Requests using any other method receive a `405` response with an `Allow: GET` header.

For example, with `resource` set to `https://api.example.com/mcp`:

```sh
curl -s https://api.example.com/mcp/.well-known/oauth-protected-resource
```

The response is the metadata document, and doesn't require an `Authorization` header since a client fetches it before it has a token:

```json
{
  "resource": "https://api.example.com/mcp",
  "authorization_servers": ["https://idp.example.com"],
  "scopes_supported": ["openid", "profile"]
}
```
{:.no-copy-code}

{:.info}
> The plugin doesn't handle CORS for the metadata endpoint.
If MCP or browser-based clients need to fetch the metadata document cross-origin, add the [CORS plugin](/plugins/cors/) to the same route.

### WWW-Authenticate header

When a request is rejected with a `401 Unauthorized` response, the OIDC plugin adds a `resource_metadata` attribute to the `WWW-Authenticate` header, pointing to the well-known metadata endpoint.
If [`config.protected_resource_metadata.scopes_supported`](/plugins/openid-connect/reference/#schema--config-protected-resource-metadata-scopes-supported) is set, the header also includes a `scope` attribute listing the supported scopes.
This only applies to `401` responses.

For example, a request without a bearer token:

```sh
curl -s -i https://api.example.com/mcp
```

Returns a `401` response whose `WWW-Authenticate` header carries the discovery information:

```
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer realm="idp.example.com", resource_metadata="https://api.example.com/mcp/.well-known/oauth-protected-resource", scope="openid profile", error="invalid_token"

{"message":"Unauthorized"}
```
{:.no-copy-code}

See the [Set up protected resource metadata](/plugins/openid-connect/examples/protected-resource-metadata/) example for a full configuration.

## Token exchange {% new_in 3.14 %}

The [OAuth 2.0 Token Exchange](https://oauth.net/2/token-exchange/) (RFC 8693) is an extension to the OAuth 2.0 framework that allows exchanging an existing security token for a new one. 
The RFC defines a protocol approach to support scenarios where a client can exchange a token for a new token by interacting with the authorization server. 
This is particularly useful in complex environments like microservices or cross-domain federations. 

{:.info}
> **Note**: The OpenID Connect plugin only supports exchanging access tokens.

### Why use token exchange?

Token exchange can be used in several critical use cases:

* **Downscoping**: A service receives a powerful token but only needs a subset of those permissions to call an upstream service. 
It exchanges the powerful token for one with fewer scopes to maintain the Principle of Least Privilege.
* **Internal vs. external tokens**: Converting an external opaque token or a third-party token (like a SAML assertion) into an internal JWT that the microservices understand.
* **Impersonation and delegation**: Allowing a service to act on behalf of a user. 
For example, a frontend service needs to trade its token for a new token with specific scopes to call a backend service.
* **Privacy**: Removing sensitive user information from a token before passing it to an upstream service.

{:.info}
> Because token exchange allows for the creation of new tokens, trust models are vital. 
The trust model must strictly define which clients are allowed to exchange tokens and which scopes they are permitted to elevate or downgrade to prevent security flaws like privilege escalations.

### How token exchange works

In a typical [OAuth flow](#kong-oauth-token-authentication-flow), a token is obtained to access a resource. 
However, in a token exchange, a client already has a token (the "subject token"). 
{{site.base_gateway}} acts as the gatekeeper that decides which incoming tokens are eligible for exchange and facilitates the token exchange using its own client credentials. 
The subject token is presented to the authorization server to get a different token (the "requested token") that is better suited for accessing the resource.

{% include_cached /plugins/oidc/diagrams/token-exchange.md %}

The OpenID Connect plugin performs the following checks on the incoming token before triggering the exchange:
1. Checks the incoming subject token meets the following criteria:
  * The issuer (`iss` claim) matches a configured trusted issuer (`subject_token_issuers`).
  * The token is not expired (`exp` claim).
  * The token is not used before its time (`nbf` claim).
  * {% new_in 3.15 %} If [`verify_signature`](/plugins/openid-connect/reference/#schema--config-token-exchange-subject-token-issuers-verify-signature) is enabled for the issuer, {{site.base_gateway}} cryptographically verifies the token signature before sending the exchange request to the IdP.
1. If the `subject_token_issuer` and `target_issuer` are different, token exchange is triggered.
1. If the `subject_token_issuer` and `target_issuer` are the same, the configured conditions are evaluated to determine whether to trigger token exchange.
1. {{site.base_gateway}} uses its client credentials to trigger the exchange.

Afterwards, the rest of the OpenID Connect plugin flow continues on the exchanged token.

By default, if the exchange fails {{site.base_gateway}} rejects the request with a `401 Unauthorized` response.
The `WWW-Authenticate` header includes `error="invalid_token"`.
The response is the same whether the token endpoint refuses the exchange or is unavailable, so clients can't tell the two apart.

The data plane log shows the cause:
* If the token endpoint returns an error, the log contains `invalid status code received from the token endpoint (<status>)`.
* If it doesn't respond within [`config.timeout`](/plugins/openid-connect/reference/#schema--config-timeout), the log contains `timeout`.
* When token exchange caching is enabled, both messages start with `failed to get from node cache:`.

After a timeout, the plugin retries the token request once, so the client waits about twice the length of `config.timeout` before receiving the `401`.

Depending on the use case, {{site.base_gateway}} can exchange the token either with the same authorization server that issued the initial subject token, or exchange tokens between different authorization servers.

Set up token exchange:
* [Example: Cross-domain token exchange](/plugins/openid-connect/examples/token-exchange-cross-domain/)
* [Example: Token transformation](/plugins/openid-connect/examples/token-exchange-transformation/)
* [Example: Token exchange with an actor token](/plugins/openid-connect/examples/token-exchange-actor-token/)
* [How-to: Configure OIDC with token exchange](/how-to/configure-oidc-with-token-exchange/)

#### Key terms

The token exchange flow uses the following terms:

* **Subject token**: The input token representing the identity/authorization being exchanged.
* **Subject token issuer**: The authorization server that issued the initial token (subject token).
* **Target issuer**: The authorization server protecting the resources (APIs/services).
* **Conditions**: Conditions under which to trigger token exchange. 
Conditions look for the presence or absence of two claims: `scopes` and `audience`. 

### Subject token signature verification {% new_in 3.15 %}

By default, {{site.base_gateway}} validates the `iss`, `exp`, and `nbf` claims of an incoming subject token but doesn't verify its cryptographic signature before sending the exchange request to the IdP.
The IdP performs its own signature check, so validation happens eventually.

Enabling signature verification in {{site.base_gateway}} adds an earlier check that rejects tokens with invalid signatures before they reach the IdP.
This reduces unnecessary round-trips to the IdP and keeps {{site.base_gateway}}'s security posture consistent with other authentication flows.

You can configure this setting per issuer on each entry in [`config.token_exchange.subject_token_issuers`](/plugins/openid-connect/reference/#schema--config-token-exchange-subject-token-issuers):

* [`config.token_exchange.subject_token_issuers[].verify_signature`](/plugins/openid-connect/reference/#schema--config-token-exchange-subject-token-issuers-verify-signature): Set to `true` to enable signature verification for that issuer.
Defaults to `false` for backward compatibility.
We recommend enabling this for all subject token issuers to prevent tokens with invalid signatures from consuming IdP resources.
* [`config.token_exchange.subject_token_issuers[].jwks_uri`](/plugins/openid-connect/reference/#schema--config-token-exchange-subject-token-issuers-jwks-uri): An optional explicit JWKS endpoint for fetching the signing keys for this issuer.
If not set, {{site.base_gateway}} resolves the JWKS URI from OIDC discovery using the issuer URL.
Set this when the issuer doesn't publish a discovery document or when you want to pin to a specific key endpoint.

### Actors

An actor is the party acting on behalf of the subject, as defined by [RFC 8693](https://www.rfc-editor.org/rfc/rfc8693#name-actor-token-and-actor-toke).
This is useful for delegation scenarios, such as an AI agent or backend service that needs to identify itself separately from the user it's acting for.

The OIDC plugin handles actors in two directions:
* [Send an actor token](#send-an-actor-token-in-the-exchange-request) to the IdP in a token exchange request.
* [Resolve the actors](#resolve-actors-as-kong-identity-principals) that an incoming token names as {{site.identity}} principals.

### Send an actor token in the exchange request {% new_in 3.16 %}

An actor token represents the identity of the actor in a token exchange request.
Some identity providers require an actor token to be present for certain token exchange grants.

Configure [`config.token_exchange.request.actor_token`](/plugins/openid-connect/reference/#schema--config-token-exchange-request-actor-token) to include an actor token in the exchange request.

Use [`config.token_exchange.request.actor_token.type`](/plugins/openid-connect/reference/#schema--config-token-exchange-request-actor-token-type) to set the token type identifier sent as `actor_token_type`.
This defaults to `urn:ietf:params:oauth:token-type:access_token`.

See the [actor token example](/plugins/openid-connect/examples/token-exchange-actor-token/) for more details.

## {{site.identity}} principals

The OIDC plugin can map an authenticated token to a [{{site.identity}} principal](/identity/principals/).
When you set [`config.principals.enabled`](/plugins/openid-connect/reference/#schema--config-principals-enabled) to `true`, {{site.base_gateway}}:

1. Verifies the token.
1. Looks up the principal in the [directory](/identity/directories/) set in [`config.principals.directory`](/plugins/openid-connect/reference/#schema--config-principals-directory).

By default, the lookup matches the token's `sub` claim against the principal's OIDC identity.
To match a different claim, set [`config.principals.principal_claim`](/plugins/openid-connect/reference/#schema--config-principals-principal-claim).
To match a custom identity instead of an OIDC identity, also set [`config.principals.principal_by`](/plugins/openid-connect/reference/#schema--config-principals-principal-by).

If you mapped the principal to a [Consumer](/plugins/openid-connect/reference/#schema--config-principals-match-consumer) or [Consumer Groups](/plugins/openid-connect/reference/#schema--config-principals-match-consumer-groups) in {{site.identity}}, the plugin loads them into the request context.

See the [client credentials with {{site.identity}} example](/plugins/openid-connect/examples/client-credentials-identity/) for a basic configuration.

### Resolve actors as {{site.identity}} principals {% new_in 3.17 %}

Without actors, [principal mapping](#kong-identity-principals) resolves one identity per request, so an agent acting for a user is indistinguishable from the user acting alone.
Actors require principal mapping, but not token exchange: a plain token from your IdP can still produce actors through the `claim` and `client_id` sources.
Actors are off by default, and they're additive: enabling them doesn't change how the subject is resolved.

When you enable [`config.principals.actors`](/plugins/openid-connect/reference/#schema--config-principals-actors), the plugin resolves each actor as a {{site.identity}} principal too, with its own metadata and groups.
Custom plugins can read the actors with `kong.client.get_actors()`.

This allows for configuring gateway behavior like:
* Allow a sensitive operation only when the user is in the `engineering` group *and* the calling agent is one your security team approved.
* Raise a rate limit only when a premium user calls through the premium client.

Configure one or more sources in [`config.principals.actors.sources`](/plugins/openid-connect/reference/#schema--config-principals-actors-sources).
The order of the sources is the order of the actors.

Before you enable actors, register each actor as a principal in the same {{site.identity}} directory as the subject, with an OIDC identity whose claim name depends on the [source type](/plugins/openid-connect/reference/#schema--config-principals-actors-sources-type):
* `act_chain`: claim name `act.sub`, for every level of the chain.
* `claim`: the configured claim name, like `azp` (authorized party) or `appid`.
* `client_id`: claim name `client_id`, with the plugin's client ID as the value.

Instead of an OIDC identity, actors can use a custom identity.
To look up actors with a different custom identity, set [`config.principals.actors.principal_by`](/plugins/openid-connect/reference/#schema--config-principals-actors-principal-by).

Actors never map to a Consumer or Consumer Group.

Actor lookups use the same cache as subject lookups, including failed lookups.
A change to a principal, or a principal you add after a failed request, takes effect only after its cached entry expires.
If access rules use principal metadata, set a short cache TTL on the directory. For details, see [Lookup caching](/identity/directories/#lookup-caching).

See the [delegated principals example](/plugins/openid-connect/examples/delegated-principals/) for a sample configuration.

## Multiple clients

You can configure the OIDC plugin with multiple client IDs ([`config.client_id`](./reference/#schema--config-client-id)) and 
client secrets ([`config.client_secret`](./reference/#schema--config-client-secret)), where the ID and client pairs correspond based on their locations in the array.

For example:

```yaml
config:
  issuer: example-issuer-url
  client_id:
    - my-first-client
    - my-second-client
  client_secret:
    - first-client-secret
    - second-client-secret
```

When making a request, you can specify which client to target to use by including a client ID argument.
For example, after configuring the plugin with two client IDs and client secrets, you can target a client by name:

```sh
curl -X GET "http://localhost:8000?client_id=my-second-client"
```

Or by its index value (starting with 1):

```sh
curl -X GET "http://localhost:8000?client_id=2"
```

{{site.base_gateway}} will look for the client ID in the following locations, in order of precedence:
1. If [`config.client_arg`](./reference/#schema--config-client-arg) is set, {{site.base_gateway}} checks for that value in the following order: in the request header, URI argument, and body.
1. If `config.client_arg` is not set, {{site.base_gateway}} checks for a `client_id` in the following order: in the request header, URI argument, and body.
1. If no client is found in either of those places, {{site.base_gateway}} uses the first client ID and client secret pair.

{:.info}
> **Note:** Configuring multiple clients is not possible with the client credentials grant, as the plugin always uses the client ID passed directly from the client.

## Using cloud authentication with Redis {% new_in 3.13 %}

{% include_cached /plugins/redis/redis-cloud-auth.md tier=page.tier %}

{% include_cached /plugins/redis/enterprise.md name=page.name heading_level=2 redis_group="oidc" %}

## Debugging the OIDC plugin

If you have issues with the OIDC plugin, try the following debugging methods:

1. Set the {{site.base_gateway}} [log level](/gateway/configuration/#log-level) to `debug`, and check the {{site.base_gateway}} `error.log`. 
You can filter the log with the keyword `openid-connect`.

2. Set the OpenID Connect plugin to display errors by setting [`config.display_errors`](./reference/#schema--config-display-errors) to true.

3. Temporarily disable the OpenID Connect plugin verifications by setting the following parameters to `false`:
  * [`config.verify_nonce`](./reference/#schema--config-verify-nonce)
  * [`config.verify_claims`](./reference/#schema--config-verify-claims)
  * [`config.verify_signature`](./reference/#schema--config-verify-signature)

4. Check what kinds of tokens the OpenID Connect plugin can receive by reviewing the following parameter configurations, and ensure that your token type is allowed:
  * [`config.login_action`](./reference/#schema--config-login-action)
  * [`config.login_tokens`](./reference/#schema--config-login-tokens)
  * [`config.login_methods`](./reference/#schema--config-login-methods)

5. Session-related issues are often caused by large cookies. Try storing the session data in `Redis` or `memcache`, as that will make the session cookie much smaller. Set this up using [`config.session_storage`](./reference/#schema--config-session-storage).

6. Try to eliminate indirection in the form of other gateways, load balancers, NATs, and so on, in front of {{site.base_gateway}}, as that makes it easier to find out where the problem is. 
If one of these other applications is causing issues, looking into using the following:
  * [Port maps](/gateway/configuration/#port-maps)
  * [`X-Forwarded-*` headers](/gateway/configuration/#trusted-ips)

## Supported identity providers

The plugin has been tested with several OpenID Connect providers:

- [Kong Identity](/identity/)
- [Auth0](https://auth0.com/docs/protocols/openid-connect-protocol)
- [{{ site.amazon }} AWS Cognito](https://aws.amazon.com/cognito/dev-resources/)
- [Connect2id](https://connect2id.com/products/server)
- [Curity](https://curity.io/resources/learn/openid-connect-overview/)
- [Dex](https://dexidp.io/docs/openid-connect/)
- [Gluu](https://docs-4.gluu.org/gluu-server/admin-guide/openid-connect/)
- [{{ site.google}}](https://developers.google.com/identity/protocols/oauth2/openid-connect)
- [IdentityServer](https://duendesoftware.com/)
- [Keycloak](http://www.keycloak.org/documentation.html)
- [Microsoft Azure Active Directory](https://docs.microsoft.com/en-us/azure/active-directory/develop/v2-protocols-oidc)
- [Microsoft Active Directory Federation Services](https://docs.microsoft.com/en-us/windows-server/identity/ad-fs/development/ad-fs-openid-connect-oauth-concepts)
- [Microsoft Live Connect](https://docs.microsoft.com/en-us/advertising/guides/authentication-oauth-live-connect)
- [Okta](https://developer.okta.com/docs/api/resources/oidc.html)
- [OneLogin](https://developers.onelogin.com/openid-connect)
- [OpenAM](https://backstage.forgerock.com/docs/openam/13.5/admin-guide/#chap-openid-connect)
- [PayPal](https://developer.paypal.com/docs/log-in-with-paypal/integrate/)
- [PingFederate](https://www.pingidentity.com/en/platform/capabilities/authentication-authority/pingfederate.html)
- [Salesforce](https://help.salesforce.com/articleView?id=sf.sso_provider_openid_connect.htm&type=5)
- [WSO2](https://is.docs.wso2.com/en/latest/guides/authentication/standard-based-login/add-oidc-idp-login/)
- [Yahoo!](https://developer.yahoo.com/oauth2/guide/openid_connect/)

As long as your provider supports OpenID Connect standards, the plugin should
work, even if it is not specifically tested against it.
