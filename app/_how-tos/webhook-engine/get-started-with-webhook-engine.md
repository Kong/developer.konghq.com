---
title: Get started with {{site.webhook_engine}}
content_type: how_to
breadcrumbs:
  - /webhook-engine/

permalink: /webhook-engine/get-started/

products:
    - webhook-engine

works_on:
    - konnect

tags:
    - get-started

description: Use this tutorial to get started with {{site.webhook_engine}}.

tldr:
  q: How can I get started with {{site.webhook_engine}}?
  a: |
    Get started with {{site.webhook_engine}} by creating a listener, an HTTP channel, and a subscription with the {{site.webhook_engine}} API.
    Then publish an event to the channel and watch the subscription deliver it to your subscriber endpoint.

tools:
    - konnect-api

prereqs:
  skip_product: true
  inline:
    - title: Create a {{site.konnect_short_name}} personal access token
      position: before
      include_content: prereqs/products/konnect-auth-only

cleanup:
  inline:
    - title: Clean up {{site.webhook_engine}} resources
      icon_url: /assets/icons/webhook-engine.svg
      content: |
        Delete the subscription, the channel, and the listener:

        ```sh
        curl -X DELETE "https://us.api.konghq.com/v1/webhook-engines/$WEBHOOK_ENGINE_ID/subscriptions/$SUBSCRIPTION_ID" \
          -H "Authorization: Bearer $KONNECT_TOKEN"

        curl -X DELETE "https://us.api.konghq.com/v1/webhook-engines/$WEBHOOK_ENGINE_ID/channels/$CHANNEL_ID" \
          -H "Authorization: Bearer $KONNECT_TOKEN"

        curl -X DELETE "https://us.api.konghq.com/v1/webhook-engines/$WEBHOOK_ENGINE_ID/listeners/$LISTENER_ID" \
          -H "Authorization: Bearer $KONNECT_TOKEN"
        ```

        1. Stop the Python server with `Ctrl+C` in its terminal.

        1. If you created a new {{site.webhook_engine}} and want to conserve your free trial credits or avoid unnecessary charges, delete it from the [{{site.konnect_short_name}} UI](https://cloud.konghq.com/).

related_resources:
  - text: "{{site.webhook_engine}}"
    url: /webhook-engine/
  - text: "{{site.webhook_engine}} architecture"
    url: /webhook-engine/architecture/
  - text: Listeners
    url: /webhook-engine/entities/listener/
  - text: Channels
    url: /webhook-engine/entities/channel/

faqs:
  - q: |
      My `curl` request to the listener returns a connection error.
    a: |
      Check the following:
      * Verify that you created the listener with the correct `addresses` and `port` values.
      * Check that you used the listener's address and port in the request URL.
      * Make sure the channel's path matches the path in your request URL.

automated_tests: false
---

In this guide, you set up an event flow in {{site.webhook_engine}}.
You create a listener, an HTTP channel, and a subscription, publish an event with `curl`, and watch the subscription deliver the event to your subscriber endpoint.

<!--vale off-->
{% mermaid %}
flowchart LR
  Pub["HTTP client<br/>(publisher)"]
  subgraph WHE [" {{site.webhook_engine}} "]
    L["Listener<br/>0.0.0.0:8080"]
    C["Channel<br/>HTTP source, path /orders"]
    S[("Event store")]
    Sub["Subscription<br/>endpoint URL"]
  end
  SubEP["Subscriber endpoint<br/>Python HTTP server"]
  Pub--"POST /orders"-->L-->C--"accepted event"-->S--"delivery"-->Sub-->SubEP
{% endmermaid %}
<!--vale on-->

_**Figure 1**: Publishing an event through a listener and channel to a subscriber endpoint._

## Create a {{site.webhook_engine}} in {{site.konnect_short_name}}

<!-- TODO: Replace this section with a quickstart script or dedicated setup include when the {{site.webhook_engine}} provisioning flow is published. -->

{{site.webhook_engine}} runs as a managed engine in your {{site.konnect_short_name}} organization.
Every listener, channel, and subscription belongs to one engine, so you create the engine first and export its ID.

1. Create a new {{site.webhook_engine}} with the {{site.konnect_short_name}} API:

   <!--vale off-->
   {% konnect_api_request %}
   url: /v1/webhook-engines
   method: POST
   status_code: 201
   extract_body:
     - name: id
       variable: WEBHOOK_ENGINE_ID
   capture:
     - variable: WEBHOOK_ENGINE_ID
       jq: ".id"
   {% endkonnect_api_request %}
   <!--vale on-->

   <!-- TODO: Confirm the create-engine request body and success status code against the public API release before publishing. -->

1. Export the engine ID to your terminal session:

   ```bash
   export WEBHOOK_ENGINE_ID=your-engine-id
   ```

   Copy and paste this into your terminal to configure your session.

## Add a listener

A [listener](/webhook-engine/entities/listener/) defines the IP addresses and TCP port at which the engine accepts HTTP `POST` requests.
HTTP-sourced channels are exposed on a listener.

Run the following command to create a listener that accepts requests on port `8080`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/webhook-engines/$WEBHOOK_ENGINE_ID/listeners
method: POST
status_code: 201
body:
  name: example_listener
  addresses:
    - 0.0.0.0
  port: 8080
extract_body:
  - name: id
    variable: LISTENER_ID
capture:
  - variable: LISTENER_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

In this example configuration:
* `addresses`: The listener binds to all network interfaces on `0.0.0.0`.
* `port`: The TCP port the listener binds. Valid values are between `1` and `65535`.

## Add an HTTP channel

A [channel](/webhook-engine/entities/channel/) receives events from exactly one source and processes each event through an ingest policy chain before the engine stores it.
The channel's HTTP source references a listener, and the listener routes `POST` requests on the channel's paths to the channel.

Run the following command to create a channel with an HTTP source on the listener:

<!--vale off-->
{% konnect_api_request %}
url: /v1/webhook-engines/$WEBHOOK_ENGINE_ID/channels
method: POST
status_code: 201
body:
  name: example_channel
  source:
    type: http
    listener: $LISTENER_ID
    paths:
      - path: /orders
    auth:
      type: anonymous
extract_body:
  - name: id
    variable: CHANNEL_ID
capture:
  - variable: CHANNEL_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

In this example configuration:
* `listener`: The channel is exposed on the listener you created in the previous step.
* `paths`: The listener routes `POST` requests to `/orders` on this channel.
Each path must start with `/` and must be unique among the channels sharing this listener.
* `auth`: For demo purposes, the source accepts every request without credentials.
The HTTP source currently supports `anonymous` authentication only.

By default, the engine returns `202 Accepted` when it accepts an event.
You can set `accepted_status` in the source to `200` for publishers that only treat `200` as success.

## Add a subscription

A subscription belongs to one channel and delivers the channel's matching events to an HTTP(S) endpoint.
Without a `condition`, the subscription delivers every event the channel accepts.

Before you create the subscription, start a subscriber endpoint that receives the delivered events.
In your terminal, start a small HTTP server that prints every request it gets:

```bash
python3 -m http.server 9000
```

You should see the following output:

```shell
Serving HTTP on :: port 9000 (http://[::]:9000/) ...
```
{:.no-copy-code}

Keep this terminal open and open a second terminal for the rest of the steps.
Export your `KONNECT_TOKEN` and `WEBHOOK_ENGINE_ID` variables in the new terminal again, because environment variables don't transfer between terminals.

Run the following command to create a subscription that delivers events to the local server:

<!--vale off-->
{% konnect_api_request %}
url: /v1/webhook-engines/$WEBHOOK_ENGINE_ID/subscriptions
method: POST
status_code: 201
body:
  name: example_subscription
  channel_id: $CHANNEL_ID
  endpoint: http://host.docker.internal:9000/orders
extract_body:
  - name: id
    variable: SUBSCRIPTION_ID
capture:
  - variable: SUBSCRIPTION_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

In this example configuration:
* `channel_id`: The subscription delivers events of the channel you created in the previous step.
* `endpoint`: The URL each matching event is delivered to.
The `host.docker.internal` hostname resolves to your host machine, so the engine can reach the Python server on port `9000`.
On Linux, add `--add-host=host.docker.internal:host-gateway` to the engine's Docker run configuration if the address doesn't resolve.

## Publish an event

Now that the engine, listener, channel, and subscription are set up, publish an event.
Send a `POST` request to the listener's address and port on the channel's path:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -i -X POST http://localhost:8080/orders \
    -H "Content-Type: application/json" \
    -d '{"order_id": "42", "amount": 100}'
expected:
  message: "HTTP/1.1 202 Accepted"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

You should see the following response:

```shell
HTTP/1.1 202 Accepted
```
{:.no-copy-code}

The `202 Accepted` response tells you that the channel accepted the event.
The engine stored the event and passed it to the subscription.

## Validate the delivery

Check the terminal where the Python server runs.
The subscription delivered the event to the endpoint, and the server logged the incoming request:

```shell
127.0.0.1 - - [08/Dec/2026 10:00:00] "POST /orders HTTP/1.1" 501 -
```
{:.no-copy-code}

{:.info}
> The Python server answers delivery requests with `501`, because `python3 -m http.server` only implements `GET`.
> The log line proves that the engine delivered the event to your endpoint.
> For a full test with a `200` response, replace the server with a small script that handles `POST` requests.

You now have a working event flow in {{site.webhook_engine}}.
A publisher sends events to a listener, the channel accepts and stores them, and the subscription delivers them to a subscriber endpoint.
