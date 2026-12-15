---
title: "Dev Portal Agent"
content_type: reference
layout: reference

products:
  - dev-portal

tags:
  - mcp
  - application-registration
  - authentication

api_specs:
  - konnect/portal-management

works_on:
  - konnect

breadcrumbs:
  - /dev-portal/

description: "Learn how {{site.dev_portal}} Agent lets developers ask questions about a {{site.dev_portal}}'s published APIs and content in plain language, and how its settings control who can use it and what it can do."

related_resources:
  - text: About Dev Portal
    url: /dev-portal/
  - text: Dev Portal MCP server
    url: /dev-portal/mcp-servers/
  - text: Developer self-service and application registration
    url: /dev-portal/self-service/
  - text: MCP overview
    url: /mcp/
---

Developers exploring a {{site.dev_portal}} don't always know which API, endpoint, or page answers their question.
The {{site.dev_portal}} Agent lets a developer describe what they need in plain language, from inside {{site.dev_portal}} itself, and points them to the right API, documentation, or action.
{{site.dev_portal}} Agent only reaches content and applications the developer could already see.
If [RBAC](/dev-portal/developer-rbac/) or [visibility settings](/dev-portal/pages-and-content/#page-visibility-and-publishing) restrict a developer from a page, API, or specification, {{site.dev_portal}} Agent doesn't expose it to them either.

An admin enables {{site.dev_portal}} Agent per {{site.dev_portal}}.


## How it works

{{site.dev_portal}} Agent answers questions using the same published APIs, pages, and specifications as the rest of {{site.dev_portal}}, so it's always current with what you've published.
It reads and acts through your {{site.dev_portal}}'s own [MCP server](/dev-portal/mcp-servers/), so enabling {{site.dev_portal}} Agent doesn't add a separate write-permission setting to manage:

* If MCP server write operations are disabled for your {{site.dev_portal}}, {{site.dev_portal}} Agent can only answer questions and point developers to content.
* If MCP server write operations are enabled, {{site.dev_portal}} Agent can also create and manage applications and register APIs for an application on a developer's behalf, the same actions a connected external agent could take through the MCP server.
  A developer still has to confirm a write action before the {{site.dev_portal}} Agent carries it out, and a human must always generate an application's credentials separately.

You can either allow every visitor to open the {{site.dev_portal}} Agent and ask it questions, including developers who haven't signed in, or 
only developers who are signed in to {{site.dev_portal}}.

Either way, {{site.dev_portal}} Agent can't make a write action for a developer who hasn't signed in, because registering or managing an application requires that developer's own account.

## Enable {{site.dev_portal}} Agent for your {{site.dev_portal}}

Before you enable {{site.dev_portal}} Agent, [enable the MCP server](/dev-portal/mcp-servers/#generate-an-mcp-server-from-dev-portal) for your {{site.dev_portal}}.
{{site.dev_portal}} Agent reads and acts through this MCP server, so without it enabled, {{site.dev_portal}} Agent won't work.

To enable {{site.dev_portal}} Agent for your {{site.dev_portal}}, do the following:

{% navtabs "enable-portal-agent" %}
{% navtab "{{site.konnect_short_name}} UI" %}
1. In the {{site.konnect_short_name}} sidebar, expand **Dev Portal** and click **Portals**.
1. Click your {{site.dev_portal}}.
1. Click the **Settings** tab.
1. Click the **AI** tab.
1. Enable **AI features**.
1. Enable **Portal Agent**.
1. In the **Custom AI assistant name** field, enter the name developers will see in the {{site.dev_portal}} header and agent chat window.
1. From the **Audience** dropdown menu, select "All" or "Authenticated".
1. Click **Save changes**.
{% endnavtab %}
{% navtab "{{site.konnect_short_name}} API" %}
Send a PATCH request to the [`/portals/{portalId}/ai-settings` endpoint](/api/konnect/portal-management/v3/#/operations/update-ai-settings):
<!--vale off-->
{% konnect_api_request %}
url: /v3/portals/$DEV_PORTAL_ID/ai-settings
method: PATCH
status_code: 200
body:
  enabled: true
  features:
    portal_agent:
      enabled: true
      display_name: AI
      audience: all
{% endkonnect_api_request %}
<!--vale on-->

`display_name` is the name developers will see in the Dev Portal header and agent chat window.
Set `audience` to `authenticated` to restrict the {{site.dev_portal}} Agent to developers who are signed in to {{site.dev_portal}}.
{% endnavtab %}
{% endnavtabs %}
