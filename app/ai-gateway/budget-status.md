---
title: "Budget status in {{site.ai_gateway}}"
content_type: reference
layout: reference

works_on:

  - konnect

products:

  - ai-gateway

breadcrumbs:

  - /ai-gateway/

tags:

  - ai

min_version:
  ai-gateway: '2.4'

description: "Budget status lets developers and coding harnesses such as Claude Code read their own {{site.ai_cost_management}} budgets through {{site.ai_gateway}}. Covers how to turn it on, what developers need to read budgets, the paths clients call, and what the response holds."

related_resources:

  - { text: "{{site.ai_gateway}}", url: /ai-gateway/ }
  - { text: "Budgets in {{site.ai_cost_management}}", url: /ai-cost-management/budgets/ }
  - { text: AI Auth Strategy entity, url: /ai-gateway/entities/ai-auth-strategy/ }
  - { text: Kong Identity principals, url: /identity/principals/ }
  - { text: kong-harnesses budget, url: /kong-harnesses/budget/ }

---

Budget status lets a developer see how much of their [budgets](/ai-cost-management/budgets/) they have used.
A coding harness, such as Claude Code with [kong-harnesses](/kong-harnesses/budget/), calls {{site.ai_gateway}} with the credential the developer already uses for AI Models.
{{site.ai_gateway}} reads the developer's budgets from {{site.ai_cost_management}} and returns them.

Budget status is off by default. You can turn it on for each {{site.ai_gateway}} on version 2.4 or later.

## Turn on budget status

Before you turn on budget status, enable principals in the AI Auth Strategies that your developers use, as described in [Requirements for developers](#requirements-for-developers).
Then turn on budget status in {{site.konnect_short_name}} or with the settings endpoint:

{% navtabs "turn-on-budget-status" %}
{% navtab "Konnect UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **{{site.ai_gateway}}**.
1. In the {{site.ai_gateway}} sidebar, click **Gateways**.
1. Click your {{site.ai_gateway}}.
1. Click the **Overview** tab.
1. In the **About AI gateway** section, click the edit icon next to **Budget status**.
1. Enable **Let developers read their budgets**.
1. Click **Save**.
{% endnavtab %}
{% navtab "Konnect API" %}
The following request sets `budget_status.exposed` to `true`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/settings
status_code: 200
method: PATCH
headers:

  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'

body:
  budget_status:
    exposed: true
{% endkonnect_api_request %}
<!--vale on-->
{% endnavtab %}
{% endnavtabs %}

{:.info}
> When budget status is off, {{site.ai_gateway}} doesn't serve the budget status paths.
> Developers can't read their budgets through the gateway, but admins can still see them in {{site.konnect_short_name}}.
> To turn budget status off again, disable **Let developers read their budgets**, or set `budget_status.exposed` to `false`.

## Requirements for developers

Budgets belong to a [Kong Identity principal](/identity/principals/), so {{site.ai_gateway}} returns budgets only to a caller that resolves to a principal.
To make this work, turn on principals in each [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) that your developers use:

* For a `key-auth` strategy, set `config.principals.enabled` to `true`.
* For an `openid-connect` strategy, set `config.principals.enabled` to `true` and set `config.principals.jit`. Also add your identity provider as a trusted IdP in [Access Management](/ai-access-management/), with automatic user provisioning turned on, so that {{site.konnect_short_name}} creates a principal for a new caller. For an example, see [Set up OIDC attribution](/ai-cost-management/oidc-attribution/).

Without a principal, budget status requests get a `403` response.
A request without a valid credential gets a `401` response.

{:.warning}
> If budget status is enabled and a caller can't resolve to a principal, for example because an AI Auth Strategy on the gateway doesn't have principals turned on, {{site.konnect_short_name}} shows the gateway's data plane nodes as **Compatible with limitations**.
> The issue names the {{site.ai_gateway}} settings and the reason. Model requests still work.
> To fix the issue, enable principals in the AI Auth Strategy, or disable budget status.

The budget status path uses the AI Auth Strategies of every AI Model on the gateway, so a developer uses the same credential as for model requests.

## Paths that clients call

Budget status uses two paths:

{% table %}
columns:

  - { title: Path, key: path }
  - { title: Description, key: description }

rows:

  - { path: "`GET /.well-known/budget-status`", description: "The discovery path. It returns a `307` redirect to `/v1/account/budgets`, and needs no credential. A client that knows only the gateway URL starts here." }
  - { path: "`GET /v1/account/budgets`", description: "Returns the budget status of the caller. It needs a credential." }

{% endtable %}

Both paths accept only `GET`.
The paths are at the root of the gateway host, not under an AI Model path.

Example request:

```http
GET /v1/account/budgets HTTP/1.1
Host: ai-gateway.example.com
Authorization: Bearer <credential>
Accept: application/budget-status+json
```

## Budget status response

The response has the `application/budget-status+json` media type.
It lists the budgets that apply to every request of the caller: organization-wide budgets, budgets that match the caller's groups or teams, and the caller's own allocations.
A caller with no budget gets `200` with an empty `budgets` list.

```json
{
  "as_of": "2026-12-11T07:41:02Z",
  "age_seconds": 4,
  "principal": { "id": "5f0c9a6e-2c1b-4f7e-9d2a-1b3c4d5e6f70" },
  "currency": "USD",
  "budgets": [
    {
      "id": "8d3f1c2a-6b7e-4a9d-8c1f-2e3d4c5b6a70",
      "label": "Engineering monthly",
      "scope": "custom",
      "scope_id": "8d3f1c2a-6b7e-4a9d-8c1f-2e3d4c5b6a70",
      "enforcement": "soft",
      "window": {
        "kind": "calendar",
        "period": "P1M",
        "starts_at": "2026-12-01T00:00:00Z",
        "resets_at": "2027-01-01T00:00:00Z",
        "resets_in_seconds": 1786978,
        "time_zone": "UTC"
      },
      "limit":     { "amount_micros": "500000000", "currency": "USD" },
      "consumed":  { "amount_micros": "125400000", "currency": "USD" },
      "remaining": { "amount_micros": "374600000", "currency": "USD" },
      "basis": "estimated",
      "status": "ok"
    }
  ]
}
```

The following table describes each field in the budget status response.

{% table %}
columns:

  - { title: Field, key: field }
  - { title: Description, key: description }

rows:

  - { field: "`as_of`", description: "When {{site.ai_cost_management}} computed the figures." }
  - { field: "`age_seconds`", description: "How old the figures were when {{site.ai_cost_management}} returned them." }
  - { field: "`principal.id`", description: "The ID of the caller's principal." }
  - { field: "`currency`", description: "The currency of every amount. Always `USD`." }
  - { field: "`budgets[].id`", description: "A stable ID for the budget, or for one allocation of a budget." }
  - { field: "`budgets[].label`", description: "The budget name." }
  - { field: "`budgets[].scope`, `budgets[].scope_id`", description: "What the budget applies to: `organization`, `custom`, or the field of a per-member allocation, such as `group`." }
  - { field: "`budgets[].enforcement`", description: "`hard` if {{site.ai_gateway}} blocks requests over the limit, `soft` if it only records them." }
  - { field: "`budgets[].window`", description: "The budget window: its period, start, reset time, seconds to reset, and time zone." }
  - { field: "`budgets[].limit`, `consumed`, `remaining`", description: "Amounts in millionths of the currency, as strings. `\"125400000\"` is 125.40 USD." }
  - { field: "`budgets[].basis`", description: "Always `estimated`. `consumed` counts only priced usage that {{site.ai_cost_management}} has stored." }
  - { field: "`budgets[].status`", description: "`exhausted` when `remaining` is zero or less, `ok` otherwise." }

{% endtable %}

### Budgets for some requests only

By default, the response leaves out budgets that cover only some requests, such as a budget for one model.
To get them too, send `Prefer: budget-filters`.
Each of these budgets then has a `request_filters` member that says which requests it covers, and the response has the `Preference-Applied: budget-filters` header.

### Response headers

{% table %}
columns:

  - { title: Header, key: header }
  - { title: Description, key: description }

rows:

  - { header: "`Age`", description: "How many seconds the data plane has held the answer. Each data plane keeps an answer for 60 seconds, so a client gets new figures at most once a minute." }
  - { header: "`Cache-Control`", description: "`private, no-store`, because the answer belongs to one credential." }
  - { header: "`Vary`", description: "`Accept, Prefer`" }

{% endtable %}

## Limitations

* Budget status works only with {{site.konnect_short_name}} data planes.
* {{site.ai_cost_management}} limits budget status reads to 600 requests per minute for each organization.
* A configuration change clears the data plane's cached answers.
