---
title: Produce Kafka records in any format and store them in a single format with {{site.event_gateway}}
content_type: how_to
breadcrumbs:
  - /event-gateway/

permalink: /event-gateway/produce-kafka-records-in-any-format-and-store-as-a-single-format-with-event-gateway/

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

description: "Accept JSON, schemed JSON, Avro, and Protobuf records from producers, and store every record in a single format in the backend cluster."

tldr:
  q: How can producers send records in any format while records are stored in a single format?
  a: |
    To accept records in any format and store them in a single format in the backend cluster, you need to:
    1. Create a Schema Registry entity with `schema_type: any`.
    1. Create a Schema Validation policy (produce phase) that parses records with that registry.
    1. Nest a Record Transcode Produce policy that converts each parsed record to the target format, for example Avro.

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
  - text: Deliver Kafka records in any format from Avro
    url: /event-gateway/deliver-kafka-records-in-any-format-from-avro-with-event-gateway/
  - text: Transcode Kafka records between Avro and Protobuf on produce
    url: /event-gateway/transcode-kafka-records-between-avro-and-protobuf-on-produce-with-event-gateway/
---

## Overview

In this guide, you'll learn how to let producers send records as plain JSON, schemed JSON, Avro, or Protobuf while {{site.event_gateway_short}} stores every record as Avro in the backend cluster.

Clients use different serialization formats for different reasons.
Some producers send plain JSON, some use a Confluent serializer and attach a schema ID, and some are built around Avro or Protobuf.
The {{site.event_gateway_short}} [Record Transcode Produce policy](/event-gateway/policies/record-transcode-produce/) converts an already parsed record to a different format on its way to the backend cluster.
The cluster and every consumer of the topic only see Avro, regardless of what the producers send.

We'll use an `orders` topic that holds order records.
Four producers connect through the virtual cluster and send one record each in plain JSON, schemed JSON, Avro, and Protobuf.
{{site.event_gateway_short}} accepts all four and stores every record as Avro.

Here's how the data flows through the system:

{% mermaid %}
flowchart LR
    P1[Producer<br/>plain JSON] --> SV
    P2[Producer<br/>schemed JSON] --> SV
    P3[Producer<br/>Avro] --> SV
    P4[Producer<br/>Protobuf] --> SV

    subgraph produce [Event Gateway Produce policy chain]
        SV[Schema <br>Validation<br/>Parse any format] --> RT[Record Transcode<br/>convert to Avro]
    end

    RT --> K[Kafka <br>Broker<br/>Avro records]
{% endmermaid %}

## Create a backend cluster

{% include knep/create-backend-cluster.md insecure=true %}

## Create a virtual cluster with topic aliases

Create a virtual cluster that defines one alias for each input format, all mapping to the backend topic `orders`:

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

The aliases give each producer a distinct topic name, so each Schema Registry client can use its own subject: `orders-json-value`, `orders-avro-value`, and `orders-protobuf-value`.
All three aliases resolve to the same physical `orders` topic.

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

The `advertised_host` is the hostname that clients use to reach the data plane.
All clients in this guide run on the host, so they reach the data plane on `localhost`.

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

The `schema_type: any` setting lets this one registry accept records in more than one format.
Values that carry a schema reference, in the [Confluent wire format](https://docs.confluent.io/platform/current/schema-registry/fundamentals/serdes-develop/index.html#wire-format) or in a record header, are decoded and validated using the registry.
Any other value is parsed as JSON without a schema.
Both the Schema Validation policy and the Record Transcode Produce policy reference this same registry.

## Register the schemas

Register the Avro schema that {{site.event_gateway_short}} stores records in, under the `orders-value` subject.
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

Register the same Avro schema under the `orders-avro-value` subject for the Avro producer.
The Avro producer serializes through the `orders-avro` alias, so its client looks up that subject:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-avro-value/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schema": "{\"type\": \"record\", \"name\": \"Order\", \"fields\": [{\"name\": \"order_id\", \"type\": \"string\"}, {\"name\": \"item\", \"type\": \"string\"}, {\"name\": \"amount\", \"type\": \"double\"}]}"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Register the JSON Schema that the schemed JSON producer references, under the `orders-json-value` subject.
It defines the same three fields:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-json-value/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schemaType": "JSON", "schema": "{\"title\": \"OrderJson\", \"type\": \"object\", \"required\": [\"order_id\", \"item\", \"amount\"], \"properties\": {\"order_id\": {\"type\": \"string\"}, \"item\": {\"type\": \"string\"}, \"amount\": {\"type\": \"number\"}}}"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Register the Protobuf schema that the Protobuf producer references, under the `orders-protobuf-value` subject.
It defines the same three fields:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -sS --fail -X POST http://localhost:8081/subjects/orders-protobuf-value/versions \
    -H "Content-Type: application/vnd.schemaregistry.v1+json" \
    -d '{"schemaType": "PROTOBUF", "schema": "syntax = \"proto3\"; message Order { string order_id = 1; string item = 2; double amount = 3; }"}'
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Each subject follows Confluent's default [TopicNameStrategy](https://docs.confluent.io/platform/current/schema-registry/fundamentals/serdes-develop/index.html#subject-name-strategy), which uses the pattern `<topic>-value`.
Because each producer sends through a different alias, every format gets its own subject and the registry never sees mixed schema types under one subject.

## Create a Schema Validation policy

Create a [Schema Validation policy](/event-gateway/policies/schema-validation-produce/) that parses a producer's records during the produce phase.
The Record Transcode Produce policy needs a parsed record, so it must be nested under this policy:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/produce-policies
status_code: 201
method: POST
body:
  type: schema_validation
  name: validate_records
  config:
    type: confluent_schema_registry
    schema_registry:
      name: local-schema-registry
    validate_value: true
    failure_mode: reject
extract_body:
  - name: id
    variable: SCHEMA_VALIDATION_POLICY_ID
capture:
  - variable: SCHEMA_VALIDATION_POLICY_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

Because the registry's `schema_type` is `any`, this policy accepts all four formats at once:
* A record that references a schema in the registry is decoded and validated against that schema.
* Plain JSON with no schema reference is parsed without a schema.

The `failure_mode: reject` setting means a batch that holds a record that can't be parsed or decoded is rejected outright.

## Create a Record Transcode Produce policy

Create the [Record Transcode Produce policy](/event-gateway/policies/record-transcode-produce/) nested under the Schema Validation policy.
Set `output_format: avro` to convert each parsed record to Avro before {{site.event_gateway_short}} writes it to the backend cluster:

<!--vale off-->
{% konnect_api_request %}
url: /v1/event-gateways/$EVENT_GATEWAY_ID/virtual-clusters/$VIRTUAL_CLUSTER_ID/produce-policies
status_code: 201
method: POST
body:
  type: transcode
  name: convert_orders_to_avro
  parent_policy_id: $SCHEMA_VALIDATION_POLICY_ID
  config:
    failure_mode: reject
    output_format: avro
    schema_source:
      type: reference
      schema_registry:
        name: local-schema-registry
      subject: '"orders-value"'
      version: '"latest"'
      schema_ref_destination:
        type: confluent_format
{% endkonnect_api_request %}
<!--vale on-->

In this configuration:
* `schema_source`: Required to convert to Avro, because Avro needs a schema to serialize the record value.
* `subject`: An expression that selects the subject. In this example, `"orders-value"` points to the Avro schema that the backend cluster stores records in. The policy uses a fixed subject because records can arrive through any of the three aliases.
* `version`: An expression that selects the schema version. In this example, `"latest"` resolves to the newest registered version.
* `schema_ref_destination: confluent_format`: Prefixes the converted record with a reference to the schema, so any Confluent-compatible consumer of the topic can deserialize it.
* `failure_mode: reject`: Used by both the Schema Validation policy and the nested Record Transcode Produce policy. If either policy fails to process a record, the whole batch is rejected and never written to the backend cluster. The alternatives are `passthrough` and `mark`.

Plain JSON is validated against the target Avro schema when the transcode policy converts it.
A field that the Avro schema does not define fails the conversion because `on_unknown_field` defaults to `fail`.
Schemed JSON and Protobuf are validated twice: first against the schema that the producer references, then against the target Avro schema.

## Configure kafkactl

Create a kafkactl configuration with three contexts:

* `vc-json`: produces through the virtual cluster with no Schema Registry configured, for the producer that sends plain JSON.
* `vc`: produces through the same virtual cluster with the Schema Registry configured, for the producers that send Avro, schemed JSON, or Protobuf.
* `direct`: connects straight to Kafka using the Schema Registry for Avro deserialization.

<!--vale off-->
{% validation custom-command %}
command: |
  cat <<EOF > kafkactl.yaml
  contexts:
    vc-json:
      brokers:
        - localhost:19092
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

The `vc-json` context has no Schema Registry configured, because this producer sends plain JSON through the virtual cluster and doesn't need one.

## Create a topic and produce JSON records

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

Produce one order record as plain JSON through the `orders-json` alias:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc-json produce orders-json \
    --value='{"order_id":"1001","item":"widget","amount":42.5}'
expected:
  message: "message produced"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

Produce one order record as schemed JSON through the same alias.
The Schema Registry console producer serializes the value as JSON Schema and prefixes it with the schema ID for the `orders-json-value` subject:

<!--vale off-->
{% validation custom-command %}
command: |
  echo '{"order_id":"1002","item":"gadget","amount":19.99}' | docker run --rm --network host -i confluentinc/cp-schema-registry:8.4.1 kafka-json-schema-console-producer \
    --bootstrap-server localhost:19092 \
    --topic orders-json \
    --reader-property schema.registry.url=http://localhost:8081 \
    --reader-property value.schema='{"title": "OrderJson", "type": "object", "required": ["order_id", "item", "amount"], "properties": {"order_id": {"type": "string"}, "item": {"type": "string"}, "amount": {"type": "number"}}}' \
    > /dev/null 2>&1
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The command hides the console producer's log output.

## Produce Avro and Protobuf records

A third producer sends an order record as Avro through the `orders-avro` alias.
The `vc` context serializes values as Avro and prefixes them with a schema reference in the Confluent wire format:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc produce orders-avro \
    --value='{"order_id":"1003","item":"sprocket","amount":7.25}'
expected:
  message: "message produced"
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

A fourth producer sends an order record as Protobuf through the `orders-protobuf` alias.
kafkactl can't write Protobuf in the Confluent wire format, so use the Protobuf console producer that ships in the Schema Registry container:

<!--vale off-->
{% validation custom-command %}
command: |
  echo '{"order_id":"1004","item":"bolt","amount":3.5}' | docker run --rm --network host -i confluentinc/cp-schema-registry:8.4.1 kafka-protobuf-console-producer \
    --bootstrap-server localhost:19092 \
    --topic orders-protobuf \
    --reader-property schema.registry.url=http://localhost:8081 \
    --reader-property value.schema='syntax = "proto3"; message Order { string order_id = 1; string item = 2; double amount = 3; }' \
    > /dev/null 2>&1
expected:
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

The Schema Validation policy accepts all four records.
The Record Transcode Produce policy converts the JSON and Protobuf records to Avro, and leaves the Avro record unchanged.

## Validate

### Reject plain JSON with an unknown field

Try to produce a plain JSON record that has a field the target Avro schema doesn't define.
The transcode policy fails the conversion and rejects the batch:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context vc-json produce orders-json \
    --value='{"order_id":"1005","item":"nut","amount":1.25,"currency":"USD"}'
expected:
  message: "This record has failed the validation on broker"
  return_code: 1
render_output: false
{% endvalidation %}
<!--vale on-->

### Consume directly from Kafka

Consume the records straight from the broker to confirm that Kafka stores every record as Avro, no matter which format the producers sent.
The `--print-schema` flag displays the Avro schema used for deserialization:

<!--vale off-->
{% validation custom-command %}
command: |
  kafkactl -C kafkactl.yaml --context direct consume orders --from-beginning --exit --print-schema
expected:
  message: '"order_id":"1001"'
  return_code: 0
render_output: false
{% endvalidation %}
<!--vale on-->

All four accepted records come back deserialized from Avro, alongside the schema used to decode them.
kafkactl can print the fields of a record in a different order from the one shown here:

```shell
##{"type":"record","name":"Order","fields":[{"name":"order_id","type":"string"},{"name":"item","type":"string"},{"name":"amount","type":"double"}]}#1#{"order_id":"1001","item":"widget","amount":42.5}
##{"type":"record","name":"Order","fields":[{"name":"order_id","type":"string"},{"name":"item","type":"string"},{"name":"amount","type":"double"}]}#1#{"order_id":"1002","item":"gadget","amount":19.99}
##{"type":"record","name":"Order","fields":[{"name":"order_id","type":"string"},{"name":"item","type":"string"},{"name":"amount","type":"double"}]}#1#{"order_id":"1003","item":"sprocket","amount":7.25}
##{"type":"record","name":"Order","fields":[{"name":"order_id","type":"string"},{"name":"item","type":"string"},{"name":"amount","type":"double"}]}#1#{"order_id":"1004","item":"bolt","amount":3.5}
```
{:.no-copy-code}

The Record Transcode Produce policy converted the plain JSON, schemed JSON, and Protobuf records to Avro, and the Avro record passed through unchanged.
The backend cluster and every consumer of the topic only see Avro.
