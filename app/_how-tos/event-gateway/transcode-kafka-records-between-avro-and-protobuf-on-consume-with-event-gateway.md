---
title: Transcode Kafka records between Avro and Protobuf on consume with {{site.event_gateway}}
content_type: how_to
breadcrumbs:
  - /event-gateway/

permalink: /event-gateway/transcode-kafka-records-between-avro-and-protobuf-on-consume-with-event-gateway/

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

description: "Read Avro records and deliver them as Protobuf, and read Protobuf records and deliver them as Avro."

tldr:
  q: How can consumers receive Avro records as Protobuf, or Protobuf records as Avro?
  a: |
    To transcode records between Avro and Protobuf on consume, you need to:
    1. Register a pair of compatible Avro and Protobuf schemas.
    1. Create a Schema Validation consume policy for each stored format.
    1. Nest a Record Transcode Consume policy that converts each record to the format the consumer expects.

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
  - text: Transcode Kafka records between Avro and Protobuf on produce
    url: /event-gateway/transcode-kafka-records-between-avro-and-protobuf-on-produce-with-event-gateway/
  - text: Deliver Kafka records in any format from Avro
    url: /event-gateway/deliver-kafka-records-in-any-format-from-avro-with-event-gateway/
---

## Overview

In this guide, you'll learn how to transcode records between Avro and Protobuf on consume, in both directions.

The {{site.event_gateway_short}} [Record Transcode Consume policy](/event-gateway/policies/record-transcode-consume/) converts an already parsed record before returning it to the consumer.
The record in the backend cluster doesn't change, so other consumers still read the stored format.
You give the policy a pair of compatible Avro and Protobuf schemas, and it converts each record field by field.

We'll use two topics that hold order records:
* `orders-avro-in`: the cluster stores Avro records, and an assigned consumer receives them as Protobuf.
* `orders-protobuf-in`: the cluster stores Protobuf records, and an assigned consumer receives them as Avro.

Each record has three fields: `order_id`, `item`, and `amount`.

{:.info}
> Mature Kafka deployments usually store records in one serialization format per topic.
> To show both transcode directions, this guide stores Avro in one topic and Protobuf in another topic.
> In production, use only the direction your topics need.

Here's how the data flows through the system:

{% mermaid %}
flowchart LR
    K1[Kafka <br>Broker<br/>Avro records] --> SV1

    subgraph consume1 [Consume policy chain: orders-avro-in]
        SV1[Schema <br>Validation<br/>Parse Avro] --> RT1[Record Transcode<br/>convert to Protobuf]
    end

    RT1 --> C1[Consumer<br/>Protobuf records]

    K2[Kafka <br>Broker<br/>Protobuf records] --> SV2

    subgraph consume2 [Consume policy chain: orders-protobuf-in]
        SV2[Schema <br>Validation<br/>Parse Protobuf] --> RT2[Record Transcode<br/>convert to Avro]
    end

    RT2 --> C2[Consumer<br/>Avro records]
{% endmermaid %}

## Create a backend cluster

{% include knep/create-backend-cluster.md insecure=true %}

## Create a virtual cluster

Create a virtual cluster that consumers connect to:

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
extract_body:
  - name: id
    variable: VIRTUAL_CLUSTER_ID
capture:
  - variable: VIRTUAL_CLUSTER_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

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
With `schema_type: any`, this one registry serves both Avro and Protobuf schemas:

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

Both Schema Validation policies and both Record Transcode Consume policies reference this same registry.

## Register the schemas

Register the Avro schema stored in the `orders-avro-in` topic under the `orders-avro-in-value` subject.

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-avro-in-value/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schema": "{\"type\": \"record\", \"name\": \"Order\", \"fields\": [{\"name\": \"order_id\", \"type\": \"string\"}, {\"name\": \"item\", \"type\": \"string\"}, {\"name\": \"amount\", \"type\": \"double\"}]}"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Register the Protobuf schema that the gateway converts these records into, under the `orders-protobuf-out` subject.
It must be compatible with the Avro schema: every field has a matching type, and the names match.

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-protobuf-out/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schemaType": "PROTOBUF", "schema": "syntax = \"proto3\"; message Order { string order_id = 1; string item = 2; double amount = 3; }"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Register the Protobuf schema stored in the `orders-protobuf-in` topic under the `orders-protobuf-in-value` subject.

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-protobuf-in-value/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schemaType": "PROTOBUF", "schema": "syntax = \"proto3\"; message Order { string order_id = 1; string item = 2; double amount = 3; }"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Register the target Avro schema that the gateway converts these records into, under the `orders-avro-out` subject.

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-avro-out/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schema": "{\"type\": \"record\", \"name\": \"Order\", \"fields\": [{\"name\": \"order_id\", \"type\": \"string\"}, {\"name\": \"item\", \"type\": \"string\"}, {\"name\": \"amount\", \"type\": \"double\"}]}"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The stored subjects follow the Confluent default [TopicNameStrategy](https://docs.confluent.io/platform/current/schema-registry/fundamentals/serdes-develop/index.html#subject-name-strategy), which uses `<topic>-value`.
The target subjects have their own names, so the policies look them up explicitly.

## Convert Avro to Protobuf on consume

Create a [Schema Validation policy](/event-gateway/policies/schema-validation-consume/) that parses Avro records consumed from `orders-avro-in`.
Its `condition` limits the policy to that topic:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/consume-policies
status_code: 201
method: POST
body:
  type: schema_validation
  name: validate_avro_consume
  condition: '{% raw %}{{context.topic.name == "orders-avro-in"}}{% endraw %}'
  config:
    type: confluent_schema_registry
    schema_registry:
      name: local-schema-registry
    validate_value: true
    failure_mode: skip
extract_body:
  - name: id
    variable: AVRO_SCHEMA_VALIDATION_POLICY_ID
capture:
  - variable: AVRO_SCHEMA_VALIDATION_POLICY_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

The `failure_mode: skip` setting means a record that can't be decoded against the Avro schema is never delivered.

Nest a [Record Transcode Consume policy](/event-gateway/policies/record-transcode-consume/) under this policy.
Set `output_format: protobuf` and a Protobuf `schema_source`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/consume-policies
status_code: 201
method: POST
body:
  type: transcode
  name: convert_avro_to_protobuf
  parent_policy_id: $AVRO_SCHEMA_VALIDATION_POLICY_ID
  config:
    failure_mode: skip
    output_format: protobuf
    schema_source:
      type: reference
      schema_registry:
        name: local-schema-registry
      subject: '"orders-protobuf-out"'
      version: '"latest"'
      schema_ref_destination:
        type: confluent_format
      message_name: Order
{% endkonnect_api_request %}
<!--vale on-->

In this configuration:
* `output_format: protobuf`: Convert each parsed Avro record to Protobuf.
* `subject` and `version`: Expressions that select the target schema. `"orders-protobuf-out"` resolves to the Protobuf schema you registered, and `"latest"` resolves to its newest version.
* `schema_ref_destination: confluent_format`: Prefixes each converted record with the Protobuf schema reference in the Confluent wire format, so the consumer can deserialize it.
* `message_name: Order`: The Protobuf message that the gateway converts each record into. Protobuf output requires `message_name`.

## Convert Protobuf to Avro on consume

Create a second [Schema Validation policy](/event-gateway/policies/schema-validation-consume/) that parses Protobuf records consumed from `orders-protobuf-in`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/consume-policies
status_code: 201
method: POST
body:
  type: schema_validation
  name: validate_protobuf_consume
  condition: '{% raw %}{{context.topic.name == "orders-protobuf-in"}}{% endraw %}'
  config:
    type: confluent_schema_registry
    schema_registry:
      name: local-schema-registry
    validate_value: true
    failure_mode: skip
extract_body:
  - name: id
    variable: PROTOBUF_SCHEMA_VALIDATION_POLICY_ID
capture:
  - variable: PROTOBUF_SCHEMA_VALIDATION_POLICY_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

Nest a [Record Transcode Consume policy](/event-gateway/policies/record-transcode-consume/) under it to convert Protobuf records to Avro:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/consume-policies
status_code: 201
method: POST
body:
  type: transcode
  name: convert_protobuf_to_avro
  parent_policy_id: $PROTOBUF_SCHEMA_VALIDATION_POLICY_ID
  config:
    failure_mode: skip
    output_format: avro
    schema_source:
      type: reference
      schema_registry:
        name: local-schema-registry
      subject: '"orders-avro-out"'
      version: '"latest"'
      schema_ref_destination:
        type: confluent_format
{% endkonnect_api_request %}
<!--vale on-->

Avro doesn't need `message_name`, because the target schema is a single Avro record.

Both transcode policies use the default `on_unknown_field: fail`.
A field in the source record that has no counterpart in the target schema fails the conversion, and `failure_mode: skip` drops that record.

We generally recommend using `skip` over `error`, because `error` blocks the whole batch and leaves the consumer stuck on the problematic offset until someone intervenes.

## Configure kafkactl

Create a kafkactl configuration with a `direct` context that connects to Kafka using the Schema Registry, and a `vc` context that connects through the virtual cluster:

<!--vale off-->
{% validation custom-command %}
command: |
  cat <<EOF > kafkactl.yaml
  contexts:
    vc:
      brokers:
        - localhost:19092
      schemaRegistry:
        url: http://localhost:8081
    direct:
      brokers:
        - localhost:9094
        - localhost:9095
        - localhost:9096
      schemaRegistry:
        url: http://localhost:8081
  EOF
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Create a `.proto` file that kafkactl uses to serialize Protobuf records:

<!--vale off-->
{% validation custom-command %}
command: |
  cat <<EOF > order.proto
  syntax = "proto3";

  message Order {
    string order_id = 1;
    string item = 2;
    double amount = 3;
  }
  EOF
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

## Create the topics

Create the `orders-avro-in` and `orders-protobuf-in` topics:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct create topic orders-avro-in
expected:
  message: "topic created: orders-avro-in"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct create topic orders-protobuf-in
expected:
  message: "topic created: orders-protobuf-in"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

## Produce records

Produce an Avro record directly to `orders-avro-in`.
This record stands in for an existing topic whose data is stored as Avro:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct produce orders-avro-in \
    --value='{"order_id":"1001","item":"widget","amount":42.5}'
expected:
  message: "message produced"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Produce a Protobuf record directly to `orders-protobuf-in`.
The `--proto-file` and `--value-proto-type` flags tell kafkactl to serialize the value as an `Order` Protobuf message:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct produce orders-protobuf-in \
    --value='{"order_id":"1002","item":"gadget","amount":19.99}' \
    --proto-file order.proto --value-proto-type Order
expected:
  message: "message produced"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

## Validate

### Consume the Avro topic as Protobuf

Consume `orders-avro-in` through the virtual cluster to confirm that the gateway delivers the record as Protobuf:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc consume orders-avro-in --from-beginning --exit
expected:
  message: '"orderId":"1001"'
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

kafkactl decodes the record as a Protobuf message and prints it as JSON.
It prints Protobuf field names in their JSON form, so `order_id` appears as `orderId`:

```json
{"orderId":"1001", "item":"widget", "amount":42.5}
```
{:.no-copy-code}

### Consume the Protobuf topic as Avro

Consume `orders-protobuf-in` through the virtual cluster to confirm that the gateway delivers the record as Avro.
The `--print-schema` flag displays the Avro schema used for deserialization:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc consume orders-protobuf-in --from-beginning --exit --print-schema
expected:
  message: '"order_id":"1002"'
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The record comes back deserialized from Avro, alongside the Avro schema used to decode it:

```shell
##{"type":"record","name":"Order","fields":[{"name":"order_id","type":"string"},{"name":"item","type":"string"},{"name":"amount","type":"double"}]}#2#{"order_id":"1002","item":"gadget","amount":19.99}
```
{:.no-copy-code}

The backend cluster never changed formats.
The Schema Validation policies parsed the stored records, and the Record Transcode Consume policies converted them for the consumer only.
