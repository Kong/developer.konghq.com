---
title: "Notification channels in {{site.ai_cost_management}}"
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

description: "Reference for notification channels in {{site.ai_cost_management}}. Covers the email, Slack, and webhook channel types, how to create and test a channel, and how budget alerts reach it."

schema:
  api: konnect/ai-cost-management
  path: /schemas/AICostNotificationChannel

api_specs:
  - konnect/ai-cost-management
  - konnect/notification-hub

related_resources:
  - text: Budgets in {{site.ai_cost_management}}
    url: /ai-cost-management/budgets/
  - text: Set up a budget with email alerts
    url: /ai-cost-management/set-up-a-budget-with-email-alerts/
  - text: Set up a budget with Slack alerts
    url: /ai-cost-management/set-up-a-budget-with-slack-alerts/
  - text: Configure organization webhooks in {{site.konnect_short_name}}
    url: /how-to/configure-konnect-notification-webhooks/
  - text: Notifications in {{site.konnect_short_name}}
    url: /konnect-platform/notification-hub/
---

## What is a notification channel?

A notification channel is a destination for budget alerts in {{site.ai_cost_management}}.
Use channels to send each budget's alerts where the right people will see them, for example an email list for finance and a Slack channel for the team that owns the budget.
Use a webhook channel to send alerts to your own endpoint.

You only need to create a channel once, then list it in the notification rule of any [budget](/ai-cost-management/budgets/).

One channel can serve many budgets, and a rule can list up to 10 channels.
A channel has a name of 1 to 100 characters and optional labels.
Several channels can share a name.

On a budget for a person or a team, a notification rule can also [email the affected user or their team manager](/ai-cost-management/budgets/#recipients) without a channel.

## Channel types

{{site.ai_cost_management}} supports the following channel types:

* **Email**: {{site.ai_cost_management}} sends one message to each recipient address. A channel holds 1 to 10 addresses. Each address can appear only once, ignoring case.
* **Slack**: {{site.ai_cost_management}} posts the message to the Slack incoming webhook URL, which you create in your own Slack workspace. The channel accepts only Slack incoming webhook URLs.
* **Webhook**: The {{site.konnect_short_name}} [Notification Hub](/konnect-platform/notification-hub/) sends a signed HTTP request with the alert data to a destination that you set up. For example, your endpoint can open a ticket or post a Microsoft Teams message. See [Webhook channels](#webhook-channels).

{:.warning}
> **Warning**: Email channels don't accept some valid addresses. Addresses with a quoted local part, IP address literals, and internationalized domain names are rejected.

When you read a Slack channel back, the API replaces the secret token at the end of the webhook URL with `…`.
When you replace a Slack channel, you can omit `slack.webhook_url` to keep the stored URL.

## Set up a notification channel

Creating, changing, deleting, or testing a channel needs a role that can manage notification channels.
For what each role can do, see [Roles and permissions](/ai-management/roles-and-permissions/#cost-management).

The following steps create an email or Slack channel.
To create a webhook channel, see [Set up a webhook channel](#set-up-a-webhook-channel).

{% navtabs "set-up-channel" %}
{% navtab "UI" %}

To create an email or Slack channel:

1. In the {{site.konnect_short_name}} sidebar, click **Cost Management**.
1. In the Cost Management sidebar, click **Budgets**.
1. Click the **Channels** tab.
1. Click **New channel**.
1. In the **Name** field, enter a name for the channel.
1. From the **Channel type** dropdown menu, select "Email" or "Slack".
1. Enter the delivery details for the channel type:
   * For an email channel, in the **Recipients** field, enter an email address. Repeat for each address that should receive alerts.
   * For a Slack channel, in the **Webhook URL** field, enter the webhook URL from your [Slack incoming webhook](/ai-cost-management/set-up-a-budget-with-slack-alerts/#prerequisites).
1. Click **Create channel**.

{% endnavtab %}
{% navtab "Konnect API" %}

To create an email channel, send a `POST` request to the [`/v1/ai-cost-management/notification-channels` endpoint](/api/konnect/ai-cost-management/v1/#/operations/create-cost-notification-channel). Replace `YOUR_EMAIL_ADDRESS` with the address that should receive alerts:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/notification-channels
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  name: budget-alerts-email
  type: email
  email:
    recipients:
      - $YOUR_EMAIL_ADDRESS
{% endkonnect_api_request %}
<!--vale on-->

To create a Slack channel, send a `POST` request to the [`/v1/ai-cost-management/notification-channels` endpoint](/api/konnect/ai-cost-management/v1/#/operations/create-cost-notification-channel) with the `slack` type.
Replace `YOUR_SLACK_WEBHOOK_URL` with the webhook URL from your [Slack incoming webhook](/ai-cost-management/set-up-a-budget-with-slack-alerts/#prerequisites):

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/notification-channels
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  name: budget-alerts-slack
  type: slack
  slack:
    webhook_url: $YOUR_SLACK_WEBHOOK_URL
{% endkonnect_api_request %}
<!--vale on-->

The response includes the `id` of the channel, which you list in a budget's notification rule.

{% endnavtab %}
{% endnavtabs %}

## Test a notification channel

The following test applies to email and Slack channels.
To test a webhook channel, see [Test a webhook channel](#test-a-webhook-channel).

To check a channel before you attach it to a budget, send it a test message.
The test message looks like an alert, with test wording and example figures.
Its title is `Test message from channel "<name>"`, with the name of the channel.
{{site.ai_cost_management}} sends the test within seconds and records the outcome as a notification event.
A test needs permission to edit the channel. Failed tests aren't retried.

Tests don't appear in the list of notification events, so you can read them only by their ID.

{% navtabs "test-channel" %}
{% navtab "UI" %}

To send a test message from the {{site.konnect_short_name}} UI:

1. In the {{site.konnect_short_name}} sidebar, click **Cost Management**.
1. In the Cost Management sidebar, click **Budgets**.
1. Click the **Channels** tab.
1. Click the channel you want to test.
1. Click **Send a test**.

The channel page shows whether the test was delivered or failed, with the reason for a failure.

{% endnavtab %}
{% navtab "Konnect API" %}

To test a channel, send a `POST` request to the [`/v1/ai-cost-management/notification-channels/{channelId}/tests` endpoint](/api/konnect/ai-cost-management/v1/#/operations/create-cost-notification-channel-test).
Replace `CHANNEL_ID` with the `id` of the channel:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/notification-channels/$CHANNEL_ID/tests
status_code: 202
method: POST
{% endkonnect_api_request %}
<!--vale on-->

The response is the notification event that records the test.
To read the outcome, get the event with the [`/v1/ai-cost-management/notification-events/{eventId}` endpoint](/api/konnect/ai-cost-management/v1/#/operations/get-cost-notification-event).

{% endnavtab %}
{% endnavtabs %}

When a channel already has a pending test, a new test request returns that test instead of queueing another.

## Webhook channels

A webhook channel sends budget alerts to an HTTPS endpoint through the {{site.konnect_short_name}} [Notification Hub](/konnect-platform/notification-hub/).
You set up the endpoint as an HTTP destination in Notification Hub, then create a webhook channel that uses that destination.

When a budget's spend reaches a threshold, Notification Hub sends a signed alert to the destination in the [Standard Webhooks](https://www.standardwebhooks.com/) format.
To change the endpoint URL, custom headers, or signing secret, edit the destination in Notification Hub.

Only users with the Organization Admin role can create, edit, test, enable, or delete a webhook channel.
Any user who can edit a budget can add a webhook channel to the budget's [notification rule](/ai-cost-management/budgets/#notification-rules), the same way as an email or Slack channel.

### Set up a webhook channel

Before you create a webhook channel, you need the following:

* The Organization Admin role
* An HTTPS endpoint that can receive `POST` requests and verify Standard Webhooks signatures
* An [HTTP destination](/how-to/configure-konnect-notification-webhooks/#create-an-http-destination) for the endpoint in Notification Hub. HTTP is the Notification Hub destination type for HTTPS endpoints.

Notification Hub shows the signing secret of a destination only once, when you create the destination.
Add the signing secret to your endpoint before you add the channel to a budget, because Notification Hub starts sending alerts to a new destination right away.
After 10 failed deliveries in a row, Notification Hub [disables the destination](#destination-states).

{:.info}
> You can't change the destination of a webhook channel.
> To use another destination, create a new channel.

{% navtabs "set-up-webhook-channel" %}
{% navtab "UI" %}

To create a webhook channel:

1. In the {{site.konnect_short_name}} sidebar, click **Cost Management**.
1. In the Cost Management sidebar, click **Budgets**.
1. Click the **Channels** tab.
1. Click **New channel**.
1. In the **Name** field, enter a name for the channel.
1. From the **Channel type** dropdown menu, select "Webhook".
1. From the **Destination** dropdown menu, select your destination.
1. Optional: Click **Send a test** to send a test event to the destination. See [Test a webhook channel](#test-a-webhook-channel).
1. Click **Create channel**.

If another webhook channel already uses a destination, the **Destination** dropdown menu shows it as unavailable.

{% endnavtab %}
{% navtab "Konnect API" %}

With the API, create the channel first, then subscribe its destination to the channel's alerts in Notification Hub.

Create the subscription before you add the channel to a budget's notification rule.
Notification Hub discards alerts that {{site.ai_cost_management}} sends before the subscription exists.

To create a webhook channel, send a `POST` request to the [`/v1/ai-cost-management/notification-channels` endpoint](/api/konnect/ai-cost-management/v1/#/operations/create-cost-notification-channel) with the `konnect_webhook` type.
Replace `DESTINATION_ID` with the `id` of your Notification Hub destination:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/notification-channels
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  name: budget-alerts-webhook
  type: konnect_webhook
  konnect_webhook:
    destination_id: $DESTINATION_ID
{% endkonnect_api_request %}
<!--vale on-->

The response includes the `id` of the channel.

To subscribe the destination to the channel's alerts, send a `POST` request to the [`/v1/notifications/configurations/organization/{eventId}/subscriptions` endpoint](/api/konnect/notification-hub/#/operations/create-org-subscription) with the `ai_cost_management.budget_threshold_reached` event.
Replace `DESTINATION_ID` with the `id` of your destination, and `CHANNEL_ID` with the `id` of the channel:

<!--vale off-->
{% konnect_api_request %}
url: /v1/notifications/configurations/organization/ai_cost_management.budget_threshold_reached/subscriptions
status_code: 201
method: POST
region: global
headers:
  - 'Content-Type: application/json'
body:
  name: AI Cost Management budget alerts
  destination_ids:
    - $DESTINATION_ID
  entities:
    - $CHANNEL_ID
  regions:
    - "*"
  enabled: true
{% endkonnect_api_request %}
<!--vale on-->

{% endnavtab %}
{% endnavtabs %}

### Test a webhook channel

To test a webhook channel, send a test event to its destination in Notification Hub.
Test events have the `notificationhub.destination.test` type, so your endpoint can tell them apart from budget alerts by checking the `type` field.

{% navtabs "test-webhook-channel" %}
{% navtab "UI" %}

In the **New channel** form or on the channel's details page, click **Send a test**.
The result shows as delivered or failed within 60 seconds.

{% endnavtab %}
{% navtab "Konnect API" %}

To test a destination, send a `POST` request to the [`/v1/notifications/destinations/{destinationId}/test` endpoint](/api/konnect/notification-hub/#/operations/test-destination).
Replace `DESTINATION_ID` with the `id` of your destination:

<!--vale off-->
{% konnect_api_request %}
url: /v1/notifications/destinations/$DESTINATION_ID/test
status_code: 200
method: POST
region: global
{% endkonnect_api_request %}
<!--vale on-->

{% endnavtab %}
{% endnavtabs %}

### Destination states

The channel list and the channel's details page show the state of the channel's destination:

<!--vale off-->
{% table %}
columns:
  - title: State
    key: state
  - title: Description
    key: description
rows:
  - state: "**Enabled**"
    description: Notification Hub sends alerts to the destination.
  - state: "**Pending verification**"
    description: |
      The destination is new.
      Notification Hub already sends alerts to it.
      The destination changes to **Enabled** the first time the endpoint responds to a test or an alert with a `2xx` status code.
  - state: "**Disabled**"
    description: A user with the Organization Admin role disabled the destination. Notification Hub doesn't send alerts to it.
  - state: "**Disabled by Hub**"
    description: |
      Notification Hub disabled the destination after 10 failed deliveries in a row.
      The details page shows the reason for the last failure.
{% endtable %}
<!--vale on-->

To find a disabled destination, check the channel list for the **Disabled by Hub** state.
To enable a disabled destination, go to the channel's details page and click **Enable**.

### Webhook payload

Each webhook alert that Notification Hub sends is a `POST` request with a JSON body.
Notification Hub signs it in the Standard Webhooks format.
To verify the signature, use the signing secret of the destination.

The request body has the following fields:

* `type`: The event type, `ai_cost_management.budget_threshold_reached`.
* `timestamp`: The time the threshold was reached.
* `data`: The alert data.

The following sample shows the `data` of an alert for a budget with `"each": "subject"` that reached 110% of its limit:

```json
{
  "org_id": "0198c5b6-0000-7000-8000-000000000001",
  "event_id": "0198c5b6-d000-7000-8000-000000000101",
  "region": "us",
  "budget": {
    "id": "0198c5b6-b000-7000-8000-000000000201",
    "name": "Engineering monthly",
    "labels": {
      "team": "platform"
    },
    "each": "subject"
  },
  "value": "principal/0198c5b6-a000-7000-8000-000000000001",
  "threshold": 110,
  "thresholds": [50, 90, 110],
  "fired_at": "2026-11-11T09:59:33.000Z",
  "evaluated_at": "2026-11-11T09:59:41.000Z",
  "currency": "USD",
  "limit": "400.00",
  "consumed": {
    "amount": "440.24",
    "percent": 110.06
  },
  "remaining": {
    "amount": "0.00",
    "percent": 0
  },
  "projected": {
    "amount": "1267.92",
    "percent": 316.98,
    "over_by": "867.92"
  },
  "period": {
    "start": "2026-11-01T00:00:00.000Z",
    "end": "2026-12-01T00:00:00.000Z",
    "interval": "P1M",
    "time_zone": "UTC",
    "days_left": 19
  },
  "limit_reached": {
    "reached": true,
    "on": null
  },
  "pace": {
    "daily_rate": "42.26",
    "required": null
  }
}
```
{:.no-copy-code}

The alert data follows these rules:

* `event_id` is the ID of the [notification event](/ai-cost-management/budgets/#notification-events) for the alert.
* Your endpoint can receive the same alert more than once, for example when Notification Hub retries a request. Use `event_id` to remove duplicates, and keep the copy with the latest `evaluated_at`.
* `budget` contains the ID, name, labels, and `each` field of the budget. To read the budget scope, send a `GET` request to the [`/v1/ai-cost-management/budgets/{budgetId}` endpoint](/api/konnect/ai-cost-management/v1/#/operations/get-cost-budget).
* `value` is the value of the `each` field that reached the threshold. To protect personal data, some values are `null`:
  * For `subject`, `value` is a `principal/{uuid}` or `consumer/{uuid}` reference. Other subjects, such as `oidc/...` references, are `null`.
  * For `model` and `provider`, `value` is the identifier when it uses only letters, digits, and the characters `.`, `_`, `:`, `/`, and `-`, and has 128 characters or fewer. Otherwise, it's `null`.
  * For `subject_id`, `cost_center`, `group`, `team`, and tags, always `null`. To find the value, get the notification event with the `event_id`.
  * For a budget without `each`, both `budget.each` and `value` are `null`.
* Amounts are strings with two decimals, in `USD`. Percentages are numbers.
* `limit`, `consumed`, `remaining`, and `limit_reached.reached` are the values at `fired_at`.
* `projected`, `pace`, `limit_reached.on`, and `period.days_left` reflect the budget at `evaluated_at`, when {{site.ai_cost_management}} sends the alert.
* A figure that doesn't apply is `null`.

{{site.ai_cost_management}} can add new fields to the alert data.
Configure your endpoint to ignore unknown fields.

### Webhook deliveries

For a webhook channel, a delivery with the `delivered` status (see [notification events](/ai-cost-management/budgets/#notification-events)) means that Notification Hub accepted the alert.
To confirm that your endpoint received it, look up the `event_id` in the destination's delivery log in Notification Hub.

A webhook delivery can fail with the following errors:

* `hub_publish_failed`: {{site.ai_cost_management}} couldn't send the alert to Notification Hub. {{site.ai_cost_management}} retries the delivery.
* `hub_payload_invalid`: The alert data failed validation. {{site.ai_cost_management}} doesn't retry the delivery.
* `hub_disabled`: Webhook channels aren't available for the organization. {{site.ai_cost_management}} retries the delivery for about 4 hours, then marks it as failed.

## Schema

{% entity_schema %}
