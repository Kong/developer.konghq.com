---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
description: 'Trace requests to your AI Models, AI Agents, and AI MCP Servers and report the traces to a Zipkin server.'
categories:
  - analytics-monitoring
tags:
  - zipkin
  - tracing
  - ai
search_aliases:
  - Zipkin
related_resources:
  - text: AI Policy entity
    url: /ai-gateway/entities/ai-policy/
  - text: "{{site.ai_gateway}} tracing"
    url: /ai-gateway/tracing/
  - text: OpenTelemetry Policy
    url: /ai-gateway/policies/opentelemetry/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/
  - text: AI Agent entity
    url: /ai-gateway/entities/ai-agent/
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: AI Consumer entity
    url: /ai-gateway/entities/ai-consumer/
---

The Zipkin [AI Policy](/ai-gateway/entities/ai-policy/) traces requests that pass through {{site.ai_gateway}} and reports the traces to a [Zipkin](https://zipkin.io/) server.
Use it to see where each request to an AI Model, AI Agent, or AI MCP Server spends its time.
The Policy fits best when you already collect traces in Zipkin, or in a backend that accepts the Zipkin format.

To export traces to an OpenTelemetry backend instead, use the [OpenTelemetry Policy](/ai-gateway/policies/opentelemetry/).
For how tracing works across {{site.ai_gateway}}, see [{{site.ai_gateway}} tracing](/ai-gateway/tracing/).

## Report traces to a Zipkin server

The Zipkin Policy sends traces in batches to a Zipkin server using the [Zipkin v2 API](https://zipkin.io/zipkin-api/#/default/post_spans).

Set [`config.http_endpoint`](/ai-gateway/policies/zipkin/reference/#schema--config-http-endpoint) to the full URI, including the scheme, host, port, and path.
The path usually ends in `/api/v2/spans`.

Use [`config.local_service_name`](/ai-gateway/policies/zipkin/reference/#schema--config-local-service-name) to set the service name that Zipkin displays for {{site.ai_gateway}}.

## Choose which requests to trace

The Zipkin Policy samples requests that don't include a trace ID.
Set [`config.sample_ratio`](/ai-gateway/policies/zipkin/reference/#schema--config-sample-ratio) to `1` to trace every request, which is useful for testing but can be noisy in production.
Set it to `0` to turn off sampling of requests that don't include a trace ID.

A request that includes a trace context follows that context instead of the ratio:
* If the trace context is marked as sampled, the Zipkin Policy traces the request, whatever the ratio.
* If the trace context is marked as not sampled, the Zipkin Policy doesn't trace the request.

## Spans

For each traced request, the Zipkin Policy reports the following spans:

{% table %}
columns:
  - title: Span
    key: span
  - title: Kind
    key: kind
  - title: Description
    key: description
rows:
  - span: Request
    kind: Server
    description: One span for the whole request. The proxy and balancer spans are its children.
  - span: Proxy
    kind: Client
    description: One span for the time {{site.ai_gateway}} spends handling the request, including the call to the upstream.
  - span: Balancer
    kind: Client
    description: One span for each attempt to reach the upstream. The `kong.balancer.try` tag holds the attempt number, starting at `1`.
{% endtable %}

The request span has tags for the HTTP method, path, host, protocol, and response status code.

### Span names

[`config.http_span_name`](/ai-gateway/policies/zipkin/reference/#schema--config-http-span-name) sets how the Zipkin Policy names spans.
When the value is `method`, a span is named after the HTTP method of the request, for example `POST` or `GET`.
When the value is `method_path`, the name also includes the request path, for example `POST /chat/completions`.

### Custom tags

Use [`config.static_tags`](/ai-gateway/policies/zipkin/reference/#schema--config-static-tags) to add tags to the request span.

### Phase durations

[`config.phase_duration_flavor`](/ai-gateway/policies/zipkin/reference/#schema--config-phase-duration-flavor) controls how the Zipkin Policy reports how long each request phase takes.

When the value is `annotations`, the Zipkin Policy adds a start and a finish annotation to the span for each phase:

{% table %}
columns:
  - title: Annotations
    key: annotations
  - title: Phase
    key: phase
  - title: Span
    key: span
rows:
  - annotations: "`krs`, `krf`"
    phase: Rewrite
    span: Request
  - annotations: "`kas`, `kaf`"
    phase: Access
    span: Proxy
  - annotations: "`kbs`, `kbf`"
    phase: Body filter
    span: Proxy
  - annotations: "`khs`, `khf`"
    phase: Header filter
    span: Proxy
{% endtable %}

When the value is `tags`, the Zipkin Policy adds one tag per phase instead of annotations.
Each tag holds the phase duration in milliseconds, such as `kong.access.duration_ms`.

## Return the trace ID to the client

Set [`config.http_response_header_for_traceid`](/ai-gateway/policies/zipkin/reference/#schema--config-http-response-header-for-traceid) to a header name, for example `X-Trace-Id`, to return the trace ID of each traced request in the response.
Clients can use the ID to find the trace in Zipkin.

[`config.traceid_byte_count`](/ai-gateway/policies/zipkin/reference/#schema--config-traceid-byte-count) sets the length of trace IDs that the Zipkin Policy generates, in bytes.

## Propagation

The Zipkin Policy supports propagation of the following header formats:
- `w3c`: [W3C trace context](https://www.w3.org/TR/trace-context/)
- `b3` and `b3-single`: [Zipkin headers](https://github.com/openzipkin/b3-propagation)
- `jaeger`: [Jaeger headers](https://www.jaegertracing.io/docs/)
- `ot`: [OpenTracing headers](https://github.com/opentracing/specification/blob/master/rfc/trace_identifiers.md)
- `datadog`: [Datadog headers](https://docs.datadoghq.com/tracing/trace_collection/library_config/go/#trace-context-propagation-for-distributed-tracing)
- `aws`: [AWS X-Ray header](https://docs.aws.amazon.com/xray/latest/devguide/xray-concepts.html#xray-concepts-tracingheader)
- `gcp`: [GCP X-Cloud-Trace-Context header](https://cloud.google.com/trace/docs/setup#force-trace)
- `instana`: Instana headers

{% include /md/ai-gateway/v2/policies/tracing-headers-propagation.md %}

See the Policy's [configuration reference](/ai-gateway/policies/zipkin/reference/#schema--config-propagation) for a complete overview of the available options and values.

{:.info}
> **Note:** If any of the `config.propagation.*` options (`extract`, `clear`, or `inject`) are configured, `config.propagation` takes precedence over the deprecated [`config.header_type`](/ai-gateway/policies/zipkin/reference/#schema--config-header-type) and [`config.default_header_type`](/ai-gateway/policies/zipkin/reference/#schema--config-default-header-type) parameters.
If none of the `config.propagation.*` options are set, the Zipkin Policy still uses `config.header_type` and `config.default_header_type` to determine the propagation behavior.

## Queuing

{% include_cached /md/ai-gateway/v2/policies/queues.md name=page.name slug=page.slug %}

## Scopes

Apply the Zipkin Policy globally to trace all {{site.ai_gateway}} traffic on the data plane.
To trace the requests to one entity only, attach the Zipkin Policy to that entity.
You can attach it to an [AI Model](/ai-gateway/entities/ai-model/), an [AI Agent](/ai-gateway/entities/ai-agent/), an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/), or an [AI Consumer](/ai-gateway/entities/ai-consumer/).
For details about how scopes work, see [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes).
