---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
description: 'Validate the structure and size of XML request bodies sent to your AI Agents, and block requests that exceed your limits.'
categories:
  - traffic-control
tags:
  - security
  - ai
search_aliases:
  - xml-threat-protection
  - XXE
  - XML bomb
  - XML attack
related_resources:
  - text: AI Policy entity
    url: /ai-gateway/entities/ai-policy/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/
  - text: AI Agent entity
    url: /ai-gateway/entities/ai-agent/
  - text: AI MCP Server entity
    url: /ai-gateway/entities/ai-mcp-server/
  - text: AI Consumer entity
    url: /ai-gateway/entities/ai-consumer/
  - text: AI Consumer Group entity
    url: /ai-gateway/entities/ai-consumer-group/
---

An XML request with deeply nested elements, large attributes, or an entity bomb can exhaust an upstream service.
The XML Threat Protection [AI Policy](/ai-gateway/entities/ai-policy/) validates the structure of XML request bodies and blocks requests that exceed the limits you set.
Use it to protect an upstream service that accepts XML, such as an [AI Agent](/ai-gateway/entities/ai-agent/) that forwards HTTP requests, from the following attacks:
* XML External Entity (XXE) attacks
* XML bomb attacks, such as Billion Laughs
* Oversized XML payload attacks

It validates the payload with a streaming [SAX parser](http://www.saxproject.org/).

When a request breaks a limit or isn't well-formed XML, {{site.ai_gateway}} rejects it with a `400` response and doesn't forward it to the upstream.

## Choose which requests to validate

The Policy handles a request according to its `Content-Type` header:
* [`config.checked_content_types`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-checked-content-types) lists the content types that the Policy validates.
  The default is `application/xml`.
* [`config.allowed_content_types`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-allowed-content-types) lists the content types that the Policy lets through without validating.
* The Policy rejects requests with any other content type.

For example, to validate `application/xml` and `text/xml` requests, add `text/xml` to `checked_content_types`.

## Limit structure and size

The XML Threat Protection Policy limits the depth of the tag tree and the number of children, attributes, and namespaces.
It also limits the size of the document and its parts.
For the full list of settings and their defaults, see the [configuration reference](/ai-gateway/policies/xml-threat-protection/reference/).

We recommend setting each limit close to the largest legitimate payload your clients send, because a tighter limit reduces the damage that an attack payload can do.

## Control DTD and entity declarations

By default, the Policy rejects XML documents that contain a Document Type Definition (DTD).
Set [`config.allow_dtd`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-allow-dtd) to `true` only when your clients need to send a DTD.

If you allow a DTD, also set [`config.entity`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-entity), [`config.entityname`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-entityname), and [`config.entityproperty`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-entityproperty).

To protect against Billion Laughs attacks, which expand a small payload into a much larger one, set [`config.bla_threshold`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-bla-threshold) and [`config.bla_max_amplification`](/ai-gateway/policies/xml-threat-protection/reference/#schema--config-bla-max-amplification).
The threshold must be at least `1024`.

## Scopes

Attach the Policy to an [AI Agent](/ai-gateway/entities/ai-agent/), [AI Model](/ai-gateway/entities/ai-model/), [AI MCP Server](/ai-gateway/entities/ai-mcp-server/), [AI Consumer](/ai-gateway/entities/ai-consumer/), or [AI Consumer Group](/ai-gateway/entities/ai-consumer-group/), or apply it globally.
For details about how scopes work, see [AI Policy scopes](/ai-gateway/entities/ai-policy/#ai-policy-scopes).

AI Agents that forward HTTP requests to an XML service are the best fit.
The Policy also validates XML requests to an AI MCP Server in the `conversion-listener`, `passthrough-listener`, and `listener` modes.
XML requests to an AI Model fail before the Policy runs, so the XML limits don't apply to it.

{:.warning}
> **Content types:** With the default configuration, the Policy rejects every request that isn't `application/xml`.
> If you attach the Policy to an AI Model or an AI MCP Server, or apply it globally, add `application/json` to `config.allowed_content_types`.
> Otherwise, {{site.ai_gateway}} rejects the JSON requests that these entities receive.
>
> The same applies to an `upstream-server` AI MCP Server.
> With the default configuration, the Policy removes that server's tools from the aggregated tool list of the `listener` AI MCP Server that uses it.
> Add `application/json` to `config.allowed_content_types` to restore them.
