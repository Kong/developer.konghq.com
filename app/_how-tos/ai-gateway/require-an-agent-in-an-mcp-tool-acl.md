---
title: Require an approved agent in an MCP tool ACL
permalink: /ai-gateway/require-an-agent-in-an-mcp-tool-acl/
content_type: how_to
description: Write per-tool CEL-based ACLs on an AI MCP Server that read the agent making the request, using both exists() and list indexing on actors.

products:
  - ai-gateway
  - identity

works_on:
  - konnect

min_version:
  ai-gateway: '2.4'

entities:
  - ai-auth-strategy
  - ai-mcp-server
  - principal

tags:
  - ai
  - mcp
  - authorization
  - kong-identity
  - openid-connect
tools:
  - konnect-api

automated_tests: false

tldr:
  q: How do I allow an MCP tool only when an approved agent makes the request?
  a: |
    Configure `config.principals.actors` on an OpenID Connect [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) so that {{site.ai_gateway}} resolves the calling agent as a {{site.identity}} [Principal](/identity/principals/).
    Then write a per-tool [CEL-based ACL](/ai-gateway/entities/ai-mcp-server/#cel-based-acls) on the [AI MCP Server](/ai-gateway/entities/ai-mcp-server/) that reads `actors`, either with `exists()` or by indexing the list.
    A request from an agent that doesn't match is rejected with a `403`.

prereqs:
  inline:
    - title: Petstore API
      include_content: prereqs/third-party/swagger-petstore
    - title: Keycloak with a user and agent clients
      include_content: prereqs/auth/oidc/keycloak-actors-import
      icon_url: /assets/icons/keycloak.svg
    - title: "{{site.identity}} directory"
      include_content: prereqs/kong-identity-directory
      icon_url: /assets/icons/identity.svg

cleanup:
  inline:
    - title: Stop Petstore API
      include_content: cleanup/third-party/swagger-petstore
    - title: Destroy the Keycloak container
      include_content: cleanup/third-party/keycloak
      icon_url: /assets/icons/keycloak.svg
    - title: Clean up {{site.identity}} resources
      include_content: md/identity/delete_directory
      icon_url: /assets/icons/identity.svg
    - title: Clean up {{site.ai_gateway}} resources
      include_content: cleanup/products/ai-gateway
      icon_url: '/assets/icons/ai-gateway.svg'

related_resources:
  - text: Actors in the OpenID Connect AI Auth Strategy
    url: /ai-gateway/openid-connect/#actors
  - text: AI Policy conditions
    url: /ai-gateway/conditions/
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: Restrict a destructive MCP tool to agents your security team approved
    url: /ai-gateway/restrict-mcp-tools-to-approved-agents/
  - text: "{{site.identity}} principals"
    url: /identity/principals/
---

A token issued for a user identifies two parties: the user the request is made for, and the agent that makes it.
When an MCP tool needs to know which agent is calling, a rule on the user alone can't tell one agent from another.

In this guide you'll write two ACLs on one AI MCP Server, each reading the `actors` field a different way:

* `get-pets-by-status` uses `exists()` to allow any agent whose Principal has `secops_approved` set to `"true"`.
* `get-pet-by-id` indexes the first actor with `actors[0]` and `default()` to allow an agent whose `tier` is `3`.

You'll register an approved agent and an unapproved one, then call both tools with a token for each.

## Create the Principals

1. Create a Principal for the user:
   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  display_name: "dana"
  description: "A user who works through an AI agent"
extract_body:
  - name: 'id'
    variable: USER_PRINCIPAL_ID
capture:
  - variable: USER_PRINCIPAL_ID
    jq: ".id"
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->

1. Create a Principal for the approved agent.
   Its metadata is what the ACLs read:
   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  display_name: "support-agent"
  description: "An agent reviewed and approved by the security team"
  metadata:
    secops_approved: "true"
    tier: 3
extract_body:
  - name: 'id'
    variable: APPROVED_AGENT_ID
capture:
  - variable: APPROVED_AGENT_ID
    jq: ".id"
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->

1. Create a Principal for an agent that's registered but not approved:
   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  display_name: "prototype-agent"
  description: "An agent that has not been reviewed"
  metadata:
    tier: 1
extract_body:
  - name: 'id'
    variable: UNAPPROVED_AGENT_ID
capture:
  - variable: UNAPPROVED_AGENT_ID
    jq: ".id"
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->

## Link each Principal to a token claim

{{site.ai_gateway}} resolves a Principal by matching a claim in the verified token against an identity on the Principal.

1. Link the user to the `sub` claim:
   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$USER_PRINCIPAL_ID/identities
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  type: oidc
  issuer: $ISSUER
  claim:
    name: sub
    value: $USER_SUBJECT
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->

1. Link the approved agent to the `azp` claim, using the client ID the agent authenticates with:
   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$APPROVED_AGENT_ID/identities
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  type: oidc
  issuer: $ISSUER
  claim:
    name: azp
    value: $APPROVED_AGENT_CLIENT_ID
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->

1. Link the unapproved agent to the `azp` claim, using its own client ID:
   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$UNAPPROVED_AGENT_ID/identities
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  type: oidc
  issuer: $ISSUER
  claim:
    name: azp
    value: $UNAPPROVED_AGENT_CLIENT_ID
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->

## Get the directory name

The AI Auth Strategy references the directory by name:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories
status_code: 200
method: GET
extract_body:
  - name: 'data.0.name'
    variable: DIRECTORY_NAME
capture:
  - variable: DIRECTORY_NAME
    jq: ".data[0].name"
{% endkonnect_api_request %}
<!--vale on-->

## Create the AI Auth Strategy

Configure the AI Auth Strategy to resolve the user from `sub` and the agent from `azp`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/auth-strategies
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: actors-oidc
  display_name: Actors OIDC
  type: openid-connect
  config:
    issuer: $ISSUER
    using_pseudo_issuer: true
    jwks_endpoint: $JWKS_ENDPOINT
    token_endpoint: $TOKEN_ENDPOINT
    client_id:
      - $CLIENT_ID
    client_secret:
      - $CLIENT_SECRET
    auth_methods:
      - bearer
    cache_tokens_salt: actors-oidc-salt
    principals:
      enabled: true
      directory: $DIRECTORY_NAME
      error_on_miss: true
      actors:
        enabled: true
        sources:
          - type: claim
            claim:
              - azp
{% endkonnect_api_request %}
<!--vale on-->

In this example:
* `config.principals.actors.sources`: Has one source, which reads the `azp` claim and resolves it against the same directory. Each resolved actor is a full Principal, so its `metadata` is available to ACL expressions.
* `config.using_pseudo_issuer`, `config.jwks_endpoint`, and `config.token_endpoint`: Needed because Keycloak runs in Docker in this tutorial. Against a reachable identity provider, set `config.issuer` alone.

## Create the AI MCP Server

Create an AI MCP Server with two tools, each with its own ACL.
Both ACLs check `actors != null` first, because `actors` is `null` when the request has no actor.

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/mcp-servers
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: petstore-actors-mcp
  display_name: "Petstore API"
  type: conversion-listener
  enabled: true
  access:
    acl_attribute_type:
      - consumer
    auth_strategies:
      - actors-oidc
  config:
    url: http://host.docker.internal:8080/api/v3
    route:
      paths:
        - /petstore-actors
    server:
      timeout: 60000
  tools:
    - name: get-pets-by-status
      description: Find pets by status
      method: GET
      path: /petstore-actors/pet/findByStatus
      access:
        acls:
          allow_when:
            - 'actors != null && actors.exists(a, has(a.metadata.secops_approved) && a.metadata.secops_approved == "true")'
      parameters:
        - name: status
          in: query
          required: true
          schema:
            type: string
            enum:
              - available
              - pending
              - sold
          description: Status value to filter pets by
    - name: get-pet-by-id
      description: Find a pet by ID
      method: GET
      path: /petstore-actors/pet/{petId}
      access:
        acls:
          allow_when:
            - 'actors != null && default(actors[0].metadata.tier == 3, false)'
      parameters:
        - name: petId
          in: path
          required: true
          schema:
            type: integer
          description: ID of the pet to return
{% endkonnect_api_request %}
<!--vale on-->

In this example:
* `get-pets-by-status`: `actors.exists(a, ...)` is true when at least one actor matches. The `has()` check keeps the rule from failing on an actor that doesn't have `secops_approved` set.
* `get-pet-by-id`: `actors[0]` is the first actor, which is the only one here because the strategy has a single source. `default()` returns `false` when `tier` is missing instead of failing the request.

## Validate

Validate each rule with the [MCP Inspector CLI](https://modelcontextprotocol.io/docs/tools/inspector#cli), passing a bearer token in the `Authorization` header.
Both tokens have the same `sub`, the user `dana`. Only `azp`, the agent's client, differs.

An ACL denial is enforced on the route, before the request is dispatched as an MCP RPC, so {{site.ai_gateway}} returns a plain `HTTP 403 Forbidden` response rather than a JSON-RPC error object.
The MCP Inspector CLI reports that as a transport error and exits with a non-zero status.

### Get a token for each agent

1. Get a token for the user through the approved agent:
   <!--vale off-->
{% validation request-check %}
konnect_url: $KEYCLOAK_URL
url: /realms/master/protocol/openid-connect/token
method: POST
headers:
  - 'Content-Type: application/x-www-form-urlencoded'
form_url_encoded_data:
  grant_type: password
  client_id: $APPROVED_AGENT_CLIENT_ID
  client_secret: $APPROVED_AGENT_CLIENT_SECRET
  username: dana
  password: $USER_PASSWORD
extract_body:
  - name: "access_token"
    variable: TOKEN_VIA_APPROVED_AGENT
capture:
  - variable: TOKEN_VIA_APPROVED_AGENT
    jq: ".access_token"
status_code: 200
indent: 3
{% endvalidation %}
   <!--vale on-->

1. Get a token for the same user through the unapproved agent:
   <!--vale off-->
{% validation request-check %}
konnect_url: $KEYCLOAK_URL
url: /realms/master/protocol/openid-connect/token
method: POST
headers:
  - 'Content-Type: application/x-www-form-urlencoded'
form_url_encoded_data:
  grant_type: password
  client_id: $UNAPPROVED_AGENT_CLIENT_ID
  client_secret: $UNAPPROVED_AGENT_CLIENT_SECRET
  username: dana
  password: $USER_PASSWORD
extract_body:
  - name: "access_token"
    variable: TOKEN_VIA_UNAPPROVED_AGENT
capture:
  - variable: TOKEN_VIA_UNAPPROVED_AGENT
    jq: ".access_token"
status_code: 200
indent: 3
{% endvalidation %}
   <!--vale on-->

### Test the exists() rule

1. Call `get-pets-by-status` through the approved agent:
   <!--vale off-->
{% validation custom-command %}
command: |
  npx -y @modelcontextprotocol/inspector@0.22.0 --cli \
    $KONNECT_PROXY_URL/petstore-actors \
    --transport http --method tools/call \
    --tool-name get-pets-by-status \
    --tool-arg query_status=available \
    --header "Authorization: Bearer $TOKEN_VIA_APPROVED_AGENT"
expected:
  return_code: 0
render_output: false
{% endvalidation %}
   <!--vale on-->

   The call succeeds and returns a list of pets.

1. Call the same tool through the unapproved agent:
   <!--vale off-->
{% validation custom-command %}
command: |
  npx -y @modelcontextprotocol/inspector@0.22.0 --cli \
    $KONNECT_PROXY_URL/petstore-actors \
    --transport http --method tools/call \
    --tool-name get-pets-by-status \
    --tool-arg query_status=available \
    --header "Authorization: Bearer $TOKEN_VIA_UNAPPROVED_AGENT"
expected:
  return_code: 1
render_output: false
{% endvalidation %}
   <!--vale on-->

   The call is rejected with `HTTP 403 Forbidden`.

### Test the actors[0] rule

1. Call `get-pet-by-id` through the approved agent, whose `tier` is `3`:
   <!--vale off-->
{% validation custom-command %}
command: |
  npx -y @modelcontextprotocol/inspector@0.22.0 --cli \
    $KONNECT_PROXY_URL/petstore-actors \
    --transport http --method tools/call \
    --tool-name get-pet-by-id \
    --tool-arg path_petId=1 \
    --header "Authorization: Bearer $TOKEN_VIA_APPROVED_AGENT"
expected:
  return_code: 0
render_output: false
{% endvalidation %}
   <!--vale on-->

   The call is allowed. The Petstore API can return a `Pet not found` result if pet `1` doesn't exist, which still shows the ACL allowed the request.

1. Call the same tool through the unapproved agent, whose `tier` is `1`:
   <!--vale off-->
{% validation custom-command %}
command: |
  npx -y @modelcontextprotocol/inspector@0.22.0 --cli \
    $KONNECT_PROXY_URL/petstore-actors \
    --transport http --method tools/call \
    --tool-name get-pet-by-id \
    --tool-arg path_petId=1 \
    --header "Authorization: Bearer $TOKEN_VIA_UNAPPROVED_AGENT"
expected:
  return_code: 1
render_output: false
{% endvalidation %}
   <!--vale on-->

   The call is rejected with `HTTP 403 Forbidden`.
