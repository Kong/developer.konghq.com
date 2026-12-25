---
title: "{{site.identity}} authorization servers, claims, scopes, and clients"
content_type: reference
layout: reference

products:
    - identity
    - konnect

permalink: /identity/auth-servers/
works_on:
    - konnect
search_aliases:
  - Kong IdP
  - Konnect IdP
breadcrumbs:
  - /konnect/

api_specs:
    - konnect/kong-identity

related_resources:
  - text: Configure the OIDC plugin with {{site.identity}}
    url: /how-to/configure-kong-identity-oidc/
  - text: Configure the Upstream OAuth plugin with {{site.identity}}
    url: /how-to/configure-kong-identity-upstream-oauth/
  - text: Configure the OAuth 2.0 Introspection plugin with {{site.identity}}
    url: /how-to/configure-kong-identity-oauth-introspection/
  - text: Automatically create Dev Portal applications in {{site.identity}} with Dynamic Client Registration
    url: /how-to/kong-identity-dcr/
  - text: Set up Kong Event Gateway with {{site.identity}} OAuth
    url: /how-to/event-gateway/kong-identity-oauth/
  - text: Migrate from the OAuth 2.0 plugin to {{site.identity}}
    url: /identity/migrate-oauth-to-identity/

description: |
  {{site.identity}} enables you to use {{site.konnect_short_name}} to generate, authenticate and authorize API access. {{site.identity}} implements the OAuth2.0 standard with OpenID Connect for authentication and authorization. 

---

{:.success}
> **Get started:**
> * [Configure the OIDC plugin with {{site.identity}}](/how-to/configure-kong-identity-oidc/)
> * [Configure the Upstream OAuth plugin with {{site.identity}}](/how-to/configure-kong-identity-upstream-oauth/)
> * [Configure the OAuth 2.0 Introspection plugin with {{site.identity}}](/how-to/configure-kong-identity-oauth-introspection/)
> * [Automatically create Dev Portal applications in {{site.identity}} with Dynamic Client Registration](/how-to/kong-identity-dcr/)

{{site.identity}} authentication servers enable you to use {{site.konnect_short_name}} to generate, authenticate, and authorize API access. 
Specifically, {{site.identity}} auth servers can be used for machine-to-machine authentication and to do the following:
* Create authorization servers per region
* Issue and validate access tokens
* Integrate secure authentication into your {{site.base_gateway}} APIs 

An {{site.identity}} authorization server is made up of clients, scopes, and claims:
* **Auth server:** Issues OAuth 2.0 and OpenID Connect tokens that you can use to authenticate a client (machine) with your Gateway Services. Each auth server is unique to your organization and [{{site.konnect_short_name}} region](/konnect-platform/geos/). We recommend creating different auth servers for different environments or subsidiaries.
* **Clients:** Represent machines that request tokens, for example, microservices, mobile apps, or automation scripts. They also configure the strategies by which those entities can authenticate to {{site.identity}} to retrieve access tokens (also called OAuth 2.0 grant types).
* **Scopes:** Define what those clients are allowed to access.
* **Claims:** Optional pieces of metadata, like user roles or environment tags, that can be included in tokens and forwarded to upstream services. 

{{site.identity}} implements the OAuth2.0 standard with OpenID Connect for authentication and authorization. {{site.identity}} can be used with the following Kong plugins:
* [OpenID Connect plugin](/plugins/openid-connect/)
* [OAuth2.0 Introspection plugin](/plugins/oauth2-introspection/)
* [Upstream OAuth plugin](/plugins/upstream-oauth/)

To use {{site.identity}} for authentication, you must configure one of the supported plugins (OpenID Connect, OAuth2.0 Introspection, or Upstream OAuth). 
These plugins determine how tokens are validated, introspected, or passed along to upstream services.

## Use cases

The following table describes when you'd want to use {{site.identity}} authorization servers:

<!--vale off-->
{% table %}
columns:
  - title: Use case
    key: usecase
  - title: Description
    key: description
rows:
  - usecase: "Issue OAuth 2.0 access tokens for machine clients"
    description: "Use a {{site.konnect_short_name}}-hosted authorization server to issue OAuth 2.0 and OpenID Connect tokens that authenticate machine clients to your {{site.base_gateway}} APIs."
  - usecase: "Inject custom or dynamic claims into JWTs"
    description: "Define static or dynamic claims on an auth server so tokens carry the metadata your upstream services and plugins need."
  - usecase: "Centralize OAuth client registration"
    description: "Manage OAuth clients in one place and reuse them across multiple {{site.base_gateway}} control planes in the same region."
  - usecase: "Integrate with {{site.dev_portal}} applications"
    description: "Register {{site.dev_portal}} applications as {{site.identity}} clients automatically using Dynamic Client Registration."
{% endtable %}
<!--vale on-->

## Limitations

The following limits apply to {{site.identity}} authorization servers:

<!--vale off-->
{% table %}
columns:
  - title: Limit
    key: limit
  - title: Value
    key: value
rows:
  - limit: Requests per second (TPS)
    value: "100 transactions per second (TPS) per authorization server."
  - limit: Auth servers
    value: "50 auth servers per {{site.konnect_short_name}} region."
  - limit: Clients per auth server
    value: "5,000 clients per auth server."
  - limit: Access tokens
    value: "Unlimited for {{site.konnect_short_name}} Enterprise. {{site.konnect_short_name}} Plus is limited to 10 million tokens per month."
{% endtable %}
<!--vale on-->

## {{site.identity}} client credential authentication flow

The client credentials flow is a [standard OAuth flow](https://datatracker.ietf.org/doc/html/rfc6749#section-4.4) where a client authenticates to {{site.identity}} using credentials (for example, a `client_id` and `client_secret`) that you've issued beforehand. This can be useful when only the client needs to authenticate, for example: 
- Machine-to-Machine (M2M) use cases
- A microservice authenticating to {{site.base_gateway}}

The following diagram shows how authentication works with {{site.identity}}:

<!--vale off-->
{% mermaid %}
sequenceDiagram
    autonumber
    participant client as Client Application
    participant idsvc as Kong Identity Service
    participant gateway as Kong Gateway
    participant api as Customer API
    client->>idsvc: request access token<br>(Client ID, Client Secret, requested scope)
    idsvc->>idsvc: validate credentials
    idsvc-->>client: access token, granted scope, expiry time
    client->>gateway: /get_protected_resource<br>(access token, granted scope)
    gateway->>idsvc: validate access token
    idsvc-->>gateway: validate access token
    gateway->>api: get_resource
    api-->>gateway: resource
    gateway-->>client: resource
{% endmermaid %}
<!--vale on-->

### Client IDs and secrets

{{site.identity}} generates both the `client_id` and the `client_secret` values when you create a client on the authorization server from the UI or send a POST request to the [API endpoint](/api/konnect/kong-identity/v1/#/operations/createAuthServerClient).


{:.info}
> **Note:** {{site.konnect_short_name}} doesn't store the client's secrets. Make sure to copy and securely store their values when they're generated.


You can have a maximum of two secrets active at a time.
This allows you to [rotate secrets](/how-to/rotate-auth-server-client-secrets/) without incurring downtime using the API by sending a POST request to the `/auth-servers/{authServerId}/clients/{clientId}/secrets` endpoint.

Secret rotation is useful in the following cases:

- **Scheduled rotation:** When compliance policies require rotating credentials on a fixed schedule.
- **Leaked secret:** If a secret is exposed, you need to replace it without breaking any service that uses it.
- **Shared client:** When multiple services share one client, keeping both secrets active during rollout avoids breaking the ones that haven't switched yet.

When creating a new secret, you can either:

- Provide your own secret value in the `"secret"` field.
- Let {{site.identity}} generate the secret automatically and save the value returned in the API response.

#### API request examples

The following query examples show how to request the [{{site.identity}} Auth Servers API](/api/konnect/kong-identity/v1/) to create a new client secret with the following path parameters:

- Auth server ID
- Client ID

{% navtabs "create a new client secret" %}
{% navtab "Specify the new secret" %}
<!--vale off-->
{% konnect_api_request %}
url: /v1/auth-servers/{authServerId}/clients/{clientId}/secrets
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
body:
  secret: "new-secret"
  enabled: true
{% endkonnect_api_request %}
<!--vale on-->
{% endnavtab %}
{% navtab "Secret generated by {{site.identity}}" %}
<!--vale off-->
{% konnect_api_request %}
url: /v1/auth-servers/{authServerId}/clients/{clientId}/secrets
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
body:
  enabled: true
{% endkonnect_api_request %}
<!--vale on-->
{% endnavtab %}
{% endnavtabs %}

## Access token duration

Access tokens issued by an auth server are valid for a set duration, in seconds:

- The default value is `300` (five minutes).
- The minimum value you can set is `60` (one minute).
- The maximum value you can set is `2592000` (30 days).

Where you set the duration depends on how  you create the client:

<!--vale off-->
{% table %}
columns:
  - title: Client type
    key: type
  - title: Where you set the duration
    key: field
rows:
  - type: Clients you register yourself, from the UI or the API
    field: |
      On each client, with the `access_token_duration` field. The `id_token_duration` field sets the duration for that client's ID tokens.
  - type: Clients registered through [Dynamic Client Registration](/dev-portal/dynamic-client-registration/)
    field: |
      - **On the authorization server:** The `dcr_default_access_token_duration` field. Every DCR client registered against the auth server uses this duration. Doesn't affect DCR clients that are already registered.
      - **On each client:** The `access_token_duration`. 
{% endtable %}
<!--vale on-->

## Claim configuration

You can [configure each claim](#configure-kong-identity) to be included or not in the JWT token issued by the authorization server, based on the scopes the client requests. 
Including the claim can be useful to validate the token offline, however, the data in the claim can be viewed by anyone who has the token.
You can configure a claim in two ways:

- In the {{site.konnect_short_name}} UI.
- Using the Konnect API.

When configuring a claim, you can choose from the following options:
<!--vale off-->
{% table %}
columns:
  - title: UI setting
    key: ui
  - title: Description
    key: description
  - title: Example
    key: example
rows:
  - ui: _Always include_
    description: The claim is always included in the token, regardless of which scopes the client requests.
    example: A claim named "role" with the value "employee". It appears in the token whether the client requests specific scopes or not. An API could check this claim to make sure only employees can access internal endpoints.
  - ui: _Only include when specific scopes are requested_
    description: The claim is only included in the token when the client explicitly requests one of the associated scopes.
    example: A "read" claim that only shows up when the client asks for a specific "read" scope, but not for other scopes.
  - ui: _Only include when no scopes are requested_
    description: The claim is included in the token only when the client does not request any specific scope.
    example: A "default-access" claim that grants minimal baseline permissions when a client authenticates without specifying what it needs.
  - ui: _Never include_
    description: The claim exists in the auth server for internal reference but is never embedded in tokens.
    example: A "department" claim used to organize clients internally. It's saved in the auth server but never sent to APIs.
{% endtable %}
<!--vale on-->

### API parameters

Configure the claim by sending a `POST` request to the [`/auth-servers/{authServerId}/claims` endpoint](/api/konnect/kong-identity/v1/#/operations/createAuthServerClaim).

{% navtabs "deploy-a-license" %}
{% navtab "Always include" %}

```json
{
  "name": "",
  "value": "",
  "include_in_token": true,
  "include_in_all_scopes": true,
  "include_in_scopes": [],
  "enabled": true
}
```

{% endnavtab %}
{% navtab "Only include when specific scopes are requested" %}

```json
{
  "name": "",
  "value": "",
  "include_in_token": true,
  "include_in_all_scopes": false,
  "include_in_scopes": [
    "$SCOPE_UUID"
  ],
  "enabled": true
}
```

{% endnavtab %}

{% navtab "Only include when no scopes are requested" %}

```json
{
  "name": "",
  "value": "",
  "include_in_token": true,
  "include_in_all_scopes": false,
  "include_in_scopes": [],
  "enabled": true
}
```

{% endnavtab %}

{% navtab "Never include" %}

```json
{
  "name": "",
  "value": "",
  "include_in_token": false,
  "include_in_all_scopes": false,
  "include_in_scopes": [],
  "enabled": true
}
```

{% endnavtab %}
{% endnavtabs %}



## Dynamic claim templates

Dynamic claim templates allow you to define custom JWT claims, where the claim value is determined at the time the access token is generated. 
The value is based on contextual data and specified functions.
For example, you can use a dynamic claim template so that {{site.konnect_short_name}} populates a random UUID for the client.

You can use dynamic claim templates for both the auth server and client. 

These JWT claim values can be rendered as any of the following types:
* Strings 
* Integers
* Floats
* Booleans
* JSON object or arrays

The type is inferred from the value. 

JWT claim values can be templated with contextual data and functions. Dynamic values must use `${}` as templating boundaries. For example:
* `${ uuidv4 }` creates a UUID every time a new token is created.
* `${ .Client.Name }` includes the client's name in the token.
* `${ now | date "2006-01-02T15:04:05Z07:00" }` generates the current timestamp in ISO 8601 format.
* `${ .AuthServer.Audience }-${ .Client.ID }` concatenates the auth server's audience with the client ID.
* `${ .Client.Labels.environment | default "production" }` uses the client's environment label, defaulting to "production" if it isn't set.
* `${ upper .Client.Name }` converts the client name to uppercase.
* `${ randAlphaNum 16 }` generates a random 16-character alphanumeric string for each token.

You can use `uuidParse` and `uuidValidate` in your dynamic claim templates to parse a string as a UUID and check for a valid UUID, respectively.

To test the templating, you can use the [`/v1/auth-servers/$authServerId/clients/$clientId/test-claim` endpoint](/api/konnect/kong-identity/v1/#/operations/testClaimForClient).

### Supported contexts

Dynamic claims can use the context passed to the client during authentication in the following format:

<!--vale off-->
{% table %}
columns:
  - title: Variable Name
    key: variable
  - title: Description
    key: description
  - title: Format
    key: format

rows:
  - variable: AuthServer.ID
    description: A regionally unique UUID of the auth server
    format: uuid.UUID

  - variable: AuthServer.CreatedAt
    description: The timestamp when the auth server was created
    format: DateTime

  - variable: AuthServer.UpdatedAt
    description: The timestamp when the auth server was last updated
    format: DateTime

  - variable: AuthServer.Name
    description: The name of the auth server
    format: string

  - variable: AuthServer.Description
    description: A description of the auth server
    format: string

  - variable: AuthServer.Audience
    description: The intended audience for tokens issued by this auth server
    format: string

  - variable: AuthServer.SigningAlgorithm
    description: The algorithm used to sign the JWT (for example, RS256, HS256)
    format: string

  - variable: AuthServer.Labels.key
    description: A key/value label for metadata tagging
    format: string

  - variable: Client.ID
    description: The ID of the client
    format: string

  - variable: Client.CreatedAt
    description: The timestamp when the client was created
    format: DateTime

  - variable: Client.UpdatedAt
    description: The timestamp when the client was last updated
    format: DateTime

  - variable: Client.Name
    description: The name of the client
    format: string

  - variable: Client.Labels.key
    description: A key/value label for metadata tagging
    format: string

  - variable: Client.GrantTypes[]
    description: "The grant types supported by the client (for example, `client_credentials`)"
    format: string

  - variable: Client.RedirectURIs[]
    description: Allowed redirect URIs for the client
    format: string

  - variable: Client.LoginURI
    description: Login URI for interactive flows
    format: string

  - variable: Client.ResponseTypes[]
    description: Supported OAuth response types (for example, code, token)
    format: string

  - variable: Client.AllowAllScopes
    description: Indicates if all scopes are allowed by default
    format: boolean
{% endtable %}
<!--vale on-->

### Supported functions

Dynamic claim templates support all the following functions from [sprig](https://masterminds.github.io/sprig/) in the claim templating engine:

<!--vale off -->
{% table %}
columns:
  - title: Type
    key: type
  - title: Supported functions
    key: functions
rows:
  - type: Date functions
    functions: |
      * `ago`
      * `date`
      * `dateInZone`
      * `dateModify`
      * `duration`
      * `durationRound`
      * `htmlDate`
      * `htmlDateInZone`
      * `mustDateModify`
      * `mustToDate`
      * `now`
      * `toDate`
      * `unixEpoch`
  - type: Strings
    functions: |
      * `abbrev`
      * `abbrevboth`
      * `trunc`
      * `trim`
      * `upper`
      * `lower`
      * `title`
      * `untitle`
      * `substr`
      * `repeat`
      * `trimAll`
      * `trimSuffix`
      * `trimPrefix`
      * `nospace`
      * `initials`
      * `randAlphaNum`
      * `randAlpha`
      * `randAscii`
      * `randNumeric`
      * `swapcase`
      * `shuffle`
      * `snakecase`
      * `camelcase`
      * `kebabcase`
      * `wrap`
      * `wrapWith`
      * `contains`
      * `hasPrefix`
      * `hasSuffix`
      * `quote`
      * `squote`
      * `cat`
      * `indent`
      * `nindent`
      * `replace`
      * `plural`
      * `sha1sum`
      * `sha256sum`
      * `adler32sum`
      * `toString`
      * `atoi`
      * `int64`
      * `int`
      * `float64`
      * `seq`
      * `toDecimal`
      * `split`
      * `splitList`
      * `splitn`
      * `toStrings`
      * `until`
      * `untilStep`
      * `join`
      * `sortAlpha`
  - type: Math
    functions: |
      * `add1`
      * `add`
      * `sub`
      * `div`
      * `mod`
      * `mul`
      * `randInt`
      * `add1f`
      * `addf`
      * `subf`
      * `divf`
      * `mulf`
      * `biggest`
      * `max`
      * `min`
      * `maxf`
      * `minf`
      * `ceil`
      * `floor`
      * `round`
  - type: Defaults
    functions: |
      * `default`
      * `empty`
      * `coalesce`
      * `all`
      * `any`
      * `compact`
      * `mustCompact`
      * `fromJson`
      * `toJson`
      * `toPrettyJson`
      * `toRawJson`
      * `mustFromJson`
      * `mustToJson`
      * `mustToPrettyJson`
      * `mustToRawJson`
      * `ternary`
      * `deepCopy`
      * `mustDeepCopy`
  - type: Paths
    functions: |
      * `base`
      * `dir`
      * `clean`
      * `ext`
      * `isAbs`
  - type: Encoding
    functions: |
      * `b64enc`
      * `b64dec`
      * `b32enc`
      * `b32dec`
  - type: Data Structures
    functions: |
      * `tuple`
      * `list`
      * `dict`
      * `get`
      * `set`
      * `unset`
      * `hasKey`
      * `pluck`
      * `keys`
      * `pick`
      * `omit`
      * `merge`
      * `mergeOverwrite`
      * `mustMerge`
      * `mustMergeOverwrite`
      * `values`
      * `append`
      * `mustAppend`
      * `prepend`
      * `mustPrepend`
      * `first`
      * `mustFirst`
      * `rest`
      * `mustRest`
      * `last`
      * `mustLast`
      * `initial`
      * `mustInitial`
      * `reverse`
      * `mustReverse`
      * `uniq`
      * `mustUniq`
      * `without`
      * `mustWithout`
      * `has`
      * `mustHas`
      * `slice`
      * `mustSlice`
      * `concat`
      * `dig`
      * `chunk`
      * `mustChunk`
  - type: UUIDs
    functions: |
      * `uuidv4`
  - type: URLs
    functions: |
      * `urlParse`
      * `urlJoin`
{% endtable %}
<!--vale on -->

## Trusted origins

{{site.identity}} authorization servers can contain an allowlist of web origins. Trusted origins control whether browser-based JavaScript can read a cross-origin response from your authorization server (also known as Cross-Origin Resource Sharing, or CORS). Use trusted origins to allow browser code to read a response from the authorization server.

This is separate from whether the authorization server accepts a request. For example, any client with valid credentials can always call the token endpoint directly (via curl, a backend, or similar), regardless of origin.

Origin enforcement only applies to requests that trigger a CORS preflight. A plain request using only standard headers doesn't trigger a preflight, and the trusted origins allowlist doesn't restrict access to the authorization server endpoints for such requests.

To enable trusted origins, do the following:

{% navtabs "set trusted origins" %}
{% navtab "{{site.konnect_short_name}} UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **Identity** > [**Authorization servers**](https://cloud.konghq.com/identity/auth-servers).
1. Select your authorization server.
1. From the **Actions** dropdown menu, select **Edit**.
1. Under **Token settings**, open **Show advanced configuration**.
1. In **Trusted origins**, enter up to 16 origin URIs, separated by a comma.
   For example:
   
1. Click **Save**.
{% endnavtab %}
{% navtab "{{site.konnect_short_name}} API" %}
You can set trusted origins on either:

- A new authorization server with a `POST` request on the [`createAuthServer` endpoint](/api/konnect/kong-identity/v1/#/operations/createAuthServer):
<!--vale off-->
{% capture create-auth-server-trusted-origins %}
{% konnect_api_request %}
url: /v1/auth-servers
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: "Appointments Dev"
  audience: "http://myhttpbin.dev"
  trusted_origins:
    - "https://example.com"
{% endkonnect_api_request %}
{% endcapture %}
{{ create-auth-server-trusted-origins | indent: 3 }}
<!--vale on-->
- An existing authorization server with a `PATCH` request on the [updateAuthServer endpoint](/api/konnect/kong-identity/v1/#/operations/updateAuthServer). On every `PATCH` request, make sure to include the entire trusted origins list, plus the URL you want to add to your authorization server. Otherwise, if you send a `PATCH` request with a single array, this single value replaces your entire allowlist:
<!--vale off-->
{% capture update-auth-server-trusted-origins %}
{% konnect_api_request %}
url: /v1/auth-servers/{authServerId}
status_code: 200
method: PATCH
headers:
  - 'Content-Type: application/json'
body:
  trusted_origins:
    - "https://example.com"
    - "https://app.example.com"
{% endkonnect_api_request %}
{% endcapture %}
{{ update-auth-server-trusted-origins | indent: 3 }}
<!--vale on-->  
{% endnavtab %}
{% endnavtabs %}

## Principals and directories

{% include sections/principals-and-directories.md %}

For more information, see the [Principals](/identity/principals/) and [Directories](/identity/directories/) references.

## Create an auth server, claim, and client in {{site.identity}}

To configure {{site.identity}}, do the following:

{% navtabs "api-version" %}
{% navtab "{{site.konnect_short_name}} UI" %}
1. In the {{site.konnect_short_name}} sidebar, click [**Identity**](https://cloud.konghq.com/identity/).
1. Click **New authorization server**.
1. In the **Name** field, enter a name.
1. In the **Audience** field, enter the audience.
   
   {:.info}
   > **Note:** The value in the **Audience** field is the audience that the token is intended for, like a client ID or the upstream URL of the Gateway Service for the API resource. For example, `https://api.example.com/payments` and `http://myhttpbin.dev`. If you don't have an intended audience, you can put a placeholder value, like `orders-api`, in this field.
1. In the **DCR default access token duration** field, enter `1800`. Clients registered through [DCR](/dev-portal/dynamic-client-registration/) use this duration. For more information, see [Access token duration](#access-token-duration).
1. Click **Create**.
1. Click **New scope**.
1. In the **Name** field, enter a name for your scope.
1. Click **Create**.
1. Navigate back to your authorization server.
1. Click **New claim**.
1. In the **Name** field, enter a name for your claim.
1. In the **Value** field, enter the value for your claim. These can also be [dynamic](#dynamic-claim-templates).
1. From the **When to include this claim in tokens** dropdown menu, select an option.
1. Click **Create**.
1. Navigate back to your authorization server.
1. Click **New client**. 
1. In the **Name** field, enter a name for your client.
1. From the **Allowed scopes** dropdown menu, [select an option](#claim-configuration).
1. Click **Create**.
1. Copy and save your client ID and secret. 
{% endnavtab %}
{% navtab "{{site.konnect_short_name}} API" %}
1. Create an auth server using the [`/v1/auth-servers` endpoint](/api/konnect/kong-identity/v1/#/operations/createAuthServer):
<!--vale off-->
{% capture auth-server %}
{% konnect_api_request %}
url: /v1/auth-servers
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: "Appointments Dev"
  audience: "http://myhttpbin.dev"
  description: "Auth server for the Appointment dev environment"
  dcr_default_access_token_duration: 1800
{% endkonnect_api_request %}
{% endcapture %}
{{ auth-server | indent: 3 }}
<!--vale on-->
1. Export the auth server ID and issuer URL:
   ```sh
   export AUTH_SERVER_ID='YOUR-AUTH-SERVER-ID'
   export ISSUER_URL='YOUR-ISSUER-URL'
   ```
1. Configure a scope in your auth server using the [`/v1/auth-servers/$AUTH_SERVER_ID/scopes` endpoint](/api/konnect/kong-identity/v1/#/operations/createAuthServerScope):
<!--vale off-->
{% capture scope %}
{% konnect_api_request %}
url: /v1/auth-servers/$AUTH_SERVER_ID/scopes 
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: "my-scope"
  description: "Scope to test Kong Identity"
  default: false
  include_in_metadata: false
  enabled: true
{% endkonnect_api_request %}
{% endcapture %}
{{ scope | indent: 3 }}
<!--vale on-->
1. Export your scope ID:
   ```sh
   export SCOPE_ID='YOUR-SCOPE-ID'
   ```
1. Configure a custom claim using the [`/v1/auth-servers/$AUTH_SERVER_ID/claims` endpoint](/api/konnect/kong-identity/v1/#/operations/createAuthServerClaim):
<!--vale off-->
{% capture claim %}
{% konnect_api_request %}
url: /v1/auth-servers/$AUTH_SERVER_ID/claims 
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: "test-claim"
  value: test
  include_in_token: true
  include_in_all_scopes: false
  include_in_scopes: 
  - $SCOPE_ID
  enabled: true
{% endkonnect_api_request %}
{% endcapture %}
{{ claim | indent: 3 }}

1. Configure the client using the [`/v1/auth-servers/$AUTH_SERVER_ID/clients` endpoint](/api/konnect/kong-identity/v1/#/operations/createAuthServerClient):
<!--vale off-->
{% capture client %}
{% konnect_api_request %}
url: /v1/auth-servers/$AUTH_SERVER_ID/clients
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: Client
  grant_types:
    - client_credentials
  allow_all_scopes: false
  allow_scopes:
    - $SCOPE_ID
  access_token_duration: 3600
  id_token_duration: 3600
  response_types:
    - id_token
    - token
{% endkonnect_api_request %}
{% endcapture %}
{{ client | indent: 3 }}

1. Export your client secret and client ID:
   ```sh
   export CLIENT_SECRET='YOUR-CLIENT-SECRET'
   export CLIENT_ID='YOUR-CLIENT-ID'
   ```
{% endnavtab %}
{% navtab "Terraform" %}
Use the [`konnect_identity_auth_server`](https://github.com/Kong/terraform-provider-konnect/blob/main/examples/resources/identity_auth_server.tf) and [`konnect_identity_auth_server_client`](https://github.com/Kong/terraform-provider-konnect/blob/main/examples/resources/konnect_identity_auth_server_client.tf) resources:

```hcl
resource "konnect_identity_auth_server" "my_auth_server" {
  name                              = "Appointments Dev"
  audience                          = "http://myhttpbin.dev"
  description                       = "Auth server for the Appointment dev environment"
  dcr_default_access_token_duration = 1800
}

resource "konnect_identity_auth_server_client" "my_client" {
  auth_server_id        = konnect_identity_auth_server.my_auth_server.id
  name                  = "Client"
  grant_types           = ["client_credentials"]
  allow_all_scopes      = false
  response_types        = ["id_token", "token"]
  access_token_duration = 3600
  id_token_duration     = 3600
}
```

The `dcr_default_access_token_duration` on the auth server applies to clients registered through DCR. The `access_token_duration` on a client applies to that client only. For more information, see [Access token duration](#access-token-duration).
{% endnavtab %}
{% endnavtabs %}
