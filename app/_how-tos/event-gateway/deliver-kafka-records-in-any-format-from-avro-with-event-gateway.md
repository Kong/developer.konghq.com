---
title: Deliver Kafka records in any format from Avro with {{site.event_gateway}}
content_type: how_to
breadcrumbs:
  - /event-gateway/

permalink: /event-gateway/deliver-kafka-records-in-any-format-from-avro-with-event-gateway/

products:
    - event-gateway

works_on:
    - konnect

tags:
    - event-gateway
    - kafka
    - confluent
    - schema-registry
    - avro
    - protobuf

description: "Store Avro records in the backend cluster, and serve them as JSON, Avro, or Protobuf to consumers through topic aliases."

tldr:
  q: How can consumers receive records in any format while records are stored as Avro?
  a: |
    To serve records in different formats from an Avro topic, you need to:
    1. Add topic aliases to the virtual cluster for each consumer format.
    1. Create a Schema Validation policy (consume phase) that parses Avro records.
    1. Nest Record Transcode Consume policies with `condition` expressions that match each alias.

tools:
    - konnect-api

prereqs:
  inline:
    - title: Install kafkactl
      position: before
      include_content: knep/kafkactl
    - title: Start a local Kafka cluster and schema registry
      position: before
      include_content: knep/docker-compose-start

cleanup:
  inline:
    - title: Clean up {{site.event_gateway}} resources
      include_content: cleanup/products/event-gateway
      icon_url: /assets/icons/gateway.svg

min_version:
  event-gateway: '1.4'

related_resources:
  - text: Record Transcode Consume policy
    url: /event-gateway/policies/record-transcode-consume/
  - text: Schema Validation consume policy
    url: /event-gateway/policies/schema-validation-consume/
  - text: Schema Registry entity
    url: /event-gateway/entities/schema-registry/
  - text: Topic aliases
    url: /event-gateway/configure-topic-aliases/
  - text: Produce Kafka records in any format and store them in a single format
    url: /event-gateway/produce-kafka-records-in-any-format-and-store-as-a-single-format-with-event-gateway/
  - text: Transcode Kafka records between Avro and Protobuf on consume
    url: /event-gateway/transcode-kafka-records-between-avro-and-protobuf-on-consume-with-event-gateway/
---

## Overview

In this guide, you'll learn how to store Kafka records as Avro and serve them to consumers in JSON, Avro, or Protobuf.

Consumers have different serialization needs, but the backend cluster must keep a record in one format.
The {{site.event_gateway_short}} [Record Transcode Consume policy](/event-gateway/policies/record-transcode-consume/) converts a record on its way to the client, without changing what the cluster stores.
Use [topic aliases](/event-gateway/configure-topic-aliases/) on a single virtual cluster so each consumer connects to the format it needs:
* `orders-json` for plain JSON.
* `orders-avro` for Avro.
* `orders-protobuf` for Protobuf.

We'll use an `orders` topic that holds order records stored as Avro.
One producer writes an Avro record for a JSON consumer, an Avro record for an Avro consumer, and an Avro record for a Protobuf consumer.
Three consumers connect through the same virtual cluster, each using a different alias, and each receives the format it expects.

Here's how the data flows through the system:

{% mermaid %}
flowchart LR
    P[Producer<br/>Avro] --> K[Kafka <br>Broker<br/>Avro records]

    K --> SV

    subgraph consume [Event Gateway Consume policy chain]
        SV[Schema <br>Validation<br/>Parse Avro]
        SV --> J[Transcode to JSON<br/>condition: orders-json]
        SV --> PR[Transcode to Protobuf<br/>condition: orders-protobuf]
        SV --> AV[Leave as Avro<br/>orders-avro]
    end

    J --> C1[Consumer<br/>JSON]
    PR --> C2[Consumer<br/>Protobuf]
    AV --> C3[Consumer<br/>Avro]
{% endmermaid %}

## Create a backend cluster

{% include knep/create-backend-cluster.md insecure=true %}

## Create a virtual cluster with topic aliases

Create a virtual cluster that defines one alias for each consumer format, all mapping to the backend topic `orders`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters
status_code: 201
method: POST
body:
  name: orders_vc
  destination:
    id: $BACKEND_CLUSTER_ID
  dns_label: orders
  authentication:
    - type: anonymous
  acl_mode: passthrough
  topic_aliases:
    - alias: orders-json
      topic: orders
    - alias: orders-avro
      topic: orders
    - alias: orders-protobuf
      topic: orders
extract_body:
  - name: id
    variable: VIRTUAL_CLUSTER_ID
capture:
  - variable: VIRTUAL_CLUSTER_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

The aliases only change the name that the client sees.
All three aliases resolve to the same physical `orders` topic.
The physical topic name also remains accessible in this virtual cluster.

## Create a listener with a forwarding policy

Create a [listener](/event-gateway/entities/listener/) to accept connections:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/listeners
status_code: 201
method: POST
body:
  name: orders_listener
  addresses:
    - 0.0.0.0
  ports:
    - 19092-19095
extract_body:
  - name: id
    variable: LISTENER_ID
capture:
  - variable: LISTENER_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

Create a [Forward to Virtual Cluster policy](/event-gateway/policies/forward-to-virtual-cluster/) to forward traffic to the virtual cluster:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/listeners/$LISTENER_ID/policies
status_code: 201
method: POST
body:
  type: forward_to_virtual_cluster
  name: forward_to_orders_vc
  config:
    type: port_mapping
    advertised_host: localhost
    destination:
      id: $VIRTUAL_CLUSTER_ID
{% endkonnect_api_request %}
<!--vale on-->

For demo purposes, we're using port mapping, which assigns each Kafka broker to a dedicated port on the {{site.event_gateway_short}}.
In production, we recommend using [SNI routing](/event-gateway/architecture/#hostname-mapping) instead.

## Create a Schema Registry entity

Create a [Schema Registry](/event-gateway/entities/schema-registry/) entity that points to the Confluent Schema Registry running locally.
Since the {{site.event_gateway_short}} data plane runs in the same Docker network as the Schema Registry, use the container hostname `schema-registry`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/schema-registries
status_code: 201
method: POST
body:
  name: local-schema-registry
  type: confluent
  config:
    schema_type: any
    endpoint: http://schema-registry:8081
    timeout_seconds: 10
extract_body:
  - name: id
    variable: SCHEMA_REGISTRY_ID
capture:
  - variable: SCHEMA_REGISTRY_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

The Schema Validation policy parses the stored Avro records with this registry.
The Record Transcode Consume policies also use this registry to look up the target schemas.

## Register the schemas

Register the Avro schema that the backend cluster stores records in, under the `orders-value` subject.
The schema defines three fields: `order_id`, `item`, and `amount`:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-value/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schema": "{\"type\": \"record\", \"name\": \"Order\", \"fields\": [{\"name\": \"order_id\", \"type\": \"string\"}, {\"name\": \"item\", \"type\": \"string\"}, {\"name\": \"amount\", \"type\": \"double\"}]}"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Register the Protobuf schema that {{site.event_gateway_short}} converts records into, under the `orders-protobuf` subject.
It defines the same three fields:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-protobuf/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schemaType": "PROTOBUF", "schema": "syntax = \"proto3\"; message Order { string order_id = 1; string item = 2; double amount = 3; }"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The Record Transcode Consume policies look up these subjects at runtime, so the schemas must exist before a consumer connects.

## Create a Schema Validation policy

Create a [Schema Validation policy](/event-gateway/policies/schema-validation-consume/) that parses Avro records against the Confluent Schema Registry during the consume phase.
The Record Transcode Consume policies need a parsed record, so they must be nested under this policy:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/consume-policies
status_code: 201
method: POST
body:
  type: schema_validation
  name: validate_avro
  config:
    type: confluent_schema_registry
    schema_registry:
      name: local-schema-registry
    validate_value: true
    failure_mode: skip
extract_body:
  - name: id
    variable: SCHEMA_VALIDATION_POLICY_ID
capture:
  - variable: SCHEMA_VALIDATION_POLICY_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

The `failure_mode: skip` setting means a record that can't be decoded against the schema in the registry is never delivered to a consumer.

## Create Record Transcode Consume policies

Create three [Record Transcode Consume policies](/event-gateway/policies/record-transcode-consume/) nested under the Schema Validation policy.
Each policy has a `condition` on `context.topic.name` so it applies only to the alias that matches:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/consume-policies
status_code: 201
method: POST
body:
  type: transcode
  name: convert_orders_to_json
  parent_policy_id: $SCHEMA_VALIDATION_POLICY_ID
  condition: '{% raw %}{{context.topic.name == "orders-json"}}{% endraw %}'
  config:
    failure_mode: skip
    output_format: json
{% endkonnect_api_request %}
<!--vale on-->

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/consume-policies
status_code: 201
method: POST
body:
  type: transcode
  name: convert_orders_to_protobuf
  parent_policy_id: $SCHEMA_VALIDATION_POLICY_ID
  condition: '{% raw %}{{context.topic.name == "orders-protobuf"}}{% endraw %}'
  config:
    failure_mode: skip
    output_format: protobuf
    schema_source:
      type: reference
      schema_registry:
        name: local-schema-registry
      subject: '"orders-protobuf"'
      version: '"latest"'
      schema_ref_destination:
        type: confluent_format
      message_name: Order
{% endkonnect_api_request %}
<!--vale on-->

The `orders-json` policy converts records to plain JSON, so it doesn't need a `schema_source`.
The `orders-protobuf` policy converts records to Protobuf.
Protobuf needs a schema to serialize the record value, so the policy looks up `orders-protobuf` in the registry and sets `message_name: Order`.
It prefixes each converted record with the schema reference in the Confluent wire format.

The `orders-avro` alias has no matching transcode policy.
Records consumed through `orders-avro` pass through the Schema Validation policy and are returned as the Avro records the cluster stores.

### Return schemed JSON

The `orders-json` policy returns plain JSON with no schema metadata.
If a consumer runs a Confluent deserializer and needs a schema ID, register a JSON Schema and change the `orders-json` policy to set `schema_source` and `schema_ref_destination`:

```yaml
  config:
    failure_mode: skip
    output_format: json
    schema_source:
      type: reference
      schema_registry:
        name: local-schema-registry
      subject: '"orders-json"'
      version: '"latest"'
      schema_ref_destination:
        type: confluent_format
```
{:.no-copy-code}

Use this only when the consumer needs the schema reference.
Most JSON consumers read plain JSON and are better served by the `orders-json` policy.

{:.info}
> Use an alias name to receive the converted format.
> Consumers that read the physical `orders` topic name get the stored Avro records without conversion.

## Configure kafkactl

Create a kafkactl configuration with contexts for the direct Kafka connection, the avro consumer, the JSON consumer, and the Protobuf consumer:

<!--vale off-->
{% validation custom-command %}
command: |
  cat <<EOF > kafkactl.yaml
  contexts:
    direct:
      brokers:
        - localhost:9094
        - localhost:9095
        - localhost:9096
      schemaRegistry:
        url: http://localhost:8081
    vc-json:
      brokers:
        - localhost:19092
    vc-avro:
      brokers:
        - localhost:19092
      schemaRegistry:
        url: http://localhost:8081
    vc-protobuf:
      brokers:
        - localhost:19092
      schemaRegistry:
        url: http://localhost:8081
  EOF
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

## Create a topic and produce records

Create the `orders` topic:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct create topic orders
expected:
  message: "topic created: orders"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Produce two order records directly to Kafka.
kafkactl serializes them to Avro using the schema from the registry:

<!--vale off-->
{% validation custom-command %}
command: |
  echo '{"order_id":"1001","item":"widget","amount":42.5}
  {"order_id":"1002","item":"gadget","amount":19.99}' | kafkactl -C kafkactl.yaml --context direct produce orders
expected:
  message: "2 messages produced"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

## Validate

### Consume as plain JSON

Consume the records through the `orders-json` alias:
The consumer connects with no Schema Registry configured:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc-json consume orders-json --from-beginning --exit
expected:
  message: '"order_id":"1001"'
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The records arrive as plain JSON, with no Avro schema needed to read them:

```json
{"order_id":"1001","item":"widget","amount":42.5}
{"order_id":"1002","item":"gadget","amount":19.99}
```
{:.no-copy-code}

### Consume as Avro

Consume the records through the `orders-avro` alias:
The `--print-schema` flag displays the Avro schema used for deserialization:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc-avro consume orders-avro --from-beginning --exit --print-schema
expected:
  message: '"order_id":"1001"'
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The records arrive as Avro, alongside the schema used to decode them:

```shell
##{"type":"record","name":"Order","fields":[{"name":"order_id","type":"string"},{"name":"item","type":"string"},{"name":"amount","type":"double"}]}#1#{"order_id":"1001","item":"widget","amount":42.5}
##{"type":"record","name":"Order","fields":[{"name":"order_id","type":"string"},{"name":"item","type":"string"},{"name":"amount","type":"double"}]}#1#{"order_id":"1002","item":"gadget","amount":19.99}
```
{:.no-copy-code}

### Consume as Protobuf

Consume the records through the `orders-protobuf` alias:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc-protobuf consume orders-protobuf --from-beginning --exit
expected:
  message: '"orderId":"1001"'
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

kafkactl decodes both records as Protobuf messages and prints them as JSON.
It prints Protobuf field names in their JSON form, so `order_id` appears as `orderId`:

```json
{"orderId":"1001", "item":"widget", "amount":42.5}
{"orderId":"1002", "item":"gadget", "amount":19.99}
```
{:.no-copy-code}

The backend cluster never changed formats.
The Schema Validation policy parsed the Avro records, and the Record Transcode Consume policies converted them for each alias.
