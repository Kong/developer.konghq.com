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
    Get started with {{site.webhook_engine}} by creating an engine with the setup script, then a listener, an HTTP channel, and a subscription with the {{site.webhook_engine}} API.
    Then publish an event to the channel and watch the subscription deliver it to your subscriber endpoint.

tools:
    - konnect-api

prereqs:
  skip_product: true
  inline:
    - title: Install Docker
      position: before
      content: |
        The setup script runs the {{site.webhook_engine}} data plane with Docker.
        Install [Docker](https://docs.docker.com/get-docker/) before you start.
    - title: Create a {{site.konnect_short_name}} personal access token
      position: before
      include_content: prereqs/products/konnect-auth-only

cleanup:
  inline:
    - title: Clean up {{site.webhook_engine}} resources
      icon_url: /_assets/icons/products/webhook-engine.svg
      content: |
        Stop the data plane container, the Postgres container, and the Docker network:

        ```sh
        docker rm -f webhook-engine-quickstart webhook-engine-quickstart-postgres
        docker network rm kong-webhook-engine-quickstart-net
        ```

        Delete the subscription, the channel, the listener, and the engine:

        ```sh
        curl -X DELETE "https://us.api.{{site.konnect_domain}}/v1/webhook-engines/$WEBHOOK_ENGINE_ID/subscriptions/$SUBSCRIPTION_ID" \
          -H "Authorization: Bearer $KONNECT_TOKEN"

        curl -X DELETE "https://us.api.{{site.konnect_domain}}/v1/webhook-engines/$WEBHOOK_ENGINE_ID/channels/$CHANNEL_ID" \
          -H "Authorization: Bearer $KONNECT_TOKEN"

        curl -X DELETE "https://us.api.{{site.konnect_domain}}/v1/webhook-engines/$WEBHOOK_ENGINE_ID/listeners/$LISTENER_ID" \
          -H "Authorization: Bearer $KONNECT_TOKEN"

        curl -X DELETE "https://us.api.{{site.konnect_domain}}/v1/webhook-engines/$WEBHOOK_ENGINE_ID" \
          -H "Authorization: Bearer $KONNECT_TOKEN"
        ```

        Stop the Python server with `Ctrl+C` in its terminal.
        Remove the temporary certificate files:

        ```sh
        rm -rf /tmp/kong/webhook-engine
        ```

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
      * Verify that the data plane container is running with `docker ps`.
      * Check that you used the listener's address and port in the request URL.
      * Make sure the channel's path matches the path in your request URL.
  - q: |
      The data plane container fails to connect to {{site.konnect_short_name}}.
    a: |
      Check the following:
      * Verify that `KONNECT_TOKEN` was set when you ran the setup script.
      * Make sure your {{site.konnect_short_name}} organization is in the `us` region, because the setup script uses that region.
      * Check that the engine has a data plane certificate.

automated_tests: false
---

In this guide, you set up an event flow in {{site.webhook_engine}}.
You create an engine and run its data plane with a setup script, then create a listener, an HTTP channel, and a subscription.
You publish an event with `curl` and watch the subscription deliver the event to your subscriber endpoint.

<!--vale off-->
{% mermaid %}
flowchart LR
  Pub["HTTP client<br/>(publisher)"]
  subgraph WHE [" {{site.webhook_engine}} "]
    L["Listener<br/>0.0.0.0:8090"]
    C["Channel<br/>HTTP source, path /orders"]
    S[("Event store")]
    Sub["Subscription<br/>endpoint URL"]
  end
  SubEP["Subscriber endpoint<br/>Python HTTP server"]
  Pub--"POST /orders"-->L-->C--"accepted event"-->S--"delivery"-->Sub-->SubEP
{% endmermaid %}
<!--vale on-->

_**Figure 1**: Publishing an event through a listener and channel to a subscriber endpoint._

## Set up a {{site.webhook_engine}}

{{site.webhook_engine}} runs as a managed engine in your {{site.konnect_short_name}} organization and a data plane container that you host.
Every listener, channel, and subscription belongs to one engine, so you create the engine first and run a data plane for it.

The setup script creates the engine, generates a self-signed certificate for the data plane, and starts the data plane in Docker.
Run the script and wait for it to finish:

```sh
(
set -eu

[ -n "${KONNECT_TOKEN:-}" ] || {
  echo "KONNECT_TOKEN is not set. Export it with: export KONNECT_TOKEN='your-konnect-token'"
  exit 1
}

ENGINE_RESPONSE=$(curl -s --fail-with-body \
  --header "Authorization: Bearer $KONNECT_TOKEN" \
  --url "https://us.api.{{site.konnect_domain}}/v1/webhook-engines" \
  --header "Content-Type: application/json" \
  --header "Accept: application/json" \
  --data '{"name":"webhook-engine-quickstart","description":"Created by the quickstart script"}')
WEBHOOK_ENGINE_ID=$(echo "$ENGINE_RESPONSE" | python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')
echo "Webhook Engine ID: $WEBHOOK_ENGINE_ID"

mkdir -p /tmp/kong/webhook-engine
openssl req -new -x509 -nodes -newkey rsa:2048 \
  -subj "/CN=webhook-engine-quickstart/C=US" \
  -keyout /tmp/kong/webhook-engine/key.crt \
  -out /tmp/kong/webhook-engine/tls.crt

awk 'NF {sub(/\r/, ""); printf "%s\\n",$0;}' /tmp/kong/webhook-engine/tls.crt \
  > /tmp/kong/webhook-engine/tls.crt.escaped
curl -s --fail-with-body \
  --header "Authorization: Bearer $KONNECT_TOKEN" \
  --url "https://us.api.{{site.konnect_domain}}/v1/webhook-engines/$WEBHOOK_ENGINE_ID/data-plane-certificates" \
  --header "Content-Type: application/json" \
  --header "Accept: application/json" \
  --data "{\"certificate\":\"$(cat /tmp/kong/webhook-engine/tls.crt.escaped)\"}" \
  > /dev/null
echo "Data plane certificate uploaded"

docker network create kong-webhook-engine-quickstart-net 2>/dev/null || true

docker rm -f webhook-engine-quickstart-postgres > /dev/null 2>&1 || true
docker run -d --name webhook-engine-quickstart-postgres \
  --network kong-webhook-engine-quickstart-net \
  -e POSTGRES_USER=webhook_engine \
  -e POSTGRES_PASSWORD=webhook_engine \
  -e POSTGRES_DB=webhook_engine \
  postgres:18-alpine

docker rm -f webhook-engine-quickstart > /dev/null 2>&1 || true
docker run -d --name webhook-engine-quickstart \
  --network kong-webhook-engine-quickstart-net \
  -e KONG_KONNECT_REGION=us \
  -e "KONG_KONNECT_DOMAIN={{site.konnect_domain}}" \
  -e KONG_KONNECT_GATEWAY_CLUSTER_ID="$WEBHOOK_ENGINE_ID" \
  -e KONG_KONNECT_CLIENT_CERT="$(cat /tmp/kong/webhook-engine/tls.crt)" \
  -e KONG_KONNECT_CLIENT_KEY="$(cat /tmp/kong/webhook-engine/key.crt)" \
  -e WEBHOOK_ENGINE__STORE__DATABASE_URL="postgres://webhook_engine:webhook_engine@webhook-engine-quickstart-postgres:5432/webhook_engine" \
  -p 8090:8090 \
  kong/kong-webhook-engine-dev:latest

echo "Setup complete."
echo "Export the engine ID in your terminal:"
echo "  export WEBHOOK_ENGINE_ID=$WEBHOOK_ENGINE_ID"
)
```

The script does the following:
* Creates a {{site.webhook_engine}} named `webhook-engine-quickstart` and captures its ID.
* Generates a self-signed TLS certificate and uploads it to the engine, so the data plane can authenticate against the {{site.konnect_short_name}} control plane.
* Starts a Postgres container as the event store and the data plane container that connects to the engine.
* Prints the engine ID.

Copy and paste the `export WEBHOOK_ENGINE_ID=...` line from the script's output into your terminal to configure your session.

## Add a listener

A [listener](/webhook-engine/entities/listener/) defines the IP addresses and TCP port at which the engine accepts HTTP `POST` requests.
HTTP-sourced channels are exposed on a listener.

Run the following command to create a listener that accepts requests on port `8090`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/webhook-engines/$WEBHOOK_ENGINE_ID/listeners
method: POST
status_code: 201
body:
  name: example_listener
  addresses:
    - 0.0.0.0
  port: 8090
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
* The engine's built-in health server binds port `8080` inside the container, so this listener uses `8090` to avoid the port collision.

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
The HTTP source supports `anonymous` authentication only.

By default, the engine returns `202 Accepted` when it accepts an event.
You can set `accepted_status` in the source to `200` for publishers that only treat `200` as success.

## Add a subscription

A subscription belongs to one channel and delivers the channel's matching events to an HTTP(S) endpoint.
Without a `condition`, the subscription delivers every event the channel accepts.

Before you create the subscription, you need a subscriber endpoint that receives the delivered events.
Open a second terminal and start a small HTTP server that prints every request it gets:

```bash
python3 -m http.server 9000
```

You should see the following output:

```shell
Serving HTTP on :: port 9000 (http://[::]:9000/) ...
```
{:.no-copy-code}

Keep this terminal open and go back to your first terminal for the rest of the steps.
Your `KONNECT_TOKEN`, `WEBHOOK_ENGINE_ID`, and the captured resource IDs live in the first terminal.

Run the following command to create a subscription that delivers events to the local server:

<!--vale off-->
{% konnect_api_request %}
url: /v1/webhook-engines/$WEBHOOK_ENGINE_ID/subscriptions
method: POST
status_code: 201
body:
  name: example_subscription
  channel_id: $CHANNEL_ID
  endpoint: http://host.docker.internal:9000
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
The engine delivers to the endpoint's origin, so the path part of the URL is not sent.
The `host.docker.internal` hostname resolves to your host machine, so the engine can reach the Python server on port `9000`.
On Linux, add `--add-host=host.docker.internal:host-gateway` to the `docker run` command for `webhook-engine-quickstart` in the setup script if the address doesn't resolve.

## Publish an event

Now that the engine, listener, channel, and subscription are set up, publish an event.
Send a `POST` request to the listener's address and port on the channel's path:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -i -X POST http://localhost:8090/orders \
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

Go back to the second terminal where the Python server runs.
The subscription delivered the event to the endpoint, and the server logged the incoming request:

```shell
127.0.0.1 - - [09/Dec/2026 10:00:00] "POST / HTTP/1.1" 501 -
```
{:.no-copy-code}

{:.info}
> The Python server answers delivery requests with `501`, because `python3 -m http.server` only implements `GET`.
> The log line proves that the engine delivered the event to your endpoint.
> For a full test with a `200` response, replace the server with a small script that handles `POST` requests.

You now have a working event flow in {{site.webhook_engine}}.
A publisher sends events to a listener, the channel accepts and stores them, and the subscription delivers them to a subscriber endpoint.
