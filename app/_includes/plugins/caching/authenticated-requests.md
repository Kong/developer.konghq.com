{{site.base_gateway}} doesn't serve the cached response of one client to another client.
The {{include.name}} plugin uses the identity of the client as a part of the [cache key](#cache-key), so each client has its own cache entries.

#### Identify the client

The plugin identifies the client of an authenticated request in the following order of precedence:

1. The authenticated [Consumer](/gateway/entities/consumer/). The anonymous Consumer doesn't identify a client, because all the clients that don't authenticate share it. The plugin recognizes the anonymous Consumer from the `X-Anonymous-Consumer` header that the authentication plugins set.
1. The credential that the authentication plugin recorded: its `id`, or its `username` if it has no `id`.
1. The token that the authentication plugin verified. The token can come from any part of the request, for example a header, the query string, or a cookie.

{% if include.slug != "graphql-proxy-cache-advanced" %}
If [`config.cache_by_principal`](./reference/#schema--config-cache-by-principal) is enabled and a Principal is present, the Principal takes precedence over the Consumer. See [Cache by Principal](#cache-by-principal).
{% endif %}

If the client sent credentials but the plugin can't identify the client, the plugin handles the request like a request that has an `Authorization` header.

#### Cache the response of an authenticated request

The way the plugin handles the response of a request depends on the credentials of the request and on the [`config.cache_control`](./reference/#schema--config-cache-control) setting:

{% table %}
columns:
  - title: Request
    key: request
  - title: "`config.cache_control` is disabled (default)"
    key: disabled
  - title: "`config.cache_control` is enabled"
    key: enabled
rows:
  - request: |
      The request has an `Authorization` or `Proxy-Authorization` header when it reaches the plugin.
    disabled: |
      The plugin doesn't cache the response. `X-Cache-Status` is `Bypass`.
    enabled: |
      The plugin caches the response, and serves it from the cache, only if the upstream marks the response as `public` and its `Vary` header allows it. See [Share responses between clients](#share-responses-between-clients).
  - request: |
      An authentication plugin removed the header, and the plugin identifies the client.
    disabled: |
      The plugin caches the response for this client only.
    enabled: |
      The plugin caches the response for this client only. If the plugin identified the client by a credential or a token, and the response is shareable between all clients, the plugin also caches it for all clients.
  - request: |
      An authentication plugin removed the header, and the plugin can't identify the client.
    disabled: |
      The plugin doesn't cache the response. `X-Cache-Status` is `Bypass`.
    enabled: |
      The plugin caches the response only if it is shareable between all clients.
  - request: |
      The request has no credentials.
    disabled: |
      The plugin caches the response.
    enabled: |
      The plugin caches the response.
{% endtable %}

{:.info}
> **Note:** When the plugin identifies the client by a credential or a token, each client has its own cache entries, so the cache hit ratio can be lower than when all the clients share one entry.
> To share the content that is the same for all clients, enable `config.cache_control` and make the upstream send `Cache-Control: public`.

#### Share responses between clients

When `config.cache_control` is enabled, the plugin shares a response between all clients if the upstream marks it as `public` in the `Cache-Control` header, and the `Vary` header of the response is safe.
A `Vary` header is safe if it doesn't contain `*`, `Authorization`, or `Proxy-Authorization`, and every other header that it contains is one of the following:

* `Accept-Encoding`, `Accept`, `Accept-Language`, or `Origin`. These headers select the representation of the response, not the client.
* A header that is listed in [`config.vary_headers`](./reference/#schema--config-vary-headers). The cache key holds the value of this header.

If the `Vary` header contains `*`, `Authorization`, or `Proxy-Authorization`, the plugin doesn't cache the response of an authenticated request.
If it contains another header, the plugin keeps the response for the client that requested it and doesn't share it with other clients. If the plugin can't identify the client, it doesn't cache the response.

The plugin doesn't implement the `Vary` header otherwise. To cache a separate entry for each value of a request header, add the header to `config.vary_headers`.
