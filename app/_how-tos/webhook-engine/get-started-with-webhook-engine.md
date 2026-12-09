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
    Get started with {{site.webhook_engine}} by running the engine with the setup script, then creating a listener, an HTTP channel, and a subscription with the {{site.webhook_engine}} API.
    Then publish an event to the channel and watch the subscription deliver it to your subscriber endpoint.

    {:.info}
    > **Note:**
    > This quickstart runs a pre-configured demo Docker container to explore {{site.webhook_engine}}'s capabilities.
    If you want to run {{site.webhook_engine}} as a part of a production-ready platform, set up your control plane and data planes through the [{{site.konnect_short_name}} UI](/webhook-engine/), or using [Terraform](/terraform/).

tools:
    - konnect-api

prereqs:
  skip_product: true
  inline:
    - title: Install jq
      position: before
      content: |
        The setup script uses [jq](https://jqlang.github.io/jq/) to process API responses. Install it before you run the quickstart.
    - title: Install Docker
      position: before
      content: |
        The setup script runs the {{site.webhook_engine}} data plane with Docker.
        Install [Docker](https://docs.docker.com/get-docker/) before you start.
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
      * Check that the engine's certificate is in the control plane's approved data plane certificates.

automated_tests: false
---

In this guide, you set up an event flow in {{site.webhook_engine}}.
You create the engine's control plane and run the engine with a setup script, then create a listener, an HTTP channel, and a subscription.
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
  SubEP["Subscriber endpoint<br/>netcat HTTP sink"]
  Pub--"POST /orders"-->L-->C--"accepted event"-->S--"delivery"-->Sub-->SubEP
{% endmermaid %}
<!--vale on-->

_**Figure 1**: Publishing an event through a listener and channel to a subscriber endpoint._

## Set up a {{site.webhook_engine}}

{{site.webhook_engine}} has two parts: the engine, which you run as a container, and its control plane in your {{site.konnect_short_name}} organization.
The control plane stores the configuration.
Create the configuration first, then add listeners, channels, and subscriptions to it.

The setup script creates the engine's control plane, generates a self-signed certificate for the engine, and starts the engine in Docker.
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
WEBHOOK_ENGINE_ID=$(echo "$ENGINE_RESPONSE" | jq -r ".id")
echo "Webhook Engine ID: $WEBHOOK_ENGINE_ID"

mkdir -p /tmp/kong/webhook-engine
openssl req -new -x509 -nodes -newkey rsa:2048 \
  -subj "/CN=webhook-engine-quickstart/C=US" \
  -keyout /tmp/kong/webhook-engine/key.crt \
  -out /tmp/kong/webhook-engine/tls.crt

curl -s --fail-with-body \
  --header "Authorization: Bearer $KONNECT_TOKEN" \
  --url "https://us.api.{{site.konnect_domain}}/v1/webhook-engines/$WEBHOOK_ENGINE_ID/data-plane-certificates" \
  --header "Content-Type: application/json" \
  --header "Accept: application/json" \
  --data "$(jq -n --arg certificate "$(cat /tmp/kong/webhook-engine/tls.crt)" '{certificate: $certificate}')" \
  > /dev/null
echo "Data plane certificate uploaded"

docker network create kong-webhook-engine-quickstart-net

docker run -d --name webhook-engine-quickstart-postgres \
  --network kong-webhook-engine-quickstart-net \
  -e POSTGRES_USER=webhook_engine \
  -e POSTGRES_PASSWORD=webhook_engine \
  -e POSTGRES_DB=webhook_engine \
  postgres:18-alpine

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
* Creates the engine's control plane, named `webhook-engine-quickstart`, and captures the engine ID.
* Generates a self-signed TLS certificate and adds it to the control plane's approved data plane certificates, so the engine can authenticate with its control plane.
* Starts a Postgres container as the event store and the engine container, which pulls its configuration from the control plane in {{site.konnect_short_name}}.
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

A [channel](/webhook-engine/entities/channel/) receives events from exactly one source and executes policies on each event before the engine stores it.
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

By default, the engine returns `202 Accepted` when it accepts an event.
You can set `accepted_status` in the source to `200` for publishers that only treat `200` as success.

## Add a subscription

A subscription belongs to one channel and delivers the channel's matching events to an HTTP(S) endpoint.
Without a `condition`, the subscription delivers every event the channel accepts.

Run the following command to create a subscription that delivers the channel's events to an endpoint on your machine:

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
The following command starts a netcat listener on that address.
The `host.docker.internal` hostname resolves to your host machine, so the engine can reach the listener on port `9000`.
On Linux, add `--add-host=host.docker.internal:host-gateway` to the `docker run` command for `webhook-engine-quickstart` in the setup script if the address doesn't resolve.

Now start the netcat listener that receives the delivered events.
Open a second terminal and run the following command.
It listens on port `9000`, prints every request it gets, and answers each request with `200`:

```bash
while true; do
  printf 'HTTP/1.1 200 OK\r\nContent-Length: 3\r\n\r\nok\n' | nc -l 9000
done
```

On some Linux netcat variants, use `nc -l -p 9000`.
The command produces no output until a request arrives.
Keep this terminal open and go back to your first terminal for the rest of the steps.
Your `KONNECT_TOKEN`, `WEBHOOK_ENGINE_ID`, and the captured resource IDs live in the first terminal.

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

Go back to the second terminal where the netcat listener runs.
The first delivery can take a few seconds to arrive.
When the delivery arrives, the listener prints the incoming request:

```shell
POST / HTTP/1.1
Host: host.docker.internal:9000
Content-Type: application/json
Content-Length: 33

{"order_id": "42", "amount": 100}
```
{:.no-copy-code}

The printed request proves that the engine delivered the event to your endpoint.

You now have a working event flow in {{site.webhook_engine}}.
A publisher sends events to a listener, the channel accepts and stores them, and the subscription delivers them to a subscriber endpoint.
