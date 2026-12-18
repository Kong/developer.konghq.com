---
title: Redact PII in MCP tool calls
content_type: how_to
permalink: /ai-gateway/redact-pii-in-mcp-tool-calls/

description: Use the AI MCP Sanitizer Policy to redact personally identifiable information (PII) in the arguments an agent sends to an MCP tool and in the result the tool returns.

products:
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.4'

tools:
  - kongctl

entities:
  - ai-mcp-server
  - ai-policy

tags:
  - ai
  - mcp
  - security
  - dlp

tldr:
  q: How do I keep PII out of MCP tool calls?
  a: |
    Start the AI PII Anonymizer service.
    Create an AI MCP Sanitizer [AI Policy](/ai-gateway/entities/ai-policy/) that targets `tool_arguments` and `tool_results`, and attach it to an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/).
    {{site.ai_gateway}} then sends the tool server placeholders instead of the PII in the arguments.
    It also returns placeholders instead of the PII in the result.

related_resources:
  - text: AI MCP Sanitizer Policy
    url: /ai-gateway/policies/ai-mcp-sanitizer/
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: Map a RESTful API to MCP tools
    url: /ai-gateway/map-api-to-mcp-tools/
  - text: AI audit log reference
    url: /ai-gateway/ai-audit-log-reference/#ai-mcp-sanitizer-logs

prereqs:
  inline:
    - title: Petstore API
      include_content: prereqs/third-party/swagger-petstore
    - title: Node.js
      content: |
        This tutorial uses the [MCP Inspector CLI](https://modelcontextprotocol.io/docs/tools/inspector#cli) to call MCP tools. Install [Node.js](https://nodejs.org/) so you can run it with `npx`.

cleanup:
  inline:
    - title: Stop the PII service
      content: |
        ```sh
        docker rm -f ai-pii-service
        ```
        {: data-test-cleanup="block" }
    - title: Stop Petstore API
      include_content: cleanup/third-party/swagger-petstore
    - title: Clean up {{site.ai_gateway}} resources
      include_content: cleanup/products/ai-gateway
---

## Start the AI PII Anonymizer service

The AI MCP Sanitizer Policy sends the text it sanitizes to the [AI PII Anonymizer service](/ai-gateway/policies/ai-mcp-sanitizer/#ai-pii-anonymizer-service). Run the English image on the same Docker network as the data plane:

```sh
docker run -d \
  --name ai-pii-service \
  --network kong-ai-quickstart-net \
  kong/ai-pii-service:v0.4.0-en
```
{: data-test-step="block" }

The data plane reaches the service by its container name, `ai-pii-service`, on port `8080`.

## Create the AI MCP Sanitizer Policy and an AI MCP Server

Create the AI MCP Sanitizer Policy and an AI MCP Server that exposes two Petstore operations as MCP tools. The AI MCP Server references the Policy, so the Policy applies to every `tools/call` request to this server.

The Policy redacts email addresses and phone numbers. It targets both `tool_arguments` and `tool_results`, and `recover_redacted` must be `false` when you target `tool_results`.

{% entity_examples %}
ai_gateway_policies:
  - ref: mcp-sanitizer
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: mcp-sanitizer
    display_name: MCP sanitizer
    type: ai-mcp-sanitizer
    config:
      anonymize:
        - email
        - phone
      sanitize_targets:
        - tool_arguments
        - tool_results
      host: ai-pii-service
      port: 8080
      recover_redacted: false
      stop_on_error: true

ai_gateway_mcp_servers:
  - ref: petstore-mcp
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: petstore-mcp
    display_name: Petstore API
    type: conversion-listener
    enabled: true
    policies:
      - !ref mcp-sanitizer#name
    config:
      url: http://host.docker.internal:8080/api/v3
      route:
        paths:
          - /petstore
    tools:
      - name: create-user
        description: Create a user
        method: POST
        path: /petstore/user
        request_body:
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: integer
                  username:
                    type: string
                  email:
                    type: string
                  phone:
                    type: string
      - name: get-user-by-name
        description: Get a user by username
        method: GET
        path: /petstore/user/{username}
        parameters:
          - name: username
            in: path
            required: true
            schema:
              type: string
            description: Username of the user to retrieve
{% endentity_examples %}

## Create a user directly in the Petstore API

Create a user directly in the Petstore API, so that its email address and phone number don't go through the Policy. Later, you read this user back through {{site.ai_gateway}}:

```sh
curl -s -X POST http://localhost:8080/api/v3/user \
  -H 'Content-Type: application/json' \
  -d '{"id":9002,"username":"milo","email":"john.smith@example.com","phone":"415-555-0178"}'
```
{: data-test-step="block" data-test-retry-count="6" }

## Create a user through the AI MCP Server

Call the `create-user` tool with an email address and a phone number:

<!--vale off-->
{% validation custom-command %}
command: |
  npx -y @modelcontextprotocol/inspector@0.22.0 --cli \
    http://localhost:8000/petstore \
    --transport http --method tools/call \
    --tool-name create-user \
    --tool-arg 'body={"id":9001,"username":"rex","email":"jane.doe@example.com","phone":"415-555-0132"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

## Validate

Check that the Policy redacted the tool call arguments and the tool call result.

### Check the tool call arguments

Read the first user directly from the Petstore API, without going through {{site.ai_gateway}}, to see what the tool server stored:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -s http://localhost:8080/api/v3/user/rex | jq '{username, email, phone}'
expected:
  return_code: 0
  message: |
    {
      "username": "rex",
      "email": "PLACEHOLDER1",
      "phone": "PLACEHOLDER2"
    }
render_output: false
{% endvalidation %}
<!--vale on-->

The tool server stored placeholders instead of the email address and the phone number. The username isn't PII that you selected in `anonymize`, so it stays unchanged:

```json
{
  "username": "rex",
  "email": "PLACEHOLDER1",
  "phone": "PLACEHOLDER2"
}
```
{:.no-copy-code}

### Check the tool call result

Call the `get-user-by-name` tool for the user that you created directly in the Petstore API:

<!--vale off-->
{% validation custom-command %}
command: |
  npx -y @modelcontextprotocol/inspector@0.22.0 --cli \
    http://localhost:8000/petstore \
    --transport http --method tools/call \
    --tool-name get-user-by-name \
    --tool-arg path_username=milo | jq -r '.content[0].text' | jq '{username, email, phone}'
expected:
  return_code: 0
  message: |
    {
      "username": "milo",
      "email": "PLACEHOLDER1",
      "phone": "PLACEHOLDER2"
    }
render_output: false
{% endvalidation %}
<!--vale on-->

The Petstore API stored the original email address and phone number, but the result that the agent receives contains placeholders instead:

```json
{
  "username": "milo",
  "email": "PLACEHOLDER1",
  "phone": "PLACEHOLDER2"
}
```
{:.no-copy-code}
