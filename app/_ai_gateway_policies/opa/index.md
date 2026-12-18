---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
description: 'Authorize requests to your {{site.ai_gateway}} AI Models, AI Agents, and AI MCP Servers against policies that you keep in Open Policy Agent (OPA).'
categories:
  - security
tags:
  - authorization
  - opa
  - ai
search_aliases:
  - open policy agent
  - opa
related_resources:
  - text: AI Policy entity
    url: /ai-gateway/entities/ai-policy/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/
  - text: AI Agent entity
    url: /ai-gateway/entities/ai-agent/
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
---

If your authorization rules already live in [Open Policy Agent](https://openpolicyagent.org/) (OPA), use the OPA [AI Policy](/ai-gateway/entities/ai-policy/) to enforce them on {{site.ai_gateway}} traffic.
The Policy sends details of each request to your OPA server and lets the request through only when OPA allows it.
When OPA denies the request, {{site.ai_gateway}} rejects it and doesn't send it to the upstream.
The Policy works with [AI Models](/ai-gateway/entities/ai-model/), [AI Agents](/ai-gateway/entities/ai-agent/), and [AI MCP Servers](/ai-gateway/entities/ai-mcp-server/).

## Use cases

The following are common ways to use the OPA Policy:

<!--vale off-->
{% table %}
columns:
  - title: Use case
    key: usecase
  - title: Description
    key: description
rows:
  - usecase: Only some teams may call an AI Model
    description: |
      Write an OPA rule on a request header, such as a team name.
      OPA denies other requests, and {{site.ai_gateway}} returns `403`.
  - usecase: A request must meet a rule about its content
    description: |
      Enable `include_parsed_json_body_in_opa_input` and write a rule on the body, for example on the model name.
      The Policy sends the body for AI Models, AI Agents, and AI MCP Servers.
  - usecase: Only approved methods may run on an AI MCP Server
    description: Write a rule on `input.request.http.parsed_body.method` to allow only the JSON-RPC methods that you approve.
  - usecase: A rejection needs a specific status code and message
    description: Return an object with `status` and `message` from your OPA policy.
  - usecase: The upstream needs headers that depend on the decision
    description: |
      Return an object with `allow` set to `true` and a `headers` map.
      {{site.ai_gateway}} adds the headers to the request that it sends to the upstream.
{% endtable %}
<!--vale on-->

## Connect to OPA

Set these parameters to the address of your OPA server and the policy to evaluate:

* [`config.opa_host`](/ai-gateway/policies/opa/reference/#schema--config-opa-host) and [`config.opa_port`](/ai-gateway/policies/opa/reference/#schema--config-opa-port): the host name and port of the OPA server.
* [`config.opa_path`](/ai-gateway/policies/opa/reference/#schema--config-opa-path) (required): the path of the OPA document to evaluate, for example `/v1/data/my_policies/allow`.

For a configuration with a custom host and port, see [Connect to an OPA server](/ai-gateway/policies/opa/examples/custom-host-and-port/).

### Use HTTPS

When you set [`config.opa_protocol`](/ai-gateway/policies/opa/reference/#schema--config-opa-protocol) to `https`, the data plane must trust the certificate authority that signed the certificate of the OPA server.
When it doesn't, the Policy returns `500` to the client and the data plane records `failed to connect to OPA server` and the certificate error in its error log.

While the [`tls_certificate_verify`](/ai-gateway/configuration/#tls-certificate-verify) property is `on` (the default), {{site.ai_gateway}} rejects a configuration on the data plane that sets [`config.ssl_verify`](/ai-gateway/policies/opa/reference/#schema--config-ssl-verify) to `false`.
The data plane then keeps running with its previous configuration.

## OPA input

{{site.ai_gateway}} sends OPA a JSON document with the details of the request.
In your OPA policy, the document is available as `input`.
For example, use `input.request.http.querystring.page` to refer to a `page` query parameter.

The document always contains these fields:

{% table %}
columns:
  - title: Field
    key: field
  - title: Description
    key: description
rows:
  - field: "`client_ip`"
    description: The IP address of the client.
  - field: "`request.http.host`"
    description: The host name that the client used in the request.
  - field: "`request.http.port`"
    description: The port that the client sent the request to.
  - field: "`request.http.method`"
    description: The HTTP method of the request.
  - field: "`request.http.scheme`"
    description: "`http` or `https`, the protocol that the client used."
  - field: "`request.http.path`"
    description: The path of the request.
  - field: "`request.http.querystring`"
    description: The query string of the request as key-value pairs.
  - field: "`request.http.headers`"
    description: The headers of the request as key-value pairs.
  - field: "`request.http.tls`"
    description: The TLS details of the request, when the client connected over HTTPS and {{site.ai_gateway}} terminated the TLS connection.
{% endtable %}

For example, a `POST` request to `/my-agent/a/b?foo=bar` produces this input:

```json
{
  "input": {
    "client_ip": "203.0.113.5",
    "request": {
      "http": {
        "host": "localhost",
        "port": 8000,
        "method": "POST",
        "scheme": "http",
        "path": "/my-agent/a/b",
        "querystring": {
          "foo": "bar"
        },
        "headers": {
          "accept": "*/*",
          "content-type": "application/json",
          "host": "localhost:8000"
        },
        "tls": {}
      }
    }
  }
}
```

By default, OPA receives only the request details.
To send more, use the `include_*` parameters:

* Set [`config.include_parsed_json_body_in_opa_input`](/ai-gateway/policies/opa/reference/#schema--config-include-parsed-json-body-in-opa-input) to send the JSON request body as `request.http.parsed_body`.
* Set [`config.include_consumer_in_opa_input`](/ai-gateway/policies/opa/reference/#schema--config-include-consumer-in-opa-input) to send the [AI Consumer](/ai-gateway/entities/ai-consumer/) that the request authenticated as, in `consumer`.

The [configuration reference](/ai-gateway/policies/opa/reference/) lists the other `include_*` parameters.
The `route` and `service` parameters add objects that {{site.ai_gateway}} creates internally, so base your OPA rules on other fields.

For an AI MCP Server, the JSON-RPC message is in the request body.
To write rules on its method, enable `include_parsed_json_body_in_opa_input` and use `input.request.http.parsed_body.method`.

For a configuration that sends the parsed request body to OPA, see [Authorize requests by their body](/ai-gateway/policies/opa/examples/authorize-by-request-body/).

## OPA response

OPA must return the result of the policy evaluation as a boolean or an object.

### Boolean response

When OPA returns `true`, the request proceeds.
When OPA returns `false`, {{site.ai_gateway}} rejects the request with a `403` status code and the message `unauthorized`.

For example, this OPA policy allows requests that have an `x-team` header with the value `platform`:

```rego
package my_policies

default allow := false

allow if input.request.http.headers["x-team"] == "platform"
```

To evaluate it, set `opa_path` to `/v1/data/my_policies/allow`.
Keep the `default allow := false` line.
When no rule matches and the policy doesn't define a default, OPA returns an undefined result, and the Policy returns `500`.

### Object response

Use a boolean for a plain allow or deny.
Return an object to set the status code or message of a rejection, or to pass headers to the upstream.
The object has these fields:

{% table %}
columns:
  - title: Field
    key: field
  - title: Description
    key: description
rows:
  - field: "`allow`"
    description: Required. A boolean that says whether to allow the request.
  - field: "`status`"
    description: The status code of the response when `allow` is `false`. The default is `403`.
  - field: "`message`"
    description: The message of the response when `allow` is `false`, as a string or an object. The default is `unauthorized`.
  - field: "`headers`"
    description: Key-value pairs of headers. When `allow` is `true`, {{site.ai_gateway}} adds them to the request that it sends to the upstream. When `allow` is `false`, it adds them to the response.
{% endtable %}

### Errors

The Policy returns `500` to the client when:

* The result has a type other than boolean or object.
* The result is undefined, or the `opa_path` document doesn't exist.
* OPA returns a status code other than `200`.
* {{site.ai_gateway}} can't connect to the OPA server.

## Scopes

Apply the OPA Policy globally to authorize all {{site.ai_gateway}} traffic.
Attach it to an [AI Model](/ai-gateway/entities/ai-model/), an [AI Agent](/ai-gateway/entities/ai-agent/), or an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/) to authorize only that entity's traffic.
For details about how scopes work, see [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes).

* **AI MCP Server scope:** the Policy calls OPA for every JSON-RPC message, including `initialize`.
  When OPA denies `initialize`, the client can't start a session.
* **Global scope:** the Policy calls OPA before {{site.ai_gateway}} authenticates the caller.
  A request that fails authentication reaches OPA as the `anonymous` consumer.
  When OPA denies it, the client gets the OPA response instead of `401`.
  When OPA allows it, the client gets the `401`.

The [IP Restriction Policy](/ai-gateway/policies/ip-restriction/) runs before the OPA Policy, so OPA doesn't see requests that IP Restriction rejects.

## Limitations

The OPA Policy doesn't support AI Consumer and AI Consumer Group scopes.
The control plane rejects the configuration.
