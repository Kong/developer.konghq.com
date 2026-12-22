---
title: Protect an unreliable upstream with the Circuit Breaker plugin
permalink: /how-to/protect-an-upstream-with-circuit-breaker/
content_type: how_to
description: Learn how to use the Circuit Breaker plugin to stop requests to a failing upstream and let the upstream recover.

related_resources:
  - text: Circuit Breaker plugin
    url: /plugins/kong-circuit-breaker/
  - text: Health checks and circuit breakers
    url: /gateway/traffic-control/health-checks-circuit-breakers/

products:
    - gateway

works_on:
    - on-prem
    - konnect

min_version:
  gateway: '3.17'

plugins:
  - kong-circuit-breaker

entities:
  - service
  - route
  - plugin

tags:
  - traffic-control

search_aliases:
  - circuit breaker
  - fail fast

tldr:
  q: How do I stop sending requests to a failing upstream?
  a: |
    1. Enable the [Circuit Breaker plugin](/plugins/kong-circuit-breaker/) on the [Service](/gateway/entities/service/), with `config.policy_circuit.enabled` set to `true` and a failure threshold in `config.policy_circuit.max_failures`.
    1. Send failing requests to open the circuit, and a healthy request after the recovery period to close it.

tools:
    - deck

prereqs:
  entities:
    services:
        - example-clean-service
    routes:
        - example-clean-route

cleanup:
  inline:
    - title: Clean up Konnect environment
      include_content: cleanup/platform/konnect
      icon_url: /assets/icons/gateway.svg
    - title: Destroy the {{site.base_gateway}} container
      include_content: cleanup/products/gateway
      icon_url: /assets/icons/gateway.svg
---

## Enable the Circuit Breaker plugin

A circuit stops requests to a failing upstream, so clients get a timely error and the upstream can recover.
The [Circuit Breaker plugin](/plugins/kong-circuit-breaker/) counts failures on a Service, and after a threshold, opens a circuit that rejects requests until the upstream is ready for traffic again.

Enable the plugin on the Service:

{% entity_examples %}
entities:
  plugins:
    - name: kong-circuit-breaker
      service: example-clean-service
      config:
        policy_circuit:
          enabled: true
          max_failures: 3
          sampling_window_seconds: 60
          recovery_period_ms: 30000
        half_open_calls: 1
{% endentity_examples %}

This configuration example uses low thresholds so that you can open the circuit quickly:
* `policy_circuit.max_failures`: The circuit opens after 3 failures in the sampling window.
* `policy_circuit.sampling_window_seconds`: The plugin counts failures over 60 seconds.
* `policy_circuit.recovery_period_ms`: The circuit stays open for 30 seconds before the next request can probe the upstream.
* `half_open_calls`: The plugin admits one probe request after the recovery period.

## Open the circuit

The Service points at `httpbin.konghq.com`, which returns the status code that you put in the request path.
The Route strips `/anything` from the path, so a request to `/anything/status/500` reaches the upstream as `/status/500` and gets a `500` response.

Send requests that make the upstream fail.
The first three requests reach the upstream, which returns a `500` response each time.
Each response counts as a failure:

{% validation traffic-generator %}
url: '/anything/status/500'
status_code: 500
iterations: 3
display_headers: true
{% endvalidation %}

After the third failure, the circuit opens.
Send the next requests within 30 seconds.
After that, the recovery period ends, and the plugin lets the next request through as a probe.

## Validate

Let's check that the circuit is rejecting requests correctly.

While a circuit is open, clients receive a `503` response.
By default, that response reads `The upstream server is currently unavailable`, the same message that
{{site.base_gateway}} uses for its own 503 errors.
A client can't tell a request that the circuit rejected from one of those errors by the status code and message alone.

Send another request to `/anything/status/500`.
{{site.base_gateway}} rejects it with a `503` response before it reaches the upstream:

{% validation request-check %}
url: '/anything/status/500'
status_code: 503
display_headers: true
{% endvalidation %}

The circuit is open for the entire Service, so a request to a healthy path is also rejected until the circuit recovers:

{% validation request-check %}
url: '/anything/status/200'
status_code: 503
display_headers: true
{% endvalidation %}

### Let the circuit recover

Wait at least 30 seconds for the recovery period to end, then send a request to the healthy path.
This request becomes the probe, which reaches the upstream and succeeds, so the circuit closes:

{% validation request-check %}
url: '/anything/status/200'
status_code: 200
display_headers: true
sleep: 30
{% endvalidation %}

Send one more request. The circuit is now closed, so {{site.base_gateway}} proxies it to the upstream:

{% validation request-check %}
url: '/anything/status/200'
status_code: 200
display_headers: true
{% endvalidation %}

The plugin writes a log entry on every state transition. See [Logs](/plugins/kong-circuit-breaker/#logs) for all of the fields.
