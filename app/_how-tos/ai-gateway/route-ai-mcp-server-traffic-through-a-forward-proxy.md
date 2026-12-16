---
title: Route AI MCP Server traffic through a forward proxy
permalink: /ai-gateway/route-ai-mcp-server-traffic-through-a-forward-proxy/
content_type: how_to
related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: Forward proxy support
    url: /ai-gateway/forward-proxy/
  - text: AI MCP Server entity reference
    url: /ai-gateway/entities/ai-mcp-server/

description: Route AI MCP Server traffic to an upstream MCP server through an HTTP forward proxy so that {{site.ai_gateway}} works in a network-isolated environment, and verify the traffic in the proxy logs.

products:
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.0'

entities:
  - ai-mcp-server

tags:
  - ai
  - mcp
  - network
  - security

tldr:
  q: How do I route AI MCP Server traffic to an upstream MCP server through a forward proxy?
  a: Create an AI MCP Server of type `passthrough-listener` and set the `proxy` record in its `config` to your forward proxy host and port. List the tools through the AI MCP Server, then check the proxy logs to confirm the traffic went through it.

tools:
  - kongctl

prereqs:
  inline:
    - title: Squid forward proxy
      include_content: md/ai-gateway/v2/prereqs/squid-forward-proxy
      icon_url: /assets/icons/third-party/docker.svg

cleanup:
  inline:
    - title: Clean up Konnect environment
      include_content: cleanup/platform/konnect
      icon_url: /assets/icons/gateway.svg
    - title: Destroy the {{site.base_gateway}} container
      include_content: cleanup/products/gateway
      icon_url: /assets/icons/gateway.svg
    - title: Destroy the Squid container
      content: |
        ```sh
        docker compose down
        ```
      icon_url: /assets/icons/third-party/docker.svg

---

If your {{site.ai_gateway}} data plane runs in a network-isolated environment, a strict egress policy blocks direct connections to the internet, so an AI MCP Server can't reach an upstream MCP server.
A network-isolated environment usually allows outbound traffic only through an approved HTTP forward proxy, which also gives you one place to audit and filter what leaves the network.

In this guide, you give your AI agents access to the public DeepWiki MCP server from an environment where the egress policy allows outbound traffic only through a Squid proxy.
You create an AI MCP Server that forwards MCP traffic to DeepWiki.
You then set the `proxy` record so that {{site.ai_gateway}} sends that traffic through Squid.

Only the [`passthrough-listener`](/ai-gateway/entities/ai-mcp-server/#server-modes) MCP Server type supports the `proxy` record.
The `conversion-listener` and `listener` types don't.
For the fields, see the schema for [AI MCP Servers](/ai-gateway/entities/ai-mcp-server/#schema-aigateway-mcpserver-config-proxy), and for limits, see [Forward proxy support](/ai-gateway/forward-proxy/).

## Create the AI MCP Server

Create an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/) in `passthrough-listener` mode, which proxies MCP traffic to the upstream MCP server without converting its tools.
Set `config.proxy` to your Squid host and port:

{% entity_examples %}
ai_gateway_mcp_servers:
  - ref: deepwiki-mcp
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: deepwiki-mcp
    display_name: DeepWiki
    type: passthrough-listener
    enabled: true
    policies: []
    config:
      url: https://mcp.deepwiki.com/mcp
      route:
        paths:
          - /deepwiki
      proxy:
        http_proxy:
          host: host.docker.internal
          port: 3128
        https_proxy:
          host: host.docker.internal
          port: 3128
        proxy_scheme: http
{% endentity_examples %}

## Validate

1. Use [MCP Inspector CLI](https://modelcontextprotocol.io/docs/tools/inspector#cli) to list the tools that the AI MCP Server exposes. {{site.ai_gateway}} requests them from DeepWiki through Squid:

   <!-- vale off -->
   {% capture tools-list-validation %}
   {% validation custom-command %}
   command: |
     npx -y @modelcontextprotocol/inspector@0.22.0 --cli \
       http://localhost:8000/deepwiki \
       --transport http --method tools/list | jq -r '.tools[].name'
   expected:
     return_code: 0
   render_output: false
   message: |
     ask_wiki_question
     read_wiki_contents
     read_wiki_structure
   {% endvalidation %}
   {% endcapture %}
   {{ tools-list-validation | indent: 3 }}
   <!-- vale on -->

   You should see the following output:

   ```text
   ask_wiki_question
   read_wiki_contents
   read_wiki_structure
   ```
   {:.no-copy-code}

1. Check the Squid access log for the request:

   <!-- vale off -->
   {% capture squid-log-check %}
   {% validation custom-command %}
   command: |
     docker exec squid grep -m 1 -o 'CONNECT mcp.deepwiki.com:443' /var/log/squid/access.log
   expected:
     return_code: 0
   message: |
     CONNECT mcp.deepwiki.com:443
   render_output: false
   {% endvalidation %}
   {% endcapture %}
   {{ squid-log-check | indent: 3 }}
   <!-- vale on -->

   You should see the following output:

   ```text
   CONNECT mcp.deepwiki.com:443
   ```
   {:.no-copy-code}
