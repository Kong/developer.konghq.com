---
title: 'Analytics Dimensions'
name: 'Analytics Dimensions'

content_type: plugin
tier: enterprise

publisher: kong-inc
description: 'The Analytics Dimensions plugin adds your own fields, such as a department or a tenant, to each {{site.konnect_short_name}} Analytics event.'

products:
    - gateway

works_on:
    - konnect

min_version:
    gateway: '3.17'

topologies:
  konnect_deployments:
    - hybrid
    - cloud-gateways

tags:
  - analytics
  - monitoring

search_aliases:
  - analytics-dimensions
  - custom dimensions
  - custom analytics fields
  - chargeback

icon: analytics-dimensions.svg

categories:
  - analytics-monitoring

related_resources:
  - text: "{{site.observability}} Explorer"
    url: /observability/explorer/
  - text: Plugin expressions reference
    url: /gateway/plugins/expressions/
  - text: Conditional expressions for plugins
    url: /gateway/plugins/conditions/

faqs:
  - q: Can I declare different dimensions on different Routes?
    a: |
      No. The Analytics Dimensions plugin is global only, so one list of dimensions applies to all traffic in the control plane.
      To leave out a value on some Routes, write an expression that returns `null` for those Routes.
      For example, `route.name == "internal" ? null : http.headers.x_tenant_id` adds no value for the `internal` Route.
  - q: Why is a dimension missing from some analytics events?
    a: |
      If the source is absent, the Analytics Dimensions plugin adds no field.
      If the expression returns `null`, an empty string, a list, or a map, the plugin adds no field.
      If the expression fails at run time, the plugin adds no field and the data plane logs a `WARN` message that names the dimension.
      The data plane logs this message at most once per minute for each dimension.
  - q: Can a dimension value come from the response?
    a: No. In {{site.base_gateway}} 3.17, the expression variables describe the request only.
  - q: Does the Analytics Dimensions plugin change the proxied request?
    a: |
      No. The plugin only reads values.
      A failed expression never changes the request or the response.
  - q: Can a custom plugin still send `analytics.*` keys to {{site.konnect_short_name}} Analytics?
    a: |
      No. If another plugin sets a custom field that starts with `analytics.` with `kong.log.set_serialize_value`, {{site.base_gateway}} 3.17 and later drop that field from the analytics event.
      Only the dimensions that you declare in the Analytics Dimensions plugin use this prefix.
      Other log plugins still receive these fields.
  - q: Does the Analytics Dimensions plugin work without {{site.konnect_short_name}}?
    a: |
      No. If {{site.konnect_short_name}} Analytics is not enabled, {{site.base_gateway}} accepts the plugin configuration, but the plugin has no effect.
      Each worker logs this warning once:

      ```
      [analytics] the analytics-dimensions plugin has no effect: Konnect analytics is not enabled
      ```
---

The Analytics Dimensions plugin adds your own fields to each {{site.konnect_short_name}} Analytics event.
For example, you can add the department of the caller, or a tenant ID from a request header.

You declare up to 10 dimensions.
Each dimension has a `name` and a `value`.
The `value` is a [CEL expression](/gateway/plugins/expressions/) that {{site.base_gateway}} evaluates for each request.
{{site.base_gateway}} adds the result to the analytics event as `analytics.<name>`.
For example, a dimension named `department` becomes `analytics.department`.

<!-- TODO: Add how the dimension shows up in Explorer and the Requests API after the Analytics side is confirmed. -->

## How it works

The Analytics Dimensions plugin holds configuration only.
It does not run in the request phases.
{{site.base_gateway}} evaluates the dimensions at the start of the log phase. At that point, {{site.base_gateway}} builds the analytics event.
This has the following results:

* Requests that another plugin ends early, for example with a `401` or `429` response, also get the dimensions.
* Consumer, Consumer Group, and token values are final.
* Request headers have the value after other plugins changed them, for example the [Request Transformer](/plugins/request-transformer/) plugin.

The plugin applies to new requests after the next configuration sync.
It does not add dimensions to analytics events from earlier requests.

The plugin is global only.
You cannot scope it to a Gateway Service, Route, Consumer, or Consumer Group.
It supports HTTP traffic only.
For WebSocket and server-sent events, the values come from the first request of the connection.

## Write a value expression

A `value` expression uses the same variables as [plugin conditions](/gateway/plugins/conditions/).
For the list of variables, see [Available fields](/gateway/plugins/expressions/#available-fields).

Use the following rules to write an expression:

* Read a header with dot notation, in lowercase, with `_` in place of `-`. For example, `http.headers.x_tenant_id` reads the `X-Tenant-Id` header. Bracket notation, such as `http.headers["x-tenant-id"]`, is not supported.
* Read a single value from a list. For example, use `consumer_group.names[0]`, not `consumer_group.names`. A list or map result adds no field.
* Read only a top-level value of `kong.ctx.shared` with dot notation, for example `kong.ctx.shared.team`. The expression sees only string, number, and boolean values in `kong.ctx.shared`.
* Read a token claim from `access_token.claims.<name>` or `tokens.<source>.<type>.claims.<name>`.
* Do not wrap the expression in `default()`. A missing value already adds no field, so the schema rejects `default()`.

{{site.base_gateway}} converts the result of the expression to a string:

* A string stays the same. If it is longer than 256 bytes, {{site.base_gateway}} cuts it to 256 bytes on a UTF-8 character boundary.
* A number becomes its decimal string, and a boolean becomes `true` or `false`.
* `null`, an empty string, a list, or a map adds no field.

## Limits

{% table %}
columns:
  - title: Item
    key: item
  - title: Limit
    key: limit
rows:
  - item: Dimensions for each plugin
    limit: "10"
  - item: "`name` length"
    limit: 64 characters
  - item: "`name` format"
    limit: "One or more dot-separated segments. Each segment starts with a lowercase letter or a digit, and contains only lowercase letters, digits, `_`, and `-`. Each name must be unique."
  - item: "`value` length"
    limit: 1024 characters
  - item: Value sent to {{site.konnect_short_name}}
    limit: 256 bytes
{% endtable %}

## Denied sources

A dimension sends request data out of {{site.base_gateway}} to {{site.konnect_short_name}}.
To keep credentials out of the analytics data, the schema rejects an expression that reads any of the following sources:

{% table %}
columns:
  - title: Source
    key: source
  - title: Denied values
    key: denied
rows:
  - source: Request headers
    denied: "`Authorization`, `Proxy-Authorization`, `Cookie`, `X-Api-Key`, `apikey`, `Access-Token`, `X-Access-Token`, `X-Amz-Security-Token`, `Api-Key`, `X-Goog-Api-Key`"
  - source: Query arguments
    denied: "`apikey`, `api-key`, `access-token`, `token`, `jwt`"
  - source: "`kong.ctx.shared`"
    denied: "Keys that start with `authenticated_`, and `verified_tokens`, `callouts`, `proxy_cache_hit`, `llm_request_analytics`, and `ai_mcp_oauth2`. Also nested paths, and bracket notation."
  - source: Tokens
    denied: "`access_token` and `tokens` paths other than `claims`, for example `access_token.token`"
  - source: Plugin state
    denied: "All `plugins.*` variables"
{% endtable %}

{{site.base_gateway}} compares header and query names without case, and reads `_` as `-`.
For example, `http.headers.Proxy_Authorization` is rejected.

When you use a denied source, the Admin API or {{site.konnect_short_name}} API returns a `400` response that names the source.
For example:

```
the 'authorization' request header is a denied source
```

{:.warning}
> The schema only knows the default credential names.
> If you configure a custom credential name, for example a custom `key_names` value in the [Key Auth](/plugins/key-auth/) plugin, the schema cannot detect it.
> Do not use a header, query argument, or `kong.ctx.shared` key that carries a credential or personal data.
> You are responsible for the data that each expression sends to {{site.konnect_short_name}}.

## Choose a dimension source

Use sources that have a small set of possible values, such as a department, a team, a tenant, or a client app.
Do not use sources with a new value on most requests, such as request IDs, session IDs, full paths, or timestamps.

A client sets its own request headers, so a header value is a claim from the client, not proof.
For chargeback, use an identity source that {{site.base_gateway}} sets, such as Principal metadata, a Consumer Group, or a token claim.
