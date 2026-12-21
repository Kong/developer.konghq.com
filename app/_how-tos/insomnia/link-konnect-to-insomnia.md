---
title: Link a {{ site.konnect_short_name }} Service to {{ site.insomnia }} 
permalink: /how-to/link-konnect-to-insomnia/

content_type: how_to

products:
  - gateway
  - insomnia
works_on:
  - konnect
tools:
  - deck


tiers:
  insomnia: enterprise

min_version:
  insomnia: '13.0'

description: Link {{ site.insomnia }} to {{ site.konnect_short_name }} and send requests against a Route in your {{site.base_gateway}} Service.
tags:
  - konnect
  - integrations
prereqs:
  entities:
    services:
      - example-service
    routes:
      - example-route

next_steps:
  - text: Use the Collection Runner in {{ site.insomnia }}
    url: /how-to/use-the-collection-runner/
  - text: Inspect the plugins that apply to a synced request
    url: /insomnia/konnect-integration/#plugins-tab
  - text: Debug requests with {{ site.konnect_short_name }} Debugger in {{ site.insomnia }}
    url: /insomnia/konnect-integration/#debugger
breadcrumbs:
  - /insomnia/
related_resources:
  - text: "{{ site.konnect_short_name }} integration in {{ site.insomnia }}"
    url: /insomnia/konnect-integration/
  - text: Enterprise
    url: /insomnia/enterprise/
  - text: Data Plane hosting options
    url: /gateway/topology-hosting-options/
tldr:
  q: How do I use {{ site.insomnia }} to send requests against a route hosted on {{ site.konnect_short_name }}?
  a: In {{ site.insomnia }}, link {{ site.konnect_short_name }} by signing in with OAuth or using a [Personal Access Token (PAT)](/konnect-api/#personal-access-tokens), and set up proxy URLs for your Gateway Service.
---

## Link {{ site.insomnia }} to {{ site.konnect_short_name }}

1. In {{ site.insomnia }}, switch to the **Kong API Gateway** organization.
1. In the sidebar, click **Configure**.
1. Connect with one of the following methods:
  * {% new_in 13.6 %} **Connect with OAuth**: Click **Sign in & Sync** and sign in to {{ site.konnect_short_name }} in your browser.
  * **Connect with Kong API Gateway Personal Access Token**: Generate a [Personal Access Token (PAT)](/konnect-api/#personal-access-tokens) in {{ site.konnect_short_name }}, paste it, and click **Connect & Sync**.
  

In your workspace, {{ site.insomnia }} now displays the {{ site.konnect_short_name }} tab. Open the tab and click **Sync**. After syncing, {{ site.insomnia }} displays your {{site.base_gateway}} Services under the {{ site.konnect_short_name }}.

## Set the Proxy URLs

On first Sync, set the proxy URL for each Gateway Service:

1. From your {{ site.insomnia }} workspace, go to the {{ site.konnect_short_name }} tab.
1. Select a Gateway Service: `example-service` in this guide.
1. Open the **Base Environment** file
1. Input the proxy URLs for the selected Gateway Service. For `example-service`, set `proxy_host` to `localhost:8000` 

{:.info}
> The proxy URLs depend on the type of control plane you chose. See [Data Plane hosting options](/gateway/topology-hosting-options/) for details.

{{ site.insomnia }} never resets this setup when syncing. If you change the proxy URLs in {{ site.konnect_short_name }}, repeat this setup.

You are now ready to send requests from {{ site.insomnia }} against Routes hosted on {{ site.konnect_short_name }}.

## Validate

1. Select any Route from `example-service`
1. Make sure the URL is `{% raw %}http://{{ _.proxy_host }}/anything{% endraw %}`
1. Click **Send**

In the **Preview** tab, {{ site.insomnia }} displays the following response:

```json
{
	"args": {},
	"data": "",
	"files": {},
	"form": {},
	"headers": {
		"Accept": "*/*",
		"Connection": "keep-alive",
		"Host": "httpbin.konghq.com",
		"User-Agent": "insomnia/13.0.0-beta.0",
		"X-Forwarded-Host": "localhost",
		"X-Forwarded-Path": "/anything",
		"X-Forwarded-Prefix": "/anything",
		"X-Kong-Request-Id": "79f33a281e8c62316c922d0ab4fc0703"
	},
	"json": null,
	"method": "GET",
	"origin": "192.168.97.1",
	"url": "http://localhost/anything"
}
```
{:.no-copy-code}