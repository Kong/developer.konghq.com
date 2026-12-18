---
title: "Budgets in {{site.ai_cost_management}}"
content_type: reference
layout: reference_with_schema

products:
  - ai-cost-management
  - ai-gateway

min_version:
  ai-gateway: '2.3'

works_on:
  - konnect

tools:
  - konnect-api

breadcrumbs:
  - /ai-management/
  - /ai-cost-management/

tags:
  - ai
  - governance
  - cost-management

description: "Reference for budgets in {{site.ai_cost_management}}. Covers the usage a budget tracks, how its limit and budget window work, how a budget can block requests at its limit, how overrides raise the limit for some users, and how notification rules and channels alert you as spend grows."

schema:
  api: konnect/ai-cost-management
  path: /schemas/AICostLimitBudgetInput

api_specs:
  - konnect/ai-cost-management

related_resources:
  - text: Analytics and debugging in {{site.ai_cost_management}}
    url: /ai-cost-management/analytics-and-debugging/
  - text: Attribution in {{site.ai_cost_management}}
    url: /ai-cost-management/attribution/
  - text: Notification channels in {{site.ai_cost_management}}
    url: /ai-cost-management/notification-channels/
  - text: Org chart in {{site.ai_cost_management}}
    url: /ai-cost-management/org-chart/
  - text: Price catalog and overrides
    url: /ai-cost-management/price-catalog/
  - text: Set up a budget with email alerts
    url: /ai-cost-management/set-up-a-budget-with-email-alerts/
  - text: Set up a budget with Slack alerts
    url: /ai-cost-management/set-up-a-budget-with-slack-alerts/
  - text: Block AI requests at a budget limit
    url: /ai-cost-management/block-requests-at-a-budget-limit/

faqs:
  - q: Why doesn't a user or group appear in the list when I create a budget?
    a: |
      The lists depend on your role:
      * If you're an Org Admin, the lists show the users, groups, and teams in {{site.identity}}, and your AI Consumers and AI Consumer Groups, whether or not they have AI usage. Type a name to find one that isn't listed.
      * If you're a Team Manager, the lists show the groups and teams you manage and the people in your teams, including people in the teams that report to yours.

      Users and groups from OpenID Connect (OIDC) tokens appear only after {{site.ai_gateway}} records usage for them.

      You can also set a spend limit from the details page of the [user](/ai-access-management/concepts/#users) or [group](/ai-access-management/concepts/#groups).
---

## What is a budget?

A budget in {{site.ai_cost_management}} tracks AI spend against a limit and sends alerts as spend approaches it.
If a team's AI usage can run past what your organization planned to spend, budgets give you an early signal while there's still time to react.

By default, a budget only observes spend and sends alerts, so requests continue after spend reaches the limit.
A budget can also [block requests at the limit](#block-requests-at-the-limit) on the {{site.ai_gateway}} instances where blocking is enabled.

You can send budget alerts to [notification channels](/ai-cost-management/notification-channels/).

## Use cases for budgets

Common use cases for budgets:

<!--vale off-->
{% table %}
columns:
  - title: Use case
    key: use_case
  - title: Description
    key: description
rows:
  - use_case: Cap total AI spend
    description: |
      Set one limit on all AI usage in your organization with an organization-wide budget, so you know when overall spend nears a planned amount.
  - use_case: Share one allowance across groups
    description: |
      Give several groups a combined limit with a pooled budget, so their spend counts against the same allowance.
  - use_case: Give every group or user the same cap
    description: |
      Split the limit by a field, so every group, user, provider, or model gets its own limit from a single budget.
  - use_case: Watch one provider or model
    description: |
      Scope a budget to a provider or model with a filter, so you see when spend on a costly model grows.
  - use_case: Get an early warning
    description: |
      Add notification thresholds below the limit, like 50 and 80 percent, to alert people while there's time to react. A threshold above 100 percent alerts on spend beyond the limit. 
  - use_case: Stop spend at the limit
    description: |
      Set a budget to block requests, so {{site.ai_gateway}} refuses the requests it covers once spend reaches the limit.
  - use_case: Increase the limit for a period of time
    description: |
      Add an [override](#budget-overrides) so a user, group, or team that reached the limit can keep working until the end of the period or a date you choose.
{% endtable %}
<!--vale on-->

To create a provider budget that sends early warnings to a channel, follow one of these guides:
* [Set up a budget with email alerts](/ai-cost-management/set-up-a-budget-with-email-alerts/)
* [Set up a budget with Slack alerts](/ai-cost-management/set-up-a-budget-with-slack-alerts/)

## How budgets work

A budget goes through the following steps from request to alert:
1. {{site.ai_gateway}} records each AI request that passes through it, with its cost, as usage.
1. {{site.ai_cost_management}} matches that usage against the scope of each budget.
1. Matching usage counts toward the budget's spend in the current budget window.
1. When spend reaches a threshold in the budget's notification rule, {{site.ai_cost_management}} sends an alert to the rule's [notification channels](/ai-cost-management/notification-channels/) and records a notification event.
1. When the budget window ends, a new window starts and spend begins again at zero.

<!--vale off-->
{% mermaid %}
sequenceDiagram
  autonumber
  participant GW as {{site.ai_gateway}}
  participant ACM as {{site.ai_cost_management}}
  participant CH as Notification channels

  GW->>ACM: Report cost of each AI request as usage
  ACM->>ACM: Match usage against the scope of each budget
  ACM->>ACM: Add the cost to the spend in the current budget window
  alt If spend reaches a threshold <br>in the notification rule
    ACM->>CH: Send an alert
    ACM->>ACM: Record a notification event
  end
{% endmermaid %}
_Figure 1: Diagram showing how a budget tracks spend and sends alerts._
<!--vale on-->

A request can match several budgets.
The request counts toward every budget it matches, and {{site.ai_cost_management}} evaluates each budget on its own.

For example, you have two budgets:
* An organization-wide budget with a $100 limit
* A second budget for OpenAI usage with a $50 limit

An OpenAI request counts toward both budgets, and the OpenAI budget sends alerts at its own thresholds, based on OpenAI spend alone.

## Budget scope

The scope of a budget selects which AI requests count toward its spend limit.

A scope has filters, and it can split the budget into one limit per value of a field.
Filters narrow a budget to the usage you want it to cover.
Each filter compares a [usage field](#schema-aicost-limit-budget-input-scope-filters-aicost-budget-scope-predicate-input-aicost-budget-scope-value-predicate-input-field) (for example, a provider, model, or tag) with a value.
Usage counts toward the budget only when it matches all of the filters.

A budget with no filters counts all usage in your organization.

To limit a team or a person, filter on the `team` or `subject` field with a reference such as `principal/UUID`.
You can also set a monthly limit on a team or person from the [org chart](/ai-cost-management/org-chart/#set-a-spend-limit-on-a-team-or-user).

### Filter operators and groups

A filter uses an operator like `eq`, `neq`, `in`, `contains`, or `exists` to compare a field with a value.
The [subject, group, and team fields](#schema-aicost-limit-budget-input-scope-filters-aicost-budget-scope-predicate-input-aicost-budget-scope-value-predicate-input-field) don't accept `contains` or `ocontains`.

A filter group combines several filters with `and` or `or`, and a group can contain further groups.
A scope allows at most 15 conditions in total, nested at most 4 groups deep.

### Model filters

The `model` field holds the [model that {{site.ai_gateway}} routed the request to](/ai-cost-management/analytics-and-debugging/#routed-and-served-models), which can differ from the served model that the provider reports.
In a model filter, use the model name set on the target, for example `gpt-4o-mini` instead of `gpt-4o-mini-2024-07-18`.

Before {{site.ai_cost_management}} stored the routed model, `model` held the served model.
If you created a budget with a model filter or an individual limit split by model before then, check the following:

* **`eq` and `in` filters**: A filter on a served model name doesn't match newer usage whose routed model has another name.
  Use `in` with both names to count older and newer usage.
* **`neq` and `nin` filters**: A filter that excludes a served model name doesn't exclude newer usage whose routed model has another name.
  Use `nin` with both names.
* **`contains` and `ocontains` filters**: A filter on part of a served model name, such as its date, doesn't match a routed model name that leaves that part out.
  Filter on a part that both names share.
* **Individual limits split by model**: In the budget window when {{site.ai_cost_management}} started storing the routed model, one model can have two derived budgets, one for each name.
  The model's spend for that window is split between the two, and each has its own limit.

### Pooled and individual limits

Budgets can apply their spend limits in one of the following ways:

<!--vale off-->
{% table %}
columns:
  - title: Limit type
    key: limit_type
  - title: Description
    key: description
  - title: When to use
    key: when_to_use
rows:
  - limit_type: "Pooled limit"
    description: |
      In a pooled limit, one limit applies to all the usage in scope.
      A budget pools its usage by default.
      <br><br>
      A pooled limit can cover the usage that matches a set of filters, or all usage in your organization.
    when_to_use: |
      Choose a pooled limit when the usage in scope shares one allowance, like a team with a single monthly allowance.
  - limit_type: "Individual limit"
    description: |
      With an individual limit, you choose a field to split the budget by, and every value of that field gets its own limit.
      Each value gets a derived budget with the same limit.
      Usage with no value for that field doesn't count toward any derived budget.
      One budget covers all of its values, so you don't create a budget for each one.
    when_to_use: |
      Choose an individual limit when every value needs the same cap, like every user or every model.
{% endtable %}
<!--vale on-->

Either limit works with any scope, including a scope with no filters, which covers all usage in your organization.
For example, a pooled limit on an empty scope is one limit for your whole organization, and an individual limit on an empty scope gives every user, provider, or model the same cap.

## Limit and budget window

The limit sets the spend a budget allows in one budget window.
Set the limit as an amount in US dollars, for example `500` or `0.2`.

{:.info}
> `USD` is the only supported currency.

The size of a budget window is fixed.
Consecutive windows have the same length and align to an anchor.
* The [interval](#schema-aicost-limit-budget-input-window-interval) sets the length of each window, like one month or one day.

   The interval is an ISO 8601 duration from one second to 100 years, like `P1M` or `P1D`.

* The [anchor](#schema-aicost-limit-budget-input-window-anchored-at) sets a time when a window starts, in a specific time zone.

   The anchor is a date-time with a UTC offset and an IANA time zone in brackets, like `2026-01-01T00:00:00+00:00[UTC]`, in a year from 1970 to 2200.

Windows start a whole number of intervals before or after the anchor, in the local time of the anchor's time zone.
Calendar units like months therefore stay aligned to the calendar.
A window that would start on a day its month doesn't have, like the 31st, starts on the last day of that month.

## Block requests at the limit

When spend reaches the limit, a budget does one of the following:

* **Observe only** (`posture: advisory`): {{site.ai_cost_management}} records the spend, and requests continue. This is the default.
* **Block requests** (`posture: enforce`): Each {{site.ai_gateway}} with blocking enabled refuses the requests that the budget covers until the budget window ends or you lift the block.

### Enable blocking for a gateway

A budget blocks requests only on the {{site.ai_gateway}} instances where an administrator has enabled blocking.
Enable blocking on at least one gateway before you create a blocking budget. Until then, a request that sets `posture: enforce` fails with a `400` error.

Before you enable blocking for a gateway, make sure you have the following:
* The [Org Admin](/ai-management/roles-and-permissions/#roles) role, which gives access to **Attribution**.
* The AI Gateways Admin role on the gateway, because enabling blocking installs the attribution plugin on the gateway with your permissions.
* Data planes that run {{site.ai_gateway}} 2.4 or later with [`KONG_CUSTOM_PLUGIN_STREAMING_ENABLED=on`](/gateway/configuration/#custom-plugin-streaming-enabled).
  If the gateway doesn't have blocking yet and a data plane reports streaming off, or doesn't report the setting, enabling blocking fails, and the error names the data plane.

{% navtabs "enable-blocking" %}
{% navtab "Konnect UI" %}

To enable blocking for a gateway:
1. In the {{site.konnect_short_name}} sidebar, click **Cost Management**.
1. In the Cost Management sidebar, click **Attribution**.
1. Click the **Gateways** tab.
1. In the row of the gateway, enable **Budget blocking**.
1. Click **Turn on blocking**.

To disable blocking for a gateway, disable **Budget blocking** in the gateway's row, then click **Turn off blocking**.

{% endnavtab %}
{% navtab "Konnect API" %}

To enable blocking for a gateway, send a `PUT` request without a body to the [`/v1/ai-cost-management/ai-gateways/{gatewayId}/enforcement-plugin` endpoint](/api/konnect/ai-cost-management/v1/#/operations/upsert-cost-enforcement-plugin).
Replace `GATEWAY_ID` with the ID of the {{site.ai_gateway}}:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/ai-gateways/$GATEWAY_ID/enforcement-plugin
status_code: 201
method: PUT
headers:
  - 'Accept: application/json, application/problem+json'
{% endkonnect_api_request %}
<!--vale on-->

The request returns `201` the first time, and `200` when blocking is already enabled.
Repeat the request to update the plugin to its latest version, or to finish an installation that failed partway.

To disable blocking for a gateway, send a `DELETE` request to the [same endpoint](/api/konnect/ai-cost-management/v1/#/operations/delete-cost-enforcement-plugin):

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/ai-gateways/$GATEWAY_ID/enforcement-plugin
status_code: 204
method: DELETE
headers:
  - 'Accept: application/json, application/problem+json'
{% endkonnect_api_request %}
<!--vale on-->

{% endnavtab %}
{% endnavtabs %}

When you enable blocking, {{site.ai_cost_management}} also installs the [attribution plugin](/ai-cost-management/attribution/) on the gateway if it doesn't have it, or updates the plugin if its version is older.
Blocking reads each request's tags from that plugin.
From then on, the gateway's usage includes the OIDC groups of each request's bearer token, so budgets scoped by those groups start counting that gateway's usage.

Disabling blocking lifts every block on that gateway at once, and leaves the attribution plugin installed.

To check whether {{site.konnect_short_name}} holds the current blocking rules for a gateway, look at the badge next to **Budget blocking** in the gateway's row, or [get the gateway's enforcement plugin](/api/konnect/ai-cost-management/v1/#/operations/get-cost-enforcement-plugin) and read its `sync_status`:
* `in_sync`: The gateway's configuration in {{site.konnect_short_name}} holds the current rules.
* `pending`: The gateway's configuration holds earlier rules, and the next update brings the current ones.
* `failing`: The last update failed, and `last_error` says why. The gateway doesn't get new rules until an update succeeds.

The status describes the configuration in {{site.konnect_short_name}}, not each data plane.
A data plane applies the rules after it receives the configuration, and a data plane earlier than {{site.ai_gateway}} 2.4 lets every request through even when the status is `in_sync`.

To list every gateway with blocking enabled, use the [`/v1/ai-cost-management/enforcement-plugins` endpoint](/api/konnect/ai-cost-management/v1/#/operations/list-cost-enforcement-plugins).

### Create a blocking budget

To create a budget that blocks requests in the {{site.konnect_short_name}} UI, add a **Block requests** action in the **Budget actions** section when you [set up a budget](#set-up-a-budget).

To create a blocking budget with the API, set `posture` to `enforce`.
For a complete walkthrough, see [Block AI requests at a budget limit](/ai-cost-management/block-requests-at-a-budget-limit/).
The following budget gives every user their own limit of 50 US dollars each calendar month, and blocks each user's requests once they reach it:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  name: per-user-monthly-cap
  effect: limit
  posture: enforce
  scope:
    filters: []
    each: subject
  limit:
    currency: USD
    value: "50"
  window:
    type: fixed
    interval: P1M
    anchored_at: "2026-01-01T00:00:00+00:00[UTC]"
{% endkonnect_api_request %}
<!--vale on-->

A blocking budget's window can be at most 12 months.

To check whether a blocking budget can block requests, [get the budget](/api/konnect/ai-cost-management/v1/#/operations/get-cost-budget) and read its `enforcement.state`:
* `armed`: The budget blocks nothing yet. It starts blocking when spend reaches the limit.
* `blocking`: The budget has reached its limit, or with `each`, at least one caller has reached theirs. Gateways with blocking enabled refuse the requests that the limit covers.
* `not_enforced`: The budget can't block any request, and `enforcement.reason` says why:
  * `no_gateway`: No gateway has blocking enabled.
  * `scope_not_evaluable`: Gateways can't read the scope fields in `enforcement.unread_fields` on any request, or the window is longer than 12 months.
  * `rule_limit`: The budget has reached its limit, but the gateway's blocking rules have no room left for it.
  * `delivery_failed`: At least one gateway with blocking enabled isn't getting the current rules, so it lets through requests that the budget would block. [Check the gateway's status](#enable-blocking-for-a-gateway).
* `off`: The budget is set to observe only.

### Blocked requests

If a request is in the scope of a blocking budget that has reached its limit, {{site.ai_gateway}} rejects the request.
The request never reaches the model provider.
The response has a `429` status code and a `Retry-After: 60` header.
The following example is the body of the response, a problem document that names the budget:

```json
{
  "type": "https://iana.org/assignments/http-problem-types#quota-exceeded",
  "title": "Request cannot be satisfied as assigned quota has been exceeded",
  "status": 429,
  "detail": "A budget that covers this request has reached its limit.",
  "violated-policies": ["0198c5b6-b000-7000-8000-000000000201"]
}
```
{:.no-copy-code}

{{site.ai_cost_management}} recomputes blocks every 60 seconds, and {{site.konnect_short_name}} then delivers the blocking rule to the gateway data plane.
So after the budget reaches its limit, or after you create a blocking budget that's already over its limit, a block can take a minute or more to start.
Until then, the gateway lets requests through, and their spend counts toward the budget.

AI Policies that run earlier in the request, like the [AI Semantic Cache Policy](/ai-gateway/policies/ai-semantic-cache/) or a guardrail that calls a model, run on a blocked request too, and any model calls they make cost money.

### Which requests a budget can block

{{site.ai_gateway}} blocks a request only when the request matches the budget's scope.
To match the scope, {{site.ai_gateway}} reads the following values from each request:

<!--vale off-->
{% table %}
columns:
  - title: Field
    key: field
  - title: Value read from the request
    key: reads
rows:
  - field: "`subject`, `subject_type`, `subject_id`"
    reads: "The {{site.identity}} principal. If there's no principal, the [AI Consumer](/ai-gateway/entities/ai-consumer/). If there's no AI Consumer, the OIDC subject."
  - field: "`team`"
    reads: The principal's teams.
  - field: "`group`"
    reads: "The principal's groups, the AI Consumer's [AI Consumer Groups](/ai-gateway/entities/ai-consumer-group/), and the OIDC groups in the bearer token."
  - field: "`tags.KEY`"
    reads: "The tags that the [attribution plugin](/ai-cost-management/attribution/#tags-and-headers) builds from the request headers, the bearer token claims, and the operator tags."
  - field: "`model`, `provider`, `request_mode`"
    reads: "The model, provider, and request mode of the target. Only on model calls."
  - field: "`cost_center`"
    reads: None. A filter on cost center never blocks requests.
{% endtable %}
<!--vale on-->

Keep the following rules in mind when you scope a blocking budget:
* To make sure callers can't avoid the limit, scope the budget by subject, group, or team.
* A tag from a request header depends on what the caller sends. A budget scoped by that tag blocks only the callers that send the header.
* A budget with an individual limit split by cost center never blocks requests.
* If the scope uses a field that {{site.ai_gateway}} can't read on every request, the budget blocks only part of the usage it counts. The budget lists that field in [`enforcement.unread_fields`](/api/konnect/ai-cost-management/v1/#/operations/get-cost-budget).
* An organization-wide blocking budget that reaches its limit blocks every caller, including unauthenticated callers.

### Multiple blocking budgets

When several blocking budgets cover a request, the request must pass each of them.
A budget that reaches its limit blocks the requests it covers, regardless of what the other budgets allow.

To temporarily increase the budget limit of some users, add an [override](#budget-overrides) to that budget.
To keep some usage out of a budget, exclude it in the budget's [scope](#budget-scope), for example with the `nin` operator.
The budget's balance and alerts then omit that usage.

### See who's blocked

To see the users and tags that budgets block:
1. In the {{site.konnect_short_name}} sidebar, click **Policies**.
1. In the Policies sidebar, click **Cost**.

The **Enforcements** table lists one row for each block, with the following information:
* **Scope**: The user or tag value that's blocked, and the models the block applies to.
* **Enforced by**: The budget that sets the block.
* **Why**: The limit that was reached.
* **Lifts**: When the block lifts, at the end of the budget window.

To download the list, click **Export**.

To list the blocks with the API, send a `GET` request to the [`/v1/ai-cost-management/budget-blocks` endpoint](/api/konnect/ai-cost-management/v1/#/operations/list-cost-budget-blocks).
Each item names a blocking budget that has reached its limit, with filters that select the usage it blocks.

### Lift a block

A block lifts on the data plane as soon as the budget window ends.
To lift a block earlier, do one of the following:
* Raise the budget's limit.
* Set the budget back to observe only, with `posture` set to `advisory`.
* Delete the budget.
* Add an [override](#budget-overrides) that raises or removes the limit for the blocked requests.
* Disable blocking for the gateway.

Disabling blocking lifts every block on that gateway at once.
The other changes take effect after the next recomputation and configuration delivery, usually within a minute or two.

### When blocking fails

A failure lets requests through, or keeps the blocking rules that a gateway already has:
* A gateway that can't run the blocking rules, like a gateway earlier than version 2.4, lets every request through.
* If someone removes or disables the attribution plugin's policy, budgets scoped by a tag or an OIDC group stop blocking on that gateway until the plugin is back.
* If {{site.ai_cost_management}} stops recomputing blocks, existing blocks stay until each budget window ends. Raising a limit or adding an override doesn't lift them until then, but disabling blocking does.

If blocking fails on a gateway, the **Gateways** tab shows **Failing** in the gateway's row, with the reason and how to fix it.
With the API, the gateway's [enforcement plugin](/api/konnect/ai-cost-management/v1/#/operations/get-cost-enforcement-plugin) has `sync_status` set to `failing`, and `last_error` says why.
While a gateway is failing, budgets set to block requests report the `not_enforced` state with the reason `delivery_failed`, unless an earlier reason applies.

## Budget overrides

A budget override raises a budget's limit for some or all of its usage, for a period you choose.
When a user reaches their limit and asks for more, an Org Admin or Team Manager can add an override for that user instead of changing the limit for everyone.

An override changes only the budget it belongs to.
The budget keeps counting the same spend, and every other budget that covers the request keeps its own limit.
Overrides work on both kinds of budget: a budget that only tracks spend and sends alerts (`posture: advisory`), and a budget that [blocks requests](#block-requests-at-the-limit) at its limit (`posture: enforce`).

### Override types

Each override changes the limit in one of the following ways:

<!--vale off-->
{% table %}
columns:
  - title: Type
    key: type
  - title: Description
    key: description
  - title: Use case
    key: use_case
rows:
  - type: "**Add to the limit** (`add`)"
    description: |
      Adds an amount to the budget's limit.
      The amount applies in each budget window that the override covers, and any unused amount doesn't carry over to the next window.
      If you change the budget's limit later, the amount is added to the new limit.
    use_case: Give someone a one-time increase, like an extra $100 for the rest of the month.
  - type: "**Raise the limit to** (`set`)"
    description: |
      Sets a fixed limit.
      The fixed limit applies only while it's higher than the budget's limit.
    use_case: Give a user or group a higher tier that they keep, like $1,000 a month for a support team.
  - type: "**Unlimited** (`unlimited`)"
    description: |
      Removes the limit for the requests that the override covers.
      Their spend still counts toward the budget.
    use_case: Keep someone working through an incident.
{% endtable %}
<!--vale on-->


When several overrides cover a request, an **Unlimited** override removes the limit.
Otherwise, the limit is the highest of the budget's limit and any **Raise the limit to** values, plus all **Add to the limit** amounts.
For example, a budget with a $400 limit and two overrides, one that raises the limit to $1,000 and one that adds $100, has a limit of $1,100 for the requests that both overrides cover.

When an override raises the limit that alerts use, {{site.ai_cost_management}} checks the budget's [notification rule](#notification-rules) against the new limit immediately.

An override never lowers a limit.
To give a user a lower limit, create a separate blocking budget scoped to that user.

### Override scope

An override covers one of the following:
* Everyone in the budget
* Specific users
* Specific groups
* Specific teams

The override covers only requests that the budget already counts.

On a budget with an individual limit, an override for a user changes the limit of that user only.
On a budget with a pooled limit, an override for one user compares that user's higher limit with the spend of the whole pool.
For example, if a pool with a $400 limit has spent $490, a $100 addition for one user gives that user a $500 limit, so that user can spend $10 more.
The user's spend also counts toward the pool.

Alerts use the raised limit when the override covers everyone in the budget, or the user, group, or team that the budget splits its limit by.
For example, on a budget with a limit for each user, an override for a group raises the limit of each member for blocking, but alerts for those members still use the budget's limit.

### Override period

An override starts now or at a date and time that you choose.
It ends at the end of the current budget window, at a date and time that you choose, or when you end it.

On a blocking budget, a change to an override reaches the gateways after the next recomputation, usually within a minute or two.
A blocked user can then send requests again, unless another budget blocks them.

### Add an override

{% navtabs "add-override" %}
{% navtab "Konnect UI" %}

To give everyone in a budget $100 more for the rest of the budget window:
1. In the {{site.konnect_short_name}} sidebar, click **Cost Management**.
1. In the Cost Management sidebar, click **Budgets**.
1. Click the budget you want to add an override to.
1. In the **Overrides** section, click **Add override**.
1. From the **Scope** dropdown menu, select "Everyone in this budget".
1. From the **Temporary spend limit** dropdown menu, select "Add to the limit".
1. In the **Amount to add** field, enter `100`.
1. From the **Override start** dropdown menu, select "Now".
1. From the **Override end** dropdown menu, select "End of the period".
1. In the **Reason** field, enter `Launch week load testing`.
1. Click **Add override**.

The [Action Log](#action-log) records the reason and your name.

If a user is blocked, you can also click the actions menu in the user's row of the **Entity consumption** table, then click **Unblock**.
The **Unblock with an override** form opens with the user already selected.

{% endnavtab %}
{% navtab "Konnect API" %}

To give everyone in a budget $100 more for the rest of the budget window, send a `POST` request to the [`/v1/ai-cost-management/budgets/{budgetId}/overrides` endpoint](/api/konnect/ai-cost-management/v1/#/operations/create-cost-budget-override) with an empty `scope.filters` list.
Replace `BUDGET_ID` with the `id` of the budget:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets/$BUDGET_ID/overrides
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  scope:
    filters: []
  effect: add
  amount:
    value: "100"
    currency: USD
  validity:
    ends_at: "2027-01-01T00:00:00Z"
  reason: Launch week load testing
{% endkonnect_api_request %}
<!--vale on-->

{% endnavtab %}
{% endnavtabs %}

Anyone who can edit a budget can add overrides to it.
Org Admins can add overrides to every budget, Team Managers to their teams' budgets, and Individual Users to the personal budgets they created.
For more information, see [Roles and permissions](/ai-management/roles-and-permissions/#cost-management).

### Manage overrides

The **Overrides** section of a budget lists its active and scheduled overrides.
To also list the overrides that ended or were cancelled, enable **Show past overrides**.
To find the budgets that have an active or scheduled override, look for the **Override** badge in the budget list.

To change an override, click the actions menu in its row, then click one of the following:
* **Edit**: Changes an active or scheduled override.
* **End now**: Stops an active override and keeps its record.
* **View in Action Log**: Shows the history of the override.
* **Delete**: Removes the override and its record.

To list a budget's overrides with the API, use the [`/v1/ai-cost-management/budgets/{budgetId}/overrides` endpoint](/api/konnect/ai-cost-management/v1/#/operations/list-cost-budget-overrides).
To end an override, send a `POST` request to the [`/v1/ai-cost-management/budgets/{budgetId}/overrides/{overrideId}/end` endpoint](/api/konnect/ai-cost-management/v1/#/operations/end-cost-budget-override).
Replace `BUDGET_ID` with the `id` of the budget and `OVERRIDE_ID` with the `id` of the override:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets/$BUDGET_ID/overrides/$OVERRIDE_ID/end
status_code: 200
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  reason: Load testing finished early
{% endkonnect_api_request %}
<!--vale on-->

{:.warning}
> When you change a budget's scope, the field it splits its limit by, or the length of its budget window, all of its overrides end.
> Before it saves the change, the {{site.konnect_short_name}} UI lists the overrides that will end.
> After the change, add new overrides if you still need them.

### Action Log

The Action Log lists who changed a budget's limits, when, and why.
It records the following events:
* Each change to an override, including when a scheduled override starts and when an override expires
* Each budget edit that changes a limit, scope, or budget window
* Each time spend reaches a notification threshold, with the recipients and channels that each alert went to

{{site.ai_cost_management}} keeps each entry for one year.

To see the Action Log, go to **Cost Management** > **Budgets** and click the **Action Log** tab.
To see the values before and after a change, click its entry.
To list the entries with the API, send a `GET` request to the [`/v1/ai-cost-management/budget-events` endpoint](/api/konnect/ai-cost-management/v1/#/operations/list-cost-budget-events).

## Budget balance

The balance of a limit budget shows spend, the amount remaining, and projected spend for one budget window.

By default, the balance covers the current budget window.
To get an earlier budget window, set the `evaluated_at` query parameter to a time within that window.
The balance counts the usage stored when you request it, so a request that finished moments ago can take a short time to appear. 

Each amount in a balance is a `value` and a `currency`, for example `{ "value": "499.9998412", "currency": "USD" }`.

A balance has the following fields:

<!--vale off-->
{% table %}
columns:
  - title: Field
    key: field
  - title: Description
    key: description
rows:
  - field: "`window`"
    description: "The budget window the balance covers, with its `starts_at` and `ends_at` times."
  - field: "`evaluated_at`"
    description: The time the balance is calculated for, which selects the budget window.
  - field: "`limit`"
    description: The limit that `remaining` is measured against.
  - field: "`consumed`"
    description: |
      The spend of all usage in the budget's scope during the budget window.
      For a budget with `each`, this total includes usage that has no value for the `each` field.
  - field: "`remaining`"
    description: The limit minus `consumed`. The value is negative once spend exceeds the limit.
  - field: "`effective`"
    description: |
      The limit that applies once the [overrides](#budget-overrides) that cover all of the budget's spend are combined, and the spend left under it.
      `limit` and `remaining` keep the limit set on the budget.
      The value is `null` when the overrides that apply depend on who made each request, for example an override for one group on a pooled budget.
  - field: "`projected`"
    description: |
      The spend expected by the end of the budget window at the current pace, rounded to the cent. The pace extrapolates `consumed` over the whole window from the share that has elapsed.
      The calculation uses a minimum share of one twentieth of the window.
  - field: "`latest_record_at`"
    description: |
      When the newest usage counted in the balance reached the service. The value is `null` when no usage matches.
  - field: "`derived`"
    description: |
      For a budget with `each`, the balances of the derived budgets with the highest spend, highest first. The `size` query parameter sets how many, up to 100.
  - field: "`derived_truncated`"
    description: "`true` when more derived budgets exist than `derived` lists."
{% endtable %}
<!--vale on-->

To see a budget's balance in the {{site.konnect_short_name}} UI, open the budget from **Cost Management** > **Budgets**.
For a budget with an individual limit, the **Entity consumption** table lists the spend and remaining limit of each user or group.
The table includes users and groups that you selected, even if they don't have any usage yet.

## Notification rules

A notification rule sends alerts as a budget's spend reaches thresholds.
Each limit budget can have one rule.
A rule has thresholds, channels, recipients, and an optional custom message.
The rule sends alerts to [notification channels](/ai-cost-management/notification-channels/), which you create once and list in the rules of any budget.
A rule can list up to 10 channels.
On a budget for a person or a team, the rule can also email the [affected user or their team manager](#recipients).

### Thresholds

A threshold is a share of the limit, set as a whole percent from 1 to 1000.
Spend reaches a threshold when it equals or exceeds that share of the limit.
A threshold above 100 alerts on spend beyond the limit.
A threshold never blocks a request.

A rule holds up to 10 thresholds, and each threshold uses a different percent.
Each threshold triggers an alert at most once per budget window, derived budget, and limit.
When one evaluation finds several thresholds reached, only the highest sends an alert.
The lower thresholds still appear as notification events, with no deliveries.
When you change the limit, or change the window so that the current window starts at a different time, the thresholds can trigger alerts again.
A change to the scope doesn't let a threshold that already sent an alert in the current budget window alert again.

When you create or replace a rule, {{site.ai_cost_management}} evaluates it right away.
A threshold that spend has already reached in the current budget window sends an alert, unless a higher threshold has already sent one.

### Recipients

Recipients are people who a notification rule emails directly, in addition to its channels.
You can select the following recipients:

* **Affected user**: The person whose spend reached the threshold.
* **Team manager**: On a budget for a person, the manager of each team that the person is a direct member of. On a budget for a team, the team's own manager. The rule can also alert up to 10 levels of managers above them.

#### Add recipients to a rule

{% navtabs "add-recipients" %}
{% navtab "Konnect UI" %}

To add recipients, open a new Express budget as in [Set up a budget](#set-up-a-budget), then:

1. In the **Name** field, enter `per-user-budget`.
1. From the **Budget type** dropdown menu, select "Individual cap".
1. From the **Scope** dropdown menu, select "User".
1. From the **User** dropdown menu, select the users that the budget tracks.
1. In the **Spend limit** field, enter `50`.
1. In the **Budget actions** section, from the **Choose an action** dropdown menu, select "Notification".
1. In the **Thresholds** field, enter `80`.
1. From the **Choose recipients or channels** dropdown menu, select "Affected user" and "Team manager".
1. Click the settings icon next to the action.
1. From the **Notify levels above the team manager** dropdown menu, select "1 level above".
1. Click **Create budget**.

This rule emails each user at 80% of their limit, and emails their team manager and the next manager up.

{% endnavtab %}
{% navtab "Konnect API" %}

To add recipients, send a `PUT` request to the [`/v1/ai-cost-management/budgets/{budgetId}/notification-rule` endpoint](/api/konnect/ai-cost-management/v1/#/operations/upsert-cost-notification-rule) with the `recipients` field.
Replace `BUDGET_ID` with the `id` of a budget with `"each": "subject"`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets/$BUDGET_ID/notification-rule
status_code: 201
method: PUT
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  thresholds:
    - percent: 80
    - percent: 100
  channels: []
  recipients:
    subject: true
    team_manager:
      levels: 1
{% endkonnect_api_request %}
<!--vale on-->

This rule emails each user at 80% and 100% of their limit, and emails their team manager and the next manager up.

The `recipients` field has the following settings:

* `subject`: `true` alerts the affected user.
* `team_manager`: `null` doesn't alert the team manager. Set `team_manager.levels` from 0 to 10 to enable alerts for managers.

{% endnavtab %}
{% endnavtabs %}

### Custom message

By default, alerts use a standard template, which includes:
* The budget
* The threshold
* The limit
* The budget window
* The spend, with a link to the budget

To change the wording of an alert on every channel, you can set up a custom message with a subject and a body.
The subject is a single line of 1 to 200 characters.
The body is plain text of 1 to 2000 characters, and a blank line starts a new paragraph.

Both fields can contain placeholders in double curly braces, for example {% raw %}`{{budget.name}}`{% endraw %}.
{{site.ai_cost_management}} replaces each placeholder with the value for that alert. 
Monetary amounts appear in US dollars, for example `$4,125.50`.

The custom message accepts any of the following placeholders:

<!--vale off-->
{% table %}
columns:
  - title: Placeholder
    key: placeholder
  - title: Value
    key: value
rows:
  - placeholder: "`budget.name`"
    value: The budget's name.
  - placeholder: "`budget.url`"
    value: A link to the budget in {{site.konnect_short_name}}.
  - placeholder: "`threshold`"
    value: "The threshold that spend reached, like `80%`."
  - placeholder: "`limit`"
    value: "The limit that spend is measured against. With `each`, the limit of one derived budget."
  - placeholder: "`spend`"
    value: The spend so far in the budget window.
  - placeholder: "`percent`"
    value: "The spend as a share of the limit, like `82.51%`."
  - placeholder: "`remaining`"
    value: "What is left of the limit, never below `$0.00`."
  - placeholder: "`projected`"
    value: The spend expected by the end of the budget window at the current pace, as an amount and a share of the limit.
  - placeholder: "`period`"
    value: The budget window, in the time zone of its anchor.
  - placeholder: "`period.start`"
    value: When the budget window started.
  - placeholder: "`period.end`"
    value: When the budget window ends and the budget resets.
  - placeholder: "`period.remaining`"
    value: "How long is left in the budget window, like `8 days` or `3 hours`."
  - placeholder: "`entity.field`"
    value: "The `each` field as a noun: `group`, `team`, `user` for `subject`, or `env tag` for `tags.env`."
  - placeholder: "`entity.value`"
    value: The value whose derived budget reached the threshold.
{% endtable %}
<!--vale on-->

{:.info}
> **Note**: The `entity.field` and `entity.value` placeholders work only on a budget with `each`.
An unknown placeholder, or an `entity` placeholder on a budget without `each`, is rejected with an error.

#### Example custom message

The following custom message template uses placeholders for a budget that splits its limit by group, and adds the projected spend and a link to the budget:

{% raw %}
```text
Subject: {{entity.value}} is on track to spend {{projected}} this period
Body: The {{entity.field}} {{entity.value}} has used {{spend}} ({{percent}}) of its {{limit}} limit, and is on track to spend {{projected}} by the end of the period. Review the budget: {{budget.url}}
```
{:.wrap}
{% endraw %}

For example, if the group `oidc/finance` in a budget with a monthly limit of $5,000 reaches an 80% threshold after 25 days of a 30-day window, the template produces this alert:

```text
oidc/finance is on track to spend $4,950.60 (99.01%) this period
The group oidc/finance has used $4,125.50 (82.51%) of its $5,000.00 limit, and is on track to spend $4,950.60 (99.01%) by the end of the period. Review the budget: https://cloud.konghq.com/us/ai-manager/cost-management/budget-policies/0198c5b6-d000-7000-8000-000000000001
```
{:.no-copy-code.wrap}

### Notification events

A notification event records each time spend reaches a threshold for a budget.

To see alert history in the {{site.konnect_short_name}} UI, go to **Cost Management** > **Budgets** and click the **Action Log** tab.
To list events or get one by ID with the API, use the [`/v1/ai-cost-management/notification-events` endpoints](/api/konnect/ai-cost-management/v1/#/operations/list-cost-notification-events).

{{site.ai_cost_management}} records an event only after it has stored and evaluated the usage that reached the threshold, so an event can show up some time after the request that caused it.

An event references its budget by `id`.
To get the full budget in each event, add `expand=budget` to the request.

The following sample event, requested with `expand=budget`, shows an 80% threshold reached by a pooled budget, with one delivery to an email channel:

```json
{
  "id": "0198c5b6-d000-7000-8000-000000000101",
  "kind": "threshold",
  "budget": {
    "id": "0198c5b6-d000-7000-8000-000000000001",
    "name": "Model spend",
    "effect": "limit",
    "labels": {},
    "scope": {
      "filters": [
        {
          "field": "provider",
          "op": "eq",
          "value": "openai"
        }
      ],
      "each": null
    },
    "limit": {
      "currency": "USD",
      "value": "5000"
    },
    "window": {
      "type": "fixed",
      "interval": "P1M",
      "anchored_at": "2026-01-01T00:00:00+00:00[UTC]"
    },
    "validity": null,
    "created_by": "0198c5b6-d000-7000-8000-000000000301",
    "created_at": "2026-06-01T09:00:00Z",
    "updated_at": "2026-06-01T09:00:00Z"
  },
  "threshold": {
    "percent": 80
  },
  "value": null,
  "window": {
    "starts_at": "2026-07-01T00:00:00Z",
    "ends_at": "2026-08-01T00:00:00Z"
  },
  "limit": {
    "currency": "USD",
    "value": "5000"
  },
  "consumed": {
    "currency": "USD",
    "value": "4031.4"
  },
  "fired_at": "2026-07-27T14:05:00Z",
  "deliveries": [
    {
      "channel": {
        "id": "0198c5b6-d000-7000-8000-000000000201",
        "name": "budget-alerts-email",
        "type": "email"
      },
      "status": "delivered",
      "error": null,
      "updated_at": "2026-07-27T14:05:02Z"
    }
  ],
  "recipient_deliveries": []
}
```
{:.no-copy-code.collapsible}

The `value` field is `null` because the budget is pooled.
For a budget with `each`, `value` holds the value whose derived budget reached the threshold.
A lower threshold that didn't send an alert has the same shape, with empty `deliveries` and `recipient_deliveries` arrays.

#### Recipient deliveries

The `recipient_deliveries` array lists one delivery for each [recipient](#recipients) that the rule alerts.
The following example shows a delivered alert to the affected user and a failed alert to the team manager:

```json
"recipient_deliveries": [
  {
    "recipient": "subject",
    "status": "delivered",
    "error": null,
    "addresses_published": 1,
    "managers_truncated": false,
    "updated_at": "2026-07-27T14:05:01Z"
  },
  {
    "recipient": "team_manager",
    "status": "failed",
    "error": "no_team_manager",
    "addresses_published": null,
    "managers_truncated": null,
    "updated_at": "2026-07-27T14:05:02Z"
  }
]
```
{:.no-copy-code}

The `no_team_manager` error means that {{site.ai_cost_management}} found no active manager to alert.
For example, the person isn't a direct member of any team that has a manager, or every manager up the [org chart](/ai-cost-management/org-chart/) is inactive.

## See your budgets in {{ site.claude_code }}

When {{site.kong_harnesses}} sets up {{ site.claude_code }} 2.1.341 or later, it adds the Kong mod, a [{{ site.claude_code }} mod](https://code.claude.com/docs/en/plugins/mods/overview) that shows [budgets](/kong-harnesses/budget/) your gateway serves in each session:

* Click the Kong chip in the footer to open the Kong pane, which lists your budgets.
  To close the pane, click the chip again or press Escape at an empty prompt.
* Run `/budget` to print the same list in the conversation.

The mod refreshes the budget numbers at the following times:

* When a session starts
* After each turn
* When you run `/budget`
* When you open the Kong pane

If the gateway refused the budget read or the gateway is unreachable, run [`kong-harnesses doctor`](/kong-harnesses/doctor/) to find the cause.

The mod doesn't load when Anthropic turns installed mods off remotely, or when your organization allows only its own mods.
To see your budgets then, add the [`statusline`](/kong-harnesses/statusline/) command to your status bar.

## Set up a budget

Which budgets you can see and manage depends on your role.
An Individual User can create a personal budget but can't add a notification rule to it.
A Team Manager can set a budget on their teams, and on any person in those teams or in the teams that report to them.
When that person moves to another manager, their budget moves with them.
For what each role can do, see [Roles and permissions](/ai-management/roles-and-permissions/#cost-management).

{% navtabs "set-up-budget" %}
{% navtab "Konnect UI" %}

To create a sample budget:
1. In the {{site.konnect_short_name}} sidebar, click **Cost Management**.
1. In the Cost Management sidebar, click **Budgets**.
1. Click **New budget**.
1. Click **Express** for common presets, or **Advanced** for full customization. We'll use **Express** for this example.
1. In the **Name** field, enter `per-user-monthly-budget`.
1. From the **Budget type** dropdown menu, select "Individual cap".
1. From the **Scope** dropdown menu, select "User".
1. From the **User** dropdown menu, select the users that the budget tracks.
1. In the **Spend limit** field, enter `500`.
1. From the **Resets** dropdown menu, select "Monthly".
1. *(Optional)* In the **Budget actions** section, from the **Choose an action** dropdown menu, select "Notification".
1. *(Optional)* In the **Thresholds** field, enter `80`.
1. *(Optional)* From the **Choose recipients or channels** dropdown menu, select "Affected user" and "Team manager".
1. *(Optional)* To [block requests at the limit](#block-requests-at-the-limit), click **Add action**, then from the new **Choose an action** dropdown menu, select "Block requests".
1. Click **Create budget**.

An Express budget resets at the start of each calendar period in UTC.
To share one limit across all the selected users or groups, select "Pooled cap" from the **Budget type** dropdown menu instead.
When the scope is a group, the **Cap per** dropdown menu sets the field that splits the limit.

To set the scope with filters, add labels, choose a reset anchor and time zone, or customize the alert message, click **Advanced** instead.

To create a notification channel, see [Set up a notification channel](/ai-cost-management/notification-channels/#set-up-a-notification-channel).

{% endnavtab %}
{% navtab "Konnect API" %}

Create the [notification channels](/ai-cost-management/notification-channels/#set-up-a-notification-channel) that should receive alerts before you add a notification rule.

To create a budget, send a `POST` request to the [`/v1/ai-cost-management/budgets` endpoint](/api/konnect/ai-cost-management/v1/#/operations/create-cost-budget). 
This budget gives every user their own limit of 500 US dollars for each calendar month in UTC:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  name: per-user-monthly-budget
  effect: limit
  scope:
    filters: []
    each: subject
  limit:
    currency: USD
    value: "500"
  window:
    type: fixed
    interval: P1M
    anchored_at: "2026-01-01T00:00:00+00:00[UTC]"
{% endkonnect_api_request %}
<!--vale on-->

This budget observes spend only.
To block requests at the limit, add `posture: enforce` to the request.
See [Create a blocking budget](#create-a-blocking-budget).

To alert a channel as spend grows, send a `PUT` request to the [`/v1/ai-cost-management/budgets/{budgetId}/notification-rule` endpoint](/api/konnect/ai-cost-management/v1/#/operations/upsert-cost-notification-rule). 
Replace `BUDGET_ID` with the `id` of the budget and `CHANNEL_ID` with the `id` of the channel, both from the create responses:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets/$BUDGET_ID/notification-rule
status_code: 201
method: PUT
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  thresholds:
    - percent: 50
    - percent: 80
    - percent: 100
  channels:
    - id: $CHANNEL_ID
{% endkonnect_api_request %}
<!--vale on-->

To use a [custom message](#custom-message) in the alerts, add `message` to the same request.
The `PUT` request replaces the whole rule, so include the thresholds and channels again:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets/$BUDGET_ID/notification-rule
status_code: 200
method: PUT
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  thresholds:
    - percent: 50
    - percent: 80
    - percent: 100
  channels:
    - id: $CHANNEL_ID
  message:
    subject: '{% raw %}Budget {{budget.name}} reached {{threshold}}{% endraw %}'
    body: '{% raw %}Spend is {{spend}} ({{percent}}), with {{period.remaining}} left in the period. See {{budget.url}}.{% endraw %}'
{% endkonnect_api_request %}
<!--vale on-->

To change a budget, send a `PUT` request to the [`/v1/ai-cost-management/budgets/{budgetId}` endpoint](/api/konnect/ai-cost-management/v1/#/operations/upsert-cost-budget).
The request replaces a budget's `name`, `labels`, `scope`, `limit`, `window`, and `posture`.
A changed `scope`, `limit`, or `window` applies to the whole current budget window.

The request carries the full budget.
If you omit `labels` or `posture`, the field resets to its default, so a blocking budget goes back to observe only.

{% endnavtab %}
{% endnavtabs %}

## Limitations

* {{site.ai_gateway}} can't read a request's cost center, so a budget scoped only by cost center can't block requests.
* Budget windows are fixed and aligned to an anchor.
* Limits use USD.
* A budget can have at most 100 active and scheduled overrides, which together name at most 300 users, groups, or teams.
* An override applies to users, groups, or teams. To give a model, provider, or tag its own limit, create a separate budget for it.

## Schema

{% entity_schema %}
