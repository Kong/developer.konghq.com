---
title: "{{site.ai_gateway}} tracing"
content_type: reference
layout: reference

breadcrumbs:
  - /ai-gateway/

products:
  - ai-gateway

tags:
  - tracing
  - monitoring
  - ai

min_version:
  ai-gateway: '2.0'

description: "{{site.ai_gateway}} tracing uses OpenTelemetry instrumentations to create spans, and the OpenTelemetry Policy or Zipkin Policy to export them to a tracing backend."

search_aliases:
  - OTEL
  - distributed tracing

related_resources:
  - text: OpenTelemetry Policy
    url: /ai-gateway/policies/opentelemetry/
  - text: Zipkin Policy
    url: /ai-gateway/policies/zipkin/
  - text: "Gen AI OpenTelemetry span attributes"
    url: /ai-gateway/llm-open-telemetry/
  - text: "Gen AI OpenTelemetry metrics reference"
    url: /ai-gateway/ai-otel-metrics/
  - text: "{{site.ai_gateway}} configuration reference"
    url: /ai-gateway/configuration/
  - text: "{{site.ai_gateway}} logs"
    url: /ai-gateway/ai-logs/

works_on:
  - on-prem
  - konnect
---

{{site.ai_gateway}} uses [OpenTelemetry](https://opentelemetry.io/) for distributed tracing.
Each request becomes a trace made of spans.
Use traces to see where time is spent between the client, {{site.ai_gateway}}, and the upstream AI provider.

Tracing in {{site.ai_gateway}} has two parts:

{% table %}
columns:
  - title: Part
    key: part
  - title: What it does
    key: description
  - title: Where you configure it
    key: config
rows:
  - part: Tracing instrumentations
    description: Create spans for the request and for internal operations on the data plane.
    config: "[`tracing_instrumentations`](/ai-gateway/configuration/#tracing-instrumentations) and [`tracing_sampling_rate`](/ai-gateway/configuration/#tracing-sampling-rate) in the data plane configuration"
  - part: Exporter
    description: Sends the spans to a tracing backend.
    config: "An exporter Policy (see [Export spans](#export-spans))"
{% endtable %}

Enabling instrumentations without an exporter Policy creates spans, but nothing sends them to a backend.

## Tracing instrumentations

Set `tracing_instrumentations` in the data plane configuration to choose which spans {{site.ai_gateway}} creates:

<!--vale off-->
{% kong_config_table %}
config:
  - name: tracing_instrumentations
  - name: tracing_sampling_rate
{% endkong_config_table %}
<!--vale on-->

Set these parameters on each data plane node, in its `kong.conf` file or with the equivalent environment variable:

```sh
KONG_TRACING_INSTRUMENTATIONS=request
KONG_TRACING_SAMPLING_RATE=0.1
```

Each value applies to one node, so set the same values on every data plane node, then restart the node.
For all data plane parameters, see the [{{site.ai_gateway}} configuration reference](/ai-gateway/configuration/).

Use `request` to create one top-level span per request.
Use `all` to also create spans for the router, DNS lookups, the balancer, and each Policy phase that runs for the request.

A `tracing_sampling_rate` of `0.1` traces one in ten requests.
A rate of `1` traces every request.
The default is `0.01`, so if you only set `tracing_instrumentations`, about 1% of requests are traced.

{{site.ai_gateway}} doesn't trace a request whose incoming trace context is marked as not sampled.
Requests marked as sampled are still subject to `tracing_sampling_rate`.

{:.info}
> **Note:** Tracing instrumentations aren't available for stream (TCP and TLS) traffic.

## Spans for AI traffic

When tracing is enabled, {{site.ai_gateway}} adds Gen AI attributes to the request spans, such as the model, token usage, and tool calls.
For the full list, see [Gen AI OpenTelemetry span attributes](/ai-gateway/llm-open-telemetry/).

AI Agents that use the Agent2Agent (A2A) protocol also create a `kong.a2a` child span.
For details, see [AI Agent logging and observability](/ai-gateway/entities/ai-agent/#logging-and-observability).

## Export spans

To send spans to a tracing backend, configure one of the following Policies:

* [OpenTelemetry Policy](/ai-gateway/policies/opentelemetry/): Exports spans over OTLP/HTTP to any OpenTelemetry-compatible backend, such as Jaeger.
* [Zipkin Policy](/ai-gateway/policies/zipkin/): Exports spans to a Zipkin-compatible backend.

## Header propagation

Both exporter Policies can extract trace context from incoming requests and inject it into upstream requests, so a trace continues across services.
The following formats are supported:

- [`w3c`](https://www.w3.org/TR/trace-context/)
- [`b3`, `b3-single`](https://github.com/openzipkin/b3-propagation)
- `jaeger`
- [`ot`](https://github.com/opentracing/specification/blob/master/rfc/trace_identifiers.md)

Both Policies also support `datadog`, `aws`, and `gcp`.
For the extract, clear, and inject options, see [Propagation](/ai-gateway/policies/opentelemetry/#propagation).

## Request IDs

{{site.ai_gateway}} adds an `X-Kong-Request-Id` header to every client request, both upstream and downstream.
Use this ID to match a request in a tracing backend with the corresponding error logs.
For details, see [Find specific client requests in logs](/ai-gateway/ai-logs/#find-specific-client-requests-in-logs).

The `headers` and `headers_upstream` data plane settings control which headers {{site.ai_gateway}} adds:

<!--vale off-->
{% kong_config_table %}
config:
  - name: headers
    description: |
      Comma-separated list of headers {{site.ai_gateway}} injects in client responses.

      Accepted values are:
      - `Server`: Injects `Server: kong/x.y.z` on Kong-produced responses, for example rejected requests from an auth policy.
      - `Via`: Injects `Via: kong/x.y.z` for successfully proxied requests.
      - `X-Kong-Proxy-Latency`: Time taken (in milliseconds) to process a request and run all policies before proxying the request upstream.
      - `X-Kong-Response-Latency`: Time taken (in milliseconds) to produce a response when, for example, a policy short-circuits the request or an error occurs.
      - `X-Kong-Upstream-Latency`: Time taken (in milliseconds) by the upstream service to send response headers.
      - `X-Kong-Admin-Latency`: Time taken (in milliseconds) to process an Admin API request.
      - `X-Kong-Upstream-Status`: The HTTP status code returned by the upstream service. Useful for clients to distinguish upstream statuses if a policy rewrites the response.
      - `X-Kong-Request-Id`: Unique identifier of the request.
      - `X-Kong-Total-Latency`: Time elapsed (in milliseconds) between the first bytes being read from the client and the log write after the last bytes were sent to the client.
      - `X-Kong-Third-Party-Latency`: Cumulative sum of all third-party latencies, including DNS resolution, HTTP client calls, socket operations, and Redis operations.
      - `X-Kong-Client-Latency`: Time spent waiting to receive headers and body from the client, and for the client to receive the response.
      - `server_tokens`: Same as specifying both `Server` and `Via`.
      - `latency_tokens`: Same as specifying `X-Kong-Proxy-Latency`, `X-Kong-Response-Latency`, `X-Kong-Admin-Latency`, and `X-Kong-Upstream-Latency`.
      - `advanced_latency_tokens`: Same as specifying `latency_tokens` plus `X-Kong-Total-Latency`, `X-Kong-Third-Party-Latency`, and `X-Kong-Client-Latency`.

      Set the value to `off` to stop {{site.ai_gateway}} from injecting any of these headers. This doesn't stop policies from injecting headers of their own.

      Example: `headers = via, latency_tokens`
  - name: headers_upstream
{% endkong_config_table %}
<!--vale on-->

## Visualize traces

Traces are OpenTelemetry compatible, so any OpenTelemetry UI can display them.
For example, to view traces in [Jaeger](https://www.jaegertracing.io/), run Jaeger with OTLP enabled.
Then set the OpenTelemetry Policy's [`config.traces_endpoint`](/ai-gateway/policies/opentelemetry/reference/#schema--config-traces-endpoint) to the Jaeger OTLP/HTTP endpoint, such as `http://jaeger:4318/v1/traces`.
Each request then appears as one trace, with the Gen AI spans as children of the request span.

## Add spans from an AI Custom Policy

[AI Custom Policies](/ai-gateway/entities/ai-custom-policy/) run Lua handlers, so they can add their own spans to a request trace.
The spans appear in your tracing backend as children of the Policy's own span.

The following `access` handler creates a span, sets an attribute, and ends the span:

```lua
access = function(self, conf)
  local span = kong.tracing.start_span("my-span")
  span:set_attribute("my.attribute", "value")
  span:finish()
end
```

End every span with `span:finish()`.
The span table is cleared after it finishes, so don't use it afterward.
Don't call `span:release()` in the handler.
A released span isn't exported to your tracing backend.

The following calls add an event, record an error, and set the span status:

```lua
span:add_event("my-event", { key = "value" })
span:record_error("my-error-message")
span:set_status(2) -- 0 unset, 1 ok, 2 error
```

To make your span the active span, call `kong.tracing.set_active_span(span)`.
`kong.tracing.active_span()` returns the current active span.

Spans, attributes, events, and status follow the [OpenTelemetry API specification](https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/trace/api.md).
For the full list of functions, see the [PDK reference](/gateway/pdk/reference/).

### Span options

Pass an options table as the second argument to `kong.tracing.start_span`:

```lua
local span = kong.tracing.start_span("my-span", {
  span_kind = 3,
  start_time_ns = math.floor(ngx.now() * 1e9) - 2000000000,
})
```

{% table %}
columns:
  - title: Option
    key: option
  - title: Description
    key: description
rows:
  - option: "`span_kind`"
    description: "The kind of span: `0` unspecified, `1` internal (default), `2` server, `3` client, `4` producer, or `5` consumer."
  - option: "`start_time_ns`"
    description: "Overrides the span start time, in nanoseconds since the Unix epoch."
{% endtable %}

The `should_sample` option doesn't take effect in an AI Custom Policy.
Spans you create in a Policy inherit the sampling decision of the request, so they are exported only for sampled requests.

### Process spans

To handle spans yourself, call `kong.tracing.process_span` from the `log` phase.
It calls your function once for each span of the request, including the built-in spans.
To send the spans to a backend, see [Write a custom trace exporter](#write-a-custom-trace-exporter).
The following example logs each span:

```lua
log = function(self, conf)
  kong.tracing.process_span(function(span)
    kong.log.notice(span.name, " kind=", span.kind)
  end)
end
```

### Streaming and installed mode differences

In a [`streaming`](/ai-gateway/entities/ai-custom-policy/#streaming-mode) AI Custom Policy, the handler runs in a restricted Lua environment.
You can call `kong.tracing.start_span`, `kong.tracing.active_span`, `kong.tracing.set_active_span`, and the other `kong.tracing` functions that the environment allows.
`kong.tracing.new` isn't available.

In an [`installed`](/ai-gateway/entities/ai-custom-policy/#installed-mode) AI Custom Policy, `kong.tracing.new` is available, but the OpenTelemetry Policy doesn't export spans from a tracer you create with `kong.tracing.new`.
To see your spans in the tracing backend, create them with `kong.tracing.start_span`, which uses the global tracer.

### Write a custom trace exporter

To send spans to a backend that the OpenTelemetry and Zipkin Policies don't support, write an [`installed`](/ai-gateway/entities/ai-custom-policy/#installed-mode) AI Custom Policy.
A `streaming` AI Custom Policy can't send spans to an external backend, because it doesn't have an HTTP client or timers.

{{site.ai_gateway}} clears a request's spans when the request ends.
In your plugin's `handler.lua`, clone each span in the `log` phase with `table.clone`, then send the clones from a timer:

```lua
local cjson = require "cjson.safe"
local http = require "resty.http"

function Handler:log(conf)
  local spans = {}
  kong.tracing.process_span(function(span)
    spans[#spans + 1] = table.clone(span)
  end)

  ngx.timer.at(0, function(premature)
    if premature then return end
    local out = {}
    for _, span in ipairs(spans) do
      out[#out + 1] = { name = span.name, kind = span.kind }
    end
    http.new():request_uri("http://my-exporter:8080/", {
      method = "POST",
      headers = { ["Content-Type"] = "application/json" },
      body = cjson.encode(out),
    })
  end)
end
```
