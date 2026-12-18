---
title: Block AI requests at a budget limit in {{site.ai_cost_management}}
permalink: /ai-cost-management/block-requests-at-a-budget-limit/
content_type: how_to
description: Create a budget in {{site.ai_cost_management}} that blocks OpenAI requests through {{site.ai_gateway}} once spend reaches the limit.

products:
  - ai-cost-management
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.4'

entities:
  - ai-model-provider
  - ai-model

breadcrumbs:
  - /ai-management/
  - /ai-cost-management/

tags:
  - ai
  - governance
  - cost-management

tools:
  - kongctl
  - konnect-api

tldr:
  q: How do I block AI requests when spend reaches a budget limit?
  a: |
    To block AI requests at a budget limit, enable budget blocking for your {{site.ai_gateway}} by sending a `PUT` request to `/v1/ai-cost-management/ai-gateways/{gatewayId}/enforcement-plugin`.
    Then create a limit budget with `posture: enforce`.

    Once spend reaches the limit, {{site.ai_gateway}} refuses the requests that the budget covers with a `429` response.

prereqs:
  inline:
    - title: OpenAI
      include_content: md/ai-gateway/v2/prereqs/openai-kongctl
      icon_url: /assets/icons/openai.svg

cleanup:
  inline:
    - title: Clean up {{site.ai_cost_management}} resources
      icon_url: /assets/icons/money.svg
      content: |
        Delete the budget, which also lifts its block:

        ```sh
        kongctl delete -f - --auto-approve --pat "$KONNECT_TOKEN" << 'EOF'
        ai:
          cost_management:
            budgets:
              - ref: openai-blocking-budget
                name: openai-blocking-budget
                effect: limit
                posture: enforce
                scope:
                  filters:
                    - field: provider
                      op: eq
                      value: openai
                limit:
                  currency: USD
                  value: "0"
                window:
                  type: fixed
                  interval: P1M
                  anchored_at: "2026-01-01T00:00:00+00:00[UTC]"
        EOF
        ```
        {: data-test-cleanup="block" }

        Disable budget blocking for the gateway:

        ```sh
        curl -X DELETE "$KONNECT_CONTROL_PLANE_URL/v1/ai-cost-management/ai-gateways/$AI_GATEWAY_ID/enforcement-plugin" \
          -H "Authorization: Bearer $KONNECT_TOKEN"
        ```
        {: data-test-cleanup="block" }
    - title: Clean up {{site.ai_gateway}} resources
      icon_url: /assets/icons/ai-gateway.svg
      include_content: cleanup/products/ai-gateway

related_resources:
  - text: Budgets in {{site.ai_cost_management}}
    url: /ai-cost-management/budgets/
  - text: Block requests at the limit
    url: /ai-cost-management/budgets/#block-requests-at-the-limit
  - text: Attribution in {{site.ai_cost_management}}
    url: /ai-cost-management/attribution/
  - text: Set up a budget with email alerts
    url: /ai-cost-management/set-up-a-budget-with-email-alerts/
  - text: Set up a budget with Slack alerts
    url: /ai-cost-management/set-up-a-budget-with-slack-alerts/
---

A [budget](/ai-cost-management/budgets/) tracks the AI spend of requests that pass through {{site.ai_gateway}} against a limit.
When spend past the limit isn't acceptable, a budget can [block requests at the limit](/ai-cost-management/budgets/#block-requests-at-the-limit), so {{site.ai_gateway}} refuses the requests that the budget covers until the budget window ends.

## Create an AI Model Provider and an AI Model

{% include how-tos/steps/ai-cost-management-model.md %}

## Enable budget blocking for the gateway

A budget blocks requests only on the {{site.ai_gateway}} instances where blocking is enabled.
Enable blocking before you create the budget, because a request that sets `posture: enforce` fails with a `400` error until at least one gateway has blocking enabled.

When you enable blocking, {{site.ai_cost_management}} installs an enforcement plugin on the gateway as a [streamed custom policy](/ai-gateway/entities/ai-custom-policy/#streaming-mode).
It also installs the [attribution plugin](/ai-cost-management/attribution/) if the gateway doesn't have it, or updates it if its version is older.
Blocking reads each request's tags from that plugin.

Enable budget blocking for the quickstart gateway:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/ai-gateways/$AI_GATEWAY_ID/enforcement-plugin
status_code: 201
method: PUT
headers:
  - 'Accept: application/json, application/problem+json'
{% endkonnect_api_request %}
<!--vale on-->

The request returns `201` when it enables blocking, and `200` when blocking is already enabled.

## Create a blocking budget

1. Create a limit budget with a scope filter that selects requests to the `openai` provider.
   `posture: enforce` makes the budget block those requests once spend reaches the limit.

   For testing purposes, use a limit of `0`, so the budget counts as reached right away:

{% capture budget %}
{% entity_examples %}
ai:
  cost_management:
    budgets:
      - ref: openai-blocking-budget
        name: openai-blocking-budget
        effect: limit
        posture: enforce
        scope:
          filters:
            - field: provider
              op: eq
              value: openai
        limit:
          currency: USD
          value: "0"
        window:
          type: fixed
          interval: P1M
          anchored_at: "2026-01-01T00:00:00+00:00[UTC]"
{% endentity_examples %}
{% endcapture %}
{{ budget | indent }}

   {:.info}
   > In production, set a limit that matches the spend you expect, and add alerts so users know they're close to the limit before requests are blocked.
   > For example, a budget with a separate limit for each user can alert the user and their team manager at 80% and 100%, and block at 100%.
   > To add alerts, see [Set up a budget with email alerts](/ai-cost-management/set-up-a-budget-with-email-alerts/).

1. Export the budget's ID, which you need to check the budget's enforcement state:

   ```sh
   export BUDGET_ID=$(kongctl get ai cost-management budgets --output json --pat "$KONNECT_TOKEN" \
     | jq -r '.[] | select(.name == "openai-blocking-budget") | .id')
   echo $BUDGET_ID
   ```
   {: data-test-step="block" }

## Validate

{{site.ai_cost_management}} recomputes blocks every 60 seconds, and {{site.konnect_short_name}} then delivers the blocking rule to the data plane.

1. Send a chat request to the model.
   The following request waits 90 seconds for the block to take effect first:

{% capture blocked_request %}
<!--vale off-->
{% validation request-check %}
url: /v1/chat/completions
status_code: 429
method: POST
sleep: 90
headers:
    - 'Accept: application/json'
    - 'Content-Type: application/json'
body:
    model: budget-gpt-4o
    messages:
        - role: "user"
          content: "Say this is a test!"
{% endvalidation %}
<!--vale on-->
{% endcapture %}
{{ blocked_request | indent }}

   {{site.ai_gateway}} refuses the request with a `429` response and a `Retry-After: 60` header.
   The `violated-policies` field contains the ID of the budget:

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

   If the request succeeds instead, the block hasn't taken effect yet.
   Wait a minute, then send the request again.

1. Check the budget's [enforcement state](/api/konnect/ai-cost-management/v1/#/operations/get-cost-budget):

{% capture enforcement_state %}
<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-cost-management/budgets/$BUDGET_ID
status_code: 200
method: GET
{% endkonnect_api_request %}
<!--vale on-->
{% endcapture %}
{{ enforcement_state | indent }}

   In the response, `enforcement.state` is `blocking`.
   In the {{site.konnect_short_name}} UI, the budget shows **Blocking** in the **Enforcement** column of **Cost Management** > **Budgets**.

1. In the {{site.konnect_short_name}} sidebar, click **Policies**, then click **Cost**.

   The **Enforcements** table lists the block, with `openai-blocking-budget` in the **Enforced by** column and the limit that was reached in the **Why** column.
   For more information, see [See who's blocked](/ai-cost-management/budgets/#see-who-s-blocked).

To unblock the requests, raise the budget's limit or use one of the other ways to [lift a block](/ai-cost-management/budgets/#lift-a-block).
