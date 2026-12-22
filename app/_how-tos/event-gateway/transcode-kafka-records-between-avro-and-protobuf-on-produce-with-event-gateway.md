---
title: Transcode Kafka records between Avro and Protobuf on produce with {{site.event_gateway}}
content_type: how_to
breadcrumbs:
  - /event-gateway/

permalink: /event-gateway/transcode-kafka-records-between-avro-and-protobuf-on-produce-with-event-gateway/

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

description: "Accept Avro records on one topic and store them as Protobuf, and accept Protobuf records on another topic and store them as Avro."

tldr:
  q: How can producers send Avro and store records as Protobuf, or send Protobuf and store records as Avro?
  a: |
    To transcode records between Avro and Protobuf on produce, you need to:
    1. Register a pair of compatible Avro and Protobuf schemas.
    1. Create a Schema Validation produce policy for each input format.
    1. Nest a Record Transcode Produce policy that converts the parsed record to the target format.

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
  - text: Record Transcode Produce policy
    url: /event-gateway/policies/record-transcode-produce/
  - text: Schema Validation produce policy
    url: /event-gateway/policies/schema-validation-produce/
  - text: Schema Registry entity
    url: /event-gateway/entities/schema-registry/
  - text: Transcode Kafka records between Avro and Protobuf on consume
    url: /event-gateway/transcode-kafka-records-between-avro-and-protobuf-on-consume-with-event-gateway/
  - text: Produce Kafka records in any format and store them in a single format
    url: /event-gateway/produce-kafka-records-in-any-format-and-store-as-a-single-format-with-event-gateway/
---

## Overview

In this guide, you'll learn how to transcode records between Avro and Protobuf on produce, in both directions.

The {{site.event_gateway_short}} [Record Transcode Produce policy](/event-gateway/policies/record-transcode-produce/) converts an already parsed record to a different format on its way to the backend cluster.
You give it a pair of compatible Avro and Protobuf schemas, and it converts each record field by field.
The converted record is stored in the target format, so every consumer of the topic reads that format without changes.

We'll use two topics that hold order records:
* `orders-avro-in`: producers send Avro records, and the gateway stores them as Protobuf.
* `orders-protobuf-in`: producers send Protobuf records, and the gateway stores them as Avro.

Each record has three fields: `order_id`, `item`, and `amount`.

{:.info}
> Mature Kafka deployments usually store records in one serialization format per topic.
> To show both transcode directions, this guide stores Avro in one topic and Protobuf in another topic.
> In production, use only the direction your topics need.

Here's how the data flows through the system:

{% mermaid %}
flowchart LR
    P1[Producer<br/>Avro] --> SV1

    subgraph produce1 [Produce policy chain: orders-avro-in]
        SV1[Schema <br>Validation<br/>Parse Avro] --> RT1[Record Transcode<br/>convert to Protobuf]
    end

    RT1 --> K1[Kafka <br>Broker<br/>Protobuf records]

    P2[Producer<br/>Protobuf] --> SV2

    subgraph produce2 [Produce policy chain: orders-protobuf-in]
        SV2[Schema <br>Validation<br/>Parse Protobuf] --> RT2[Record Transcode<br/>convert to Avro]
    end

    RT2 --> K2[Kafka <br>Broker<br/>Avro records]
{% endmermaid %}

## Create a backend cluster

{% include knep/create-backend-cluster.md insecure=true %}

## Create a virtual cluster

Create a virtual cluster that producers connect to:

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

Both Schema Validation policies and both Record Transcode Produce policies reference this same registry.

## Register the schemas

Register the input Avro schema for the `orders-avro-in` topic under the `orders-avro-in-value` subject.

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

Register the target Protobuf schema that the gateway converts these records into, under the `orders-protobuf-out` subject.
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

Register the input Protobuf schema for the `orders-protobuf-in` topic under the `orders-protobuf-in-value` subject.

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

The input subjects follow the Confluent default [TopicNameStrategy](https://docs.confluent.io/platform/current/schema-registry/fundamentals/serdes-develop/index.html#subject-name-strategy), which uses `<topic>-value`.
The target subjects have their own names, so the policies look them up explicitly.

## Convert Avro to Protobuf on produce

Create a [Schema Validation policy](/event-gateway/policies/schema-validation-produce/) that parses Avro records produced to `orders-avro-in`.
Its `condition` limits the policy to that topic:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/produce-policies
status_code: 201
method: POST
body:
  type: schema_validation
  name: validate_avro_produce
  condition: '{% raw %}{{context.topic.name == "orders-avro-in"}}{% endraw %}'
  config:
    type: confluent_schema_registry
    schema_registry:
      name: local-schema-registry
    validate_value: true
    failure_mode: reject
extract_body:
  - name: id
    variable: AVRO_SCHEMA_VALIDATION_POLICY_ID
capture:
  - variable: AVRO_SCHEMA_VALIDATION_POLICY_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

The `failure_mode: reject` setting means a batch that holds a record that can't be decoded against the Avro schema is rejected outright.

Nest a [Record Transcode Produce policy](/event-gateway/policies/record-transcode-produce/) under this policy.
Set `output_format: protobuf` and a Protobuf `schema_source`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/produce-policies
status_code: 201
method: POST
body:
  type: transcode
  name: convert_avro_to_protobuf
  parent_policy_id: $AVRO_SCHEMA_VALIDATION_POLICY_ID
  config:
    failure_mode: reject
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
* `schema_ref_destination: confluent_format`: Prefixes each converted record with the Protobuf schema reference in the Confluent wire format.
* `message_name: Order`: The Protobuf message that the gateway converts each record into. Protobuf output requires `message_name`.

## Convert Protobuf to Avro on produce

Create a second [Schema Validation policy](/event-gateway/policies/schema-validation-produce/) that parses Protobuf records produced to `orders-protobuf-in`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/produce-policies
status_code: 201
method: POST
body:
  type: schema_validation
  name: validate_protobuf_produce
  condition: '{% raw %}{{context.topic.name == "orders-protobuf-in"}}{% endraw %}'
  config:
    type: confluent_schema_registry
    schema_registry:
      name: local-schema-registry
    validate_value: true
    failure_mode: reject
extract_body:
  - name: id
    variable: PROTOBUF_SCHEMA_VALIDATION_POLICY_ID
capture:
  - variable: PROTOBUF_SCHEMA_VALIDATION_POLICY_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

Nest a [Record Transcode Produce policy](/event-gateway/policies/record-transcode-produce/) under it to convert Protobuf records to Avro:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/produce-policies
status_code: 201
method: POST
body:
  type: transcode
  name: convert_protobuf_to_avro
  parent_policy_id: $PROTOBUF_SCHEMA_VALIDATION_POLICY_ID
  config:
    failure_mode: reject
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
A field in the source record that has no counterpart in the target schema fails the conversion, and `failure_mode: reject` rejects the batch.

## Configure kafkactl

Create a kafkactl configuration with a `direct` context that connects to Kafka using the Schema Registry for serialization, and a `vc` context that connects through the virtual cluster:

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

Create a `.proto` file that kafkactl uses to serialize and decode Protobuf records:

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

Produce an Avro record to `orders-avro-in`.
kafkactl serializes it with the `orders-avro-in-value` Avro schema from the registry:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc produce orders-avro-in \
    --value='{"order_id":"1001","item":"widget","amount":42.5}'
expected:
  message: "message produced"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Produce a Protobuf record to `orders-protobuf-in`.
The `--proto-file` and `--value-proto-type` flags tell kafkactl to serialize the value as an `Order` Protobuf message:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc produce orders-protobuf-in \
    --value='{"order_id":"1002","item":"gadget","amount":19.99}' \
    --proto-file order.proto --value-proto-type Order
expected:
  message: "message produced"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

## Validate

### Check the stored Protobuf records

Consume `orders-avro-in` directly from Kafka to confirm that the gateway stored the record as Protobuf.
The `--print-schema` flag displays the schema used for deserialization:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct consume orders-avro-in --from-beginning --exit --print-schema
expected:
  message: '"orderId":"1001"'
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The record comes back deserialized from Protobuf, alongside the Protobuf schema used to decode it:

```shell
##syntax = "proto3";

message Order {
  string order_id = 1;
  string item = 2;
  double amount = 3;
}
#1#{"orderId":"1001", "item":"widget", "amount":42.5}
```
{:.no-copy-code}

### Check the stored Avro records

Consume `orders-protobuf-in` directly from Kafka to confirm that the gateway stored the record as Avro:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct consume orders-protobuf-in --from-beginning --exit --print-schema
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

The Record Transcode Produce policies converted each record to the topic's target format.
The backend cluster stores Protobuf in `orders-avro-in` and Avro in `orders-protobuf-in`.
