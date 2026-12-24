---
title: 'GraphQL Proxy Caching Advanced'
name: 'GraphQL Proxy Caching Advanced'

content_type: plugin
tier: enterprise
publisher: kong-inc
description: 'Cache and serve commonly requested responses in {{site.base_gateway}}'

products:
    - gateway

works_on:
    - on-prem
    - konnect

topologies:
  on_prem:
    - hybrid
    - db-less
    - traditional
  konnect_deployments:
    - hybrid
    - cloud-gateways
    - serverless
icon: graphql-proxy-cache-advanced.png

categories:
  - traffic-control

search_aliases:
  - proxy cache
  - graphql proxy cache
  - graphql proxy cache advanced
  - graphql-proxy-cache-advanced

tags:
  - graphql
  - caching
  - traffic-control

related_resources:
  - text: GraphQL Rate Limiting Advanced plugin
    url: /plugins/graphql-rate-limiting-advanced/
  - text: DeGraphQL plugin
    url: /plugins/degraphql/

notes: | 
  This plugin's API doesn't work in hybrid mode, as it targets data that only exists on data planes, 
  and data planes can't use Kong's Admin API. In Serverless gateways only the `memory` config 
  strategy is supported.

min_version:
  gateway: '1.3'
---

The GrapQL Proxy Cache Advanced plugin provides a reverse GraphQL proxy cache implementation for {{site.base_gateway}}. 
It caches response entities by GraphQL query or Vary headers.

## How the GraphQL Proxy Cache Advanced plugin works

{% include_cached /plugins/caching/strategies.md name=page.name %}

### Cache key

{{site.base_gateway}} assigns a key to each cache element based on the GraphQL query sent in the HTTP request body.
It returns the cache key associated with a given request in the `X-Cache-Key` response header.

Internally, cache keys are represented as a hexadecimal-encoded MD5 sum of the concatenation of the constituent parts:

```
key = md5(UUID | headers | body)
```
{:.no-copy-code}

`UUID` is the identity of the client combined with the UUID of the API. If the request has no identity, it is the UUID of the API.
See [Authenticated requests](#authenticated-requests) for how the plugin identifies a client.

`headers` contains the headers defined in [`config.vary_headers`](/plugins/graphql-proxy-cache-advanced/reference/#schema--config-vary-headers), which defaults to `none`.
If the request has more headers than {{site.base_gateway}} parses (100 by default) and `config.vary_headers` is set, the plugin doesn't use the cache for the request, because a header of `config.vary_headers` can be missing from the key. `X-Cache-Status` is `Bypass`.

### Authenticated requests

{% include_cached /plugins/caching/authenticated-requests.md name=page.name slug=page.slug %}

### Cache status

{% include_cached /plugins/caching/cache-header.md %}

## Managing cache entities

{% include_cached /plugins/caching/api.md name=page.name slug=page.slug %}

## Using cloud authentication with Redis {% new_in 3.13 %}

{% include_cached /plugins/redis/redis-cloud-auth.md tier=page.tier %}

{% include_cached /plugins/redis/enterprise.md name=page.name heading_level=2 redis_group="strategy" %}