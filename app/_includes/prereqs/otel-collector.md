In this tutorial, we'll collect data in OpenTelemetry Collector. Use the following command to launch a Collector instance with default configuration that listens on port 4318 and writes its output to the container logs:

```sh
docker run -d --rm \
  --name otel-collector \
  --network kong-quickstart-net \
  -p 127.0.0.1:4318:4318 \
  otel/opentelemetry-collector:0.141.0
```
{: data-test-prereq="block" }

Export the OTEL Collector host. The Collector joins the `kong-quickstart-net` network, so {{site.base_gateway}} reaches it by its container name:
```sh
export DECK_OTEL_HOST=otel-collector
```
