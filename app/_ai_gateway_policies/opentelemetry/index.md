---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
related_resources:
  - text: OpenTelemetry metrics reference
    url: /ai-gateway/ai-otel-metrics/
  - text: Monitor AI Agent traffic with OpenTelemetry
    url: /ai-gateway/monitor-ai-agent-with-opentelemetry/
  - text: Monitor MCP traffic with OpenTelemetry
    url: /ai-gateway/monitor-mcp-traffic-with-otel/
  - text: "{{site.ai_gateway}} logs"
    url: /ai-gateway/ai-logs/
  - text: Logging Policies
    url: /ai-gateway/policies/?category=logging
---

The OpenTelemetry [AI Policy](/ai-gateway/entities/ai-policy/) provides metrics, traces, and logs in the OpenTelemetry format and can be used with any OpenTelemetry compatible backend.

You can configure a OpenTelemetry AI Policy to apply globally across every resource on your {{site.ai_gateway}} or only on resources where it is referenced.

The OpenTelemetry AI Policy allows you to collect data for the following signals:

- [Metrics](#metrics)
- [Tracing](#tracing)
- [Logging](#logging)
 
## Use cases

Common use cases for the OpenTelemetry AI Policy:

<!--vale off-->
{% table %}
columns:
  - title: Use case
    key: use_case
  - title: Description
    key: description
rows:
  - use_case: "[Monitor AI Agent traffic with OpenTelemetry](/ai-gateway/monitor-ai-agent-with-opentelemetry/)"
    description: Export A2A traces and metrics to an OTLP collector

  - use_case: "[Monitor MCP traffic with OpenTelemetry](/ai-gateway/monitor-mcp-traffic-with-otel/)"
    description: Export OTLP metrics for MCP tool traffic to a collector.

{% endtable %}
<!--vale on-->

{% include /md/ai-gateway/v2/policies/otel/collecting-otel-data.md plugin=page.name %}

## Resource attributes

Resource attributes describe the entity that produced the telemetry and are shared across all signals.

You can add or override resource attributes by configuring the [`config.resource_attributes`](./reference/#schema--config-resource-attributes) parameter. Custom resource attributes are merged with the default attributes and are included with all exported telemetry data. Some metric backends, such as Prometheus, apply resource attributes to every metric. Be mindful of the impact on cardinality.

## Metrics

{% include /md/ai-gateway/v2/policies/otel/ai-metric-setup.md  %}

For all available metrics, see the [OpenTelemetry metrics reference](/ai-gateway/ai-otel-metrics/).

### Identifying requests in metrics

Token counts and costs are only useful for chargeback if you can tell whose traffic they describe. 
{{site.ai_gateway}} can label each metric with the identity behind the request based on which identity type you use:

* An [AI Consumer](/ai-gateway/entities/ai-consumer/) you created
* A [Kong Identity Principal](/identity/principals/)
* The credential the caller authenticated with

Each source has its own setting and all of them are off by default. You can enable any combination of these. The labels only appear on metrics you've already turned on, so enable them alongside request count or bandwidth metrics.

Set [`config.metrics.enable_principal_attribute`](./reference/#schema--config-metrics-enable-principal-attribute) to `true` to attach the authenticated Principal's ID and display name.

In the following example:
* [`config.metrics.enable_request_metrics`](./reference/#schema--config-metrics-enable-request-metrics) adds request count metrics. 
* [`config.metrics.enable_bandwidth_metrics`](./reference/#schema--config-metrics-enable-bandwidth-metrics) adds request and response size metrics.
* `enable_principal_attribute` attaches the Principal attributes to whichever of those metrics are enabled.

{% entity_example %}
type: policy
data:
  display_name: OpenTelemetry - Principal Metrics
  name: opentelemetry
  type: opentelemetry
  config:
    metrics:
      endpoint: http://localhost:4318/v1/metrics
      push_interval: 10
      enable_request_metrics: true
      enable_bandwidth_metrics: true
      enable_principal_attribute: true
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

#### Attributing usage without an AI Consumer

If your users sign in through an identity provider, you most likely don't keep an AI Consumer for each one. That leaves per-user reporting with nothing to attribute usage to, short of mirroring every user into {{site.ai_gateway}} and keeping that list in sync.

Set [`config.metrics.enable_credential_attribute`](./reference/#schema--config-metrics-enable-credential-attribute) to `true` to label metrics with the identity the caller authenticated as, read from the credential itself instead of a Consumer record. When you authenticate with [OpenID Connect](/ai-gateway/openid-connect/) and don't map Consumers, that identity is the token claim configured on the auth strategy, which defaults to the subject claim.

This setting and the AI Consumer attribute both label the token usage and cost metrics, which is what chargeback reports run on. The Principal attribute only labels request count and bandwidth.

These attributes are added to the enabled metrics:

<!--vale off-->
{% table %}
columns:
  - title: Metric attribute
    key: attribute
  - title: Config
    key: config
  - title: Description
    key: description
rows:
  - attribute: "`kong.auth.consumer.name`"
    config: "[`enable_consumer_attribute`](./reference/#schema--config-metrics-enable-consumer-attribute)"
    description: Name of the authenticated AI Consumer.
  - attribute: "`kong.auth.principal.id`"
    config: "[`enable_principal_attribute`](./reference/#schema--config-metrics-enable-principal-attribute)"
    description: ID of the authenticated Principal managed by {{site.identity}}.
  - attribute: "`kong.auth.principal.display_name`"
    config: "[`enable_principal_attribute`](./reference/#schema--config-metrics-enable-principal-attribute)"
    description: Display name of the authenticated Principal managed by {{site.identity}}.
  - attribute: "`kong.auth.credential.id`"
    config: "[`enable_credential_attribute`](./reference/#schema--config-metrics-enable-credential-attribute)"
    description: ID of the credential the request authenticated with.
{% endtable %}
<!--vale on-->

If a request has no authenticated AI Consumer, Principal, or credential, the corresponding attribute is left empty on the exported metrics.

{:.warning}
> Each distinct identity creates a new metric series, and the data plane retains those series until it restarts. A large user base can overload your metrics backend.
>
> Each worker records up to 200 distinct credential identities by default.
> After a worker reaches that limit, it still counts requests from new identities but omits their credential attributes.
> To change the limit, set `opentelemetry_metrics_credential_attr_limit` in the [{{site.ai_gateway}} configuration](/ai-gateway/configuration/#opentelemetry-metrics-credential-attr-limit).


## Tracing

### Built-in tracing instrumentations

{{site.ai_gateway}} has a series of built-in tracing instrumentations which are configured by the `tracing_instrumentations` parameter. {{site.ai_gateway}} creates a top-level span for each request by default when `tracing_instrumentations` is enabled.

The top level span has the following attributes:
- `http.method`: HTTP method
- `http.url`: HTTP URL
- `http.host`: HTTP host
- `http.scheme`: HTTP scheme (http or https)
- `http.flavor`: HTTP version
- `net.peer.ip`: Client IP address

For more information, see the [{{site.ai_gateway}} tracing](/ai-gateway/tracing/).

{:.info}
>**Note**: When the OpenTelemetry Policy is used together with the [Proxy Cache Advanced](/ai-gateway/policies/proxy-cache-advanced/reference/) Policy, cache-HIT responses are not traced.
> This is expected behavior. When a request results in a cache-HIT, the response is served before the request lifecycle reaches the phase where the OpenTelemetry Policy executes. As a result, no spans are generated for cache-HIT requests. Cache-MISS requests continue through the full request lifecycle and are traced normally.

### Gen AI tracing attributes

AI-specific span attributes are emitted following the [OpenTelemetry Gen AI semantic conventions](https://opentelemetry.io/docs/specs/semconv/registry/attributes/gen-ai/). These attributes capture model parameters, token usage, and tool-call metadata.

### Propagation

The OpenTelemetry AI Policy supports propagation of the following header formats:
- `w3c`: [W3C trace context](https://www.w3.org/TR/trace-context/)
- `b3` and `b3-single`: [Zipkin headers](https://github.com/openzipkin/b3-propagation)
- `jaeger`: [Jaeger headers](https://www.jaegertracing.io/docs/)
- `ot`: [OpenTracing headers](https://github.com/opentracing/specification/blob/master/rfc/trace_identifiers.md)
- `datadog`: [Datadog headers](https://docs.datadoghq.com/tracing/trace_collection/library_config/go/#trace-context-propagation-for-distributed-tracing)
- `aws`: [AWS X-Ray header](https://docs.aws.amazon.com/xray/latest/devguide/xray-concepts.html#xray-concepts-tracingheader)
- `gcp`: [GCP X-Cloud-Trace-Context header](https://cloud.google.com/trace/docs/setup#force-trace)

{% include /md/ai-gateway/v2/policies/tracing-headers-propagation.md %}

See the Policy's [configuration reference](/ai-gateway/policies/opentelemetry/reference/#schema--config-propagation) for a complete overview of the available options and values.

{:.info}
> **Note:** If any of the [`config.propagation.*`](/ai-gateway/policies/opentelemetry/reference/#schema--config-propagation) configuration options (`extract`, `clear`, or `inject`) are configured, the `config.propagation` configuration takes precedence over the deprecated `header_type` parameter.
If none of the `config.propagation.*` configuration options are set, the `header_type` parameter is still used to determine the propagation behavior.

### OTLP exporter

The OpenTelemetry AI Policy implements the [OTLP/HTTP](https://opentelemetry.io/docs/specs/otlp/) exporter, which uses Protobuf payloads encoded in binary format and is sent via an HTTP/1.1.

[`config.connect_timeout`](/ai-gateway/policies/opentelemetry/reference/#schema--config-connect-timeout), [`config.read_timeout`](/ai-gateway/policies/opentelemetry/reference/#schema--config-read-timeout), and [`config.send_timeout`](/ai-gateway/policies/opentelemetry/reference/#schema--config-send-timeout) are used to set the timeouts for the HTTP request.

[`config.batch_span_count`](/ai-gateway/policies/opentelemetry/reference/#schema--config-batch-span-count) and [`config.batch_flush_delay`](/ai-gateway/policies/opentelemetry/reference/#schema--config-batch-flush-delay) are used to set the maximum number of spans and the delay between two consecutive batches.

### Create a custom span

The OpenTelemetry AI Policy is built on top of the {{site.ai_gateway}} tracing PDK. You can customize the spans and add your own spans through the universal tracing PDK.

1. Create a file named `custom-span.lua` with the following content:

   ```lua
   -- Modify the root span
   local root_span = kong.tracing.get_root_span()
   root_span:set_attribute("custom.attribute", "custom value")

   -- Modify the active span
   local active_span = kong.tracing.active_span()
   active_span:set_attribute("custom.attribute", "custom value")

   -- Create a custom span
   local span = kong.tracing.start_span("custom-span")

   -- Append attributes
   span:set_attribute("custom.attribute", "custom value")

   -- Close the span
   span:finish()
   ```

2. Load the file into an environment variable:

   ```bash
   export CUSTOM_SPAN_LUA=$(cat custom-span.lua)
   ```

3. Apply the Lua code with the [Post-function Policy](/ai-gateway/policies/post-function/):

   {% entity_example %}
   type: policy
   data:
     display_name: Post Function - Custom Span
     name: post-function
     type: post-function
     config:
       access:
       - $CUSTOM_SPAN_LUA
   formats:
     - konnect-api
     - kongctl
   {% endentity_example %}

## Logging

This AI Policy supports [OpenTelemetry Logging](https://opentelemetry.io/docs/specs/otel/logs/), which can be configured as described in the [configuration reference](/ai-gateway/policies/opentelemetry/reference/#schema--config-logs-endpoint) to export logs in OpenTelemetry format to an OTLP-compatible backend.

### Log scopes

Two different kinds of logs are exported:
  * API transactional logs (also known as access logs) represent metadata about client requests. These access logs are produced during the request lifecycle. These logs typically don't have a severity.
  * Runtime and error logs aren't directly associated with a request. They're produced by the data plane and provide data about its internal execution. For example, they could be logs generated asynchronously (in a timer) or during a worker's startup.

### Log level

Logs are recorded based on the log level that is configured for {{site.ai_gateway}}. If a log is emitted with a level that is lower than the configured log level, it is not recorded or exported.

{:.info}
> **Note:** Not all logs are guaranteed to be recorded. Logs that aren't recorded include those produced by the Nginx master process and low-level errors produced by Nginx. Operators are expected to still capture the Nginx `error.log` file (which always includes all such logs) in addition to using this feature, to avoid losing any details that might be useful for deeper troubleshooting.

### Runtime and error log entry

Each log entry adheres to the [OpenTelemetry Logs Data Model](https://opentelemetry.io/docs/specs/otel/logs/data-model/). The available information depends on the log scope and on whether [**tracing**](#tracing) is enabled for this Policy.

Every log entry includes the following fields:
- `Timestamp`: Time when the event occurred.
- `ObservedTimestamp`: Time when the event was observed.
- `SeverityText`: The severity text (log level).
- `SeverityNumber`: Numerical value of the severity.
- `Body`: The error log line.
- `Resource`: Configurable resource attributes.
- `InstrumentationScope`: Metadata that describes {{site.ai_gateway}}'s data emitter.
- `Attributes`: Additional information about the event.
  - `introspection.source`: Full path of the file that emitted the log.
  - `introspection.current.line`: Line number that emitted the log.

In addition to the above, request-scoped logs include:
- `Attributes`: Additional information about the event.
  - `request.id`: {{site.ai_gateway}}'s request ID.

In addition to the above, when **tracing** is enabled, request-scoped logs include:
- `TraceID`: Request trace ID.
- `SpanID`: Request span ID.
- `TraceFlags`: W3C trace flag.

{% comment %}
### Logging for custom Policies

The custom [plugin PDK](/gateway/pdk/reference/kong.plugin/) `kong.telemetry.log` module lets you configure OTLP logging for a custom Policy.
The module records a structured log entry, which is reported via the OpenTelemetry Policy.
{% endcomment %}

## Queuing

{% include_cached /md/ai-gateway/v2/policies/queues.md name=page.name slug=page.slug %}

## Trace IDs in serialized logs

When the OpenTelemetry AI Policy is configured along with a Policy that uses the Log Serializer, the trace ID of each request is added to the key `trace_id` in the serialized log output.

The value of this field is an object that can contain different formats of the current request's trace ID. In case there are multiple tracing headers in the same request, the `trace_id` field includes one trace ID format for each different header format, as in the following example:

```
"trace_id": {
  "w3c": "4bf92f3577b34da6a3ce929d0e0e4736",
  "datadog": "11803532876627986230"
},
```

## Custom attributes by Lua

The [`config.access_logs.custom_attributes_by_lua`](./reference/#schema--config-access-logs-custom-attributes-by-lua) configuration lets you dynamically modify access log fields using Lua code. This field is only valid when [`config.access_logs.endpoint`](./reference/#schema--config-access-logs-endpoint) is also set. The following example configuration removes the `route` field from the access logs:

{% entity_example %}
type: policy
data:
  display_name: OpenTelemetry - Remove Field
  name: opentelemetry
  type: opentelemetry
  config:
    access_logs:
      endpoint: http://my-access-log-endpoint:9999/
      custom_attributes_by_lua:
        route: "return nil"
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

New fields can be added the same way:

{% entity_example %}
type: policy
data:
  display_name: OpenTelemetry - Add Field
  name: opentelemetry
  type: opentelemetry
  config:
    access_logs:
      endpoint: http://my-access-log-endpoint:9999/
      custom_attributes_by_lua:
        header: "return kong.request.get_header('h1')"
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

Dot characters (`.`) in the field key create nested fields. Use a backslash `\` to escape a dot if you want to keep it as part of a flat field name instead of nesting it. For example, `[my_entry.log\.field]` produces a `my_entry` object with a single `log.field` key, instead of nesting into `log` and `field`.

### Targeting {{site.ai_gateway}} fields

{{site.ai_gateway}} logs the outcome of an LLM request under a nested `ai` object, for example `ai.$POLICY_NAME.meta`, `ai.$POLICY_NAME.usage`, and, when payload logging is enabled, `ai.$POLICY_NAME.payload.request` and `ai.$POLICY_NAME.payload.response`. Because `custom_attributes_by_lua` keys are split into nested table accesses the same way, you can use the same unescaped, dotted-key syntax to remove or override those fields.

For example, to stop logging LLM request and response payloads:

{% entity_example %}
type: policy
data:
  display_name: OpenTelemetry - Disable Payload Logging
  name: opentelemetry
  type: opentelemetry
  config:
    access_logs:
      endpoint: http://my-access-log-endpoint:9999/
      custom_attributes_by_lua:
        "ai.opentelemetry.payload.request": "return nil"
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

{:.info}
> **Note:** Escaping the dots (for example, `ai\.opentelemetry\.payload\.request`) targets a literal flat key instead of the nested `ai.opentelemetry.payload.request` field, so it won't match. Use unescaped dots to target {{site.ai_gateway}} fields.

Because the OpenTelemetry Policy applies `custom_attributes_by_lua` in its own log phase, which runs after {{site.ai_gateway}} sets the `ai.*` fields on the request, it can override or remove any `ai.*` field. The reverse isn't possible, since {{site.ai_gateway}} can't run after the Policy's log phase to override a field the Policy already set.

{:.warning}
> The OpenTelemetry Policy doesn't use the same table for logging as the other logging Policies. This is because it uses `config.access_logs.custom_attributes_by_lua` instead of `config.custom_fields_by_lua`.

### Limitations

Lua code runs in a restricted sandbox environment, whose behavior is governed by the `untrusted_lua` configuration.

As this code runs in the log phase, only [PDK](/gateway/pdk/reference/) methods that can run in that phase can be used.

## Troubleshooting

The OpenTelemetry spans are printed to the console when the log level is set to `debug` in the {{site.ai_gateway}} configuration file.

The following is an example of the debug logs output:

```bash
2022/06/02 15:28:42 [debug] 650#0: *111 [lua] instrumentation.lua:302: runloop_log_after(): [tracing] collected 6 spans:
Span #1 name=GET /wrk duration=1502.994944ms attributes={"http.url":"/wrk","http.method":"GET","http.flavor":1.1,"http.host":"127.0.0.1","http.scheme":"http","net.peer.ip":"172.18.0.1"}
Span #2 name=rewrite phase: opentelemetry duration=0.391936ms
Span #3 name=router duration=0.013824ms
Span #4 name=access phase: cors duration=1500.824576ms
Span #5 name=cors: heavy works duration=1500.709632ms attributes={"username":"kongers"}
Span #6 name=balancer try #1 duration=0.99328ms attributes={"net.peer.ip":"104.21.11.162","net.peer.port":80}
```