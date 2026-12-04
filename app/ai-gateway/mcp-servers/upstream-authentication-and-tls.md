---
title: "AI MCP Server upstream authentication and TLS"
content_type: reference
layout: reference_with_schema
description: Configure how an AI MCP Server authenticates to its upstream service and secures the upstream connection with TLS.
breadcrumbs:
  - /ai-gateway/
  - /ai-gateway/entities/
  - /ai-gateway/entities/ai-mcp-server/
schema:
  api: konnect/ai-gateway
  path: /schemas/AIGatewayMCPServer
permalink: /ai-gateway/mcp-servers/upstream-authentication-and-tls/
products:
  - ai-gateway
works_on:
  - on-prem
  - konnect
tools:
  - konnect-api
  - kongctl
tags:
  - ai
  - mcp
min_version:
  ai-gateway: '2.0'
related_resources:
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: Authenticate to a GitHub MCP server with Token Vault and Okta
    url: /ai-gateway/use-token-vault-with-github-mcp-server/
---

## Upstream authentication

{{site.ai_gateway}} provides two authentication levels:

* **Access control and AI Auth Strategies:** Govern who can reach the AI MCP Server.
* **Upstream authentication:** Set with [`config.upstream.auth`](#schema-aigateway-mcpserver-config-upstream). This controls how {{site.ai_gateway}} authenticates itself to external services. By default, {{site.ai_gateway}} proxies these requests without adding credentials.

This applies to the AI MCP Server modes that make requests to an upstream service.
The `aws` upstream authentication type is supported on `passthrough-listener`, `upstream-server`, `conversion-listener`, and `conversion-only`.
`upstream-server`, `conversion-listener`, and `conversion-only` require {{site.ai_gateway}} 2.4 or later. On earlier versions, the API rejects `aws` on these modes with a `400` error.

A `listener` AI MCP Server has no upstream of its own, since it only aggregates tools from other AI MCP Servers.

`config.upstream.auth` is also distinct from [`config.server.tools_list_auth`](/ai-gateway/mcp-servers/tool-aggregation/#tool-list-authentication), which only authenticates the one-time fetch of an `upstream-server`'s tool list, not the tool-call requests themselves.

### AWS IAM (SigV4)

Some upstream services don't accept bearer tokens or API keys at all, and only accept requests signed with AWS IAM (SigV4), such as a service fronted by an IAM-protected Amazon API Gateway. For these, set `config.upstream.auth.type` to `aws`.

{{site.ai_gateway}} signs each proxied request using the credentials you provide:

* Static IAM user credentials, `access_key_id` and `secret_access_key`, optionally paired with a `session_token` for temporary credentials
* Environment auto-detection when you omit `access_key_id` and `secret_access_key`, for example, an EC2 instance profile or environment variables
* Role assumption through `assume_role_arn` and `role_session_name`, layered on top of either credential source. Recommended for production use and cross-account access.

Set `region` to override the region. Otherwise, {{site.ai_gateway}} infers it from the environment, and `sts_endpoint_url` to use a custom AWS STS endpoint when assuming a role.

Upstream authentication is independent of client-side `access.auth_strategies`.
For example, clients can authenticate to {{site.ai_gateway}} with OpenID Connect through an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), while {{site.ai_gateway}} signs requests to the upstream with SigV4.

A single `config.upstream.auth` block applies to all tools of the AI MCP Server.
Per-tool `upstream.auth` overrides aren't supported.

### Signing service and region

{{site.ai_gateway}} reads the SigV4 signing service from the upstream host:

{% table %}
columns:
  - title: Upstream host
    key: host
  - title: Signing service
    key: service
rows:
  - host: "`[<id>.]<service>.<region>.amazonaws.com`, for example `abc123.execute-api.us-east-1.amazonaws.com`"
    service: "`<service>`, for example `execute-api`"
  - host: "`<id>.<service>.<region>.vpce.amazonaws.com` (VPC interface endpoint)"
    service: "`<service>`"
  - host: "`<id>.lambda-url.<region>.on.aws` (Lambda function URL)"
    service: "`lambda`"
{% endtable %}

For any other host, such as a custom domain name or an `amazonaws.com.cn` host, {{site.ai_gateway}} signs requests for `bedrock-agentcore`. Other AWS services reject these signatures, so set `config.url` to the service's default endpoint instead of a custom domain.

Set `region` explicitly if the Data Plane environment doesn't provide the region you want to sign for. Otherwise, {{site.ai_gateway}} infers it from the environment. The region isn't read from the host. If neither `region` nor the environment provides a region, the request fails.

### Credential sources

{{site.ai_gateway}} uses static credentials (`access_key_id`, `secret_access_key`, and optionally `session_token`) if you set them.
Otherwise, it uses the Data Plane's default AWS credential provider chain.
In either case, you can set `assume_role_arn` to assume a role before signing.

{:.info}
> `secret_access_key` and `session_token` are write-only and [referenceable](/gateway/entities/vault/#how-do-i-reference-secrets-stored-in-a-vault)
> fields. Store them in a vault instead of in plaintext.

{% entity_example %}
type: mcp_server
data:
  display_name: KongAir Tools MCP Server
  name: kongair-tools-mcp
  type: passthrough-listener
  config:
    url: https://tools.execute-api.us-east-1.amazonaws.com/prod
    route:
      paths:
        - /kongair-tools
    upstream:
      auth:
        type: aws
        region: us-east-1
        assume_role_arn: arn:aws:iam::123456789012:role/mcp-tool-access
        role_session_name: kong-ai-gateway
{% endentity_example %}

The following `conversion-listener` example calls an IAM-protected Amazon API Gateway endpoint.
Clients authenticate to {{site.ai_gateway}} with OpenID Connect through an [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), and {{site.ai_gateway}} signs the converted upstream requests with SigV4 for `execute-api`, which it reads from the host:

{% entity_example %}
type: mcp_server
data:
  display_name: KongAir Flights MCP Server
  name: kongair-flights-mcp
  type: conversion-listener
  access:
    auth_strategies:
      - oidc-strategy
  config:
    url: https://abc123.execute-api.us-east-1.amazonaws.com/prod
    route:
      paths:
        - /kongair-flights
    upstream:
      auth:
        type: aws
        region: us-east-1
        assume_role_arn: arn:aws:iam::123456789012:role/mcp-tool-access
  tools:
    - name: get-flight-status
      description: Get the status of a flight
      method: GET
      path: /kongair-flights/flights/{flightId}
      parameters:
        - name: flightId
          in: path
          required: true
          schema:
            type: string
          description: ID of the flight
{% endentity_example %}


### Token Vault

Some upstream services need to know who is calling, so a shared API key isn't enough. [Token Vault](/identity/token-vault/) gives each caller, whether a user or an agent, its own short-lived credential.

To use the Token Vault, you need to enable it and add external services [providers](/identity/token-vault/#providers/), like GitHub or Slack. After that, the AI MCP Server **Upstream authentication** section displays the available providers you can use in your setup.

This configuration example shows how to set up upstream authentication using the Token Vault:

{% entity_example %}
type: mcp_server
data:
  display_name: GitHub MCP Server
  name: github-mcp
  type: passthrough-listener
  config:
    url: https://mcp.example.com
    route:
      paths:
        - /github-mcp
    upstream:
      auth:
        type: token_vault
        token_vault:
          directory: default
          provider: github
{% endentity_example %}

Replace the following values:

* `directory`: Your [directory](/identity/directories/) name, default name being `default`.
* `provider`: The [provider](/identity/token-vault/#providers/) to use for authentication, for example, `github`.

When using the Token Vault, {{site.ai_gateway}} checks every request to verify if the user has been enrolled. If the caller (a user or an agent) isn't enrolled in the system, it returns an enrollment URL before approving access to the MCP server.

To avoid checking every request, you can set up a credential caching strategy with Redis.

#### Credential caching

{{site.ai_gateway}} caches exchanged credentials so it doesn't call the Token Vault on every request:

* **Per node (always on).** If a caller sends several requests at once, the gateway makes one credential exchange and shares the result with all of them.
* **Redis (optional).** When you configure Redis, {{site.ai_gateway}} caches credentials in it, encrypted. A caller enrolled through one node gets a cache hit on every other node.

A cached credential lives for 5 minutes or until its own `expires_in`, whichever is shorter.

## Upstream TLS

{% include md/ai-gateway/v2/upstream-tls.md name='AI MCP Server' schema_prefix='schema-aigateway-mcpserver-config' %}

These fields work in every [server mode](/ai-gateway/entities/ai-mcp-server/#server-modes) that connects to an upstream: `conversion-only`, `conversion-listener`, `passthrough-listener`, and `upstream-server`.
The `listener` mode doesn't accept them, because a listener only aggregates tools from other AI MCP Servers and doesn't connect to an upstream itself.

In the following example, the AI MCP Server presents the `mcp-client-cert` certificate to the upstream and verifies the upstream against the `kongair-internal-root-ca` CA:

{% entity_example %}
type: mcp_server
data:
  display_name: KongAir Internal MCP Server
  name: kongair-internal-mcp
  type: passthrough-listener
  config:
    url: https://mcp.internal.kongair.com
    route:
      paths:
        - /kongair-internal
    certificates:
      - mcp-client-cert
    ca_certificates:
      - kongair-internal-root-ca
{% endentity_example %}

## Schema

{% entity_schema %}
