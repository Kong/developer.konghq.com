---
title: "Channels"
content_type: reference
layout: gateway_entity

description: |
  Channels are {{site.webhook_engine}} entities that ingest events through one source, process each event through an ingest policy chain, and store the events the channel accepts.

entities:
  - channel

related_resources:
  - text: "{{site.webhook_engine}}"
    url: /webhook-engine/
  - text: "Architecture"
    url: /webhook-engine/architecture/

products:
  - webhook-engine

breadcrumbs:
  - /webhook-engine/

tools:
  - konnect-api

works_on:
  - konnect
---

## What is a channel?

A channel applies an ordered ingest policy chain to each event it receives, and the engine stores the events that the channel accepts.
Every channel has exactly one source.

A source is where the channel's events come from.
A channel has either an HTTP source or a Kafka source:

{% table %}
columns:
  - title: Source type (`source.type`)
    key: type
  - title: Description
    key: description
rows:
  - type: "`http`"
    description: |
      Receives the channel's events via HTTP `POST` requests on a [listener](/webhook-engine/entities/listener/).
      See [HTTP source](#http-source).
  - type: "`kafka`"
    description: |
      Consumes the channel's events from one or more Kafka topics through a Kafka cluster connection.
      See [Kafka source](#kafka-source).
{% endtable %}

## HTTP source

An HTTP source references a [listener](/webhook-engine/entities/listener/), and the listener routes `POST` requests on the channel's paths to the channel.

By default, the engine returns `202 Accepted` when it accepts an event.
Set `accepted_status` to `200` for senders that only treat `200` as success.

Each policy in the ingest policy chain can have a user-definable condition that decides whether the policy applies to an event. Each policy also has a failure mode that controls what the engine does with the event when the policy fails. By default, the engine rejects the event.

### Set up an HTTP channel

An HTTP channel references a [listener](/webhook-engine/entities/listener/).
Create the listener first, then create the channel with its `listener` ID.
Each path must start with `/` and must be unique among the channels sharing the listener.

<!--vale off-->
{% entity_example %}
type: channel
data:
  name: orders
  source:
    type: http
    listener: 9524ec7d-36d9-465d-a8c5-83a3c9390458
    paths:
      - path: /orders
    auth:
      type: anonymous
{% endentity_example %}
<!--vale on-->

## Kafka source

A Kafka source consumes the channel's events from one or more Kafka topics.

The supported auth types are `anonymous` for an unauthenticated (plaintext) connection, `sasl_plain`, and `sasl_scram`.

The `initial_offset` sets where a partition starts. It takes `earliest` or `latest`, default `earliest`.

The `on_error` setting controls what happens when a record cannot be delivered into the event store:

* `skip` drops the record and commits past it, so consumption keeps making progress.
* `fail` stops the consumer and leaves the record's offset uncommitted.
  The engine rebuilds the failed consumer with exponential backoff.
  When the backoff timeout is reached without success, the consumer stays stopped and an operator must act.

The `on_error` default is `fail`.

### Set up a Kafka channel

A Kafka channel needs at least one bootstrap server and at least one topic.
A topic entry starting with `^` is a POSIX ERE matched against topic names, so `^orders\.eu.*` subscribes to every topic whose name starts with `orders.eu`.

<!--vale off-->
{% entity_example %}
type: channel
data:
  name: orders
  source:
    type: kafka
    cluster:
      bootstrap_servers:
        - broker1:9092
        - broker2:9092
      auth:
        type: sasl_scram
        algorithm: sha256
        username: engine
        password: "${vault['my-vault']['kafka-password']}"
    topics:
      - "^orders\\.eu.*"
    initial_offset: earliest
    on_error: fail
{% endentity_example %}
<!--vale on-->

A Kafka channel doesn't reference a [listener](/webhook-engine/entities/listener/).
A channel can switch its source between `http` and `kafka`, which keeps the channel and its subscriptions.

The ingest policy chain works the same as for an HTTP source.

## Schema

<!-- TODO: add entity schema when the API is fully released -->

