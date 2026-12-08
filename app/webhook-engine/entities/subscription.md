---
title: "Subscriptions"
content_type: reference
layout: gateway_entity

description: |
  Subscriptions are {{site.webhook_engine}} entities that deliver a channel's matching events to an HTTP(S) endpoint.

entities:
  - subscription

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

## What is a subscription?

A subscription belongs to one [channel](/webhook-engine/entities/channel/) and delivers the channel's matching events to an HTTP(S) endpoint.
A channel can have many subscriptions, and each one delivers the events to its own endpoint.
A user-definable condition decides, per event, whether the engine delivers the event.
When you omit the condition, the engine delivers every event the channel accepts.

## Set up a subscription

Create the [channel](/webhook-engine/entities/channel/) first, then create the subscription with the channel's `id`.

<!--vale off-->
{% entity_example %}
type: subscription
data:
  name: order-audit
  channel_id: 1a41bd79-07a5-4d0f-9ec3-11f1c664d6b3
  endpoint: https://example.com/hooks/orders
{% endentity_example %}
<!--vale on-->

## Schema

<!-- TODO: add entity schema when the API is fully released -->
