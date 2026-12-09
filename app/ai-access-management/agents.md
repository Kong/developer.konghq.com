---
title: "Agents"
content_type: reference
layout: reference
permalink: /ai-access-management/agents/
works_on:
  - konnect
tools:
  - konnect-api

products:
  - ai-gateway
breadcrumbs:
  - /ai-gateway/
  - /ai-access-management/
tags:
  - ai
  - access-control
  - authentication

min_version:
  ai-gateway: '2.4'

description: "Give an agent its own identity in Access Management so that it calls {{site.ai_gateway}} models and MCP servers with its own credentials, access rules, and spend limit."

related_resources:
  - text: "Access management concepts"
    url: /ai-access-management/concepts/
  - text: "Virtual keys"
    url: /ai-access-management/concepts/#virtual-keys
  - text: "Principals"
    url: /identity/principals/
  - text: "Groups"
    url: /ai-access-management/concepts/#groups
  - text: "Token Vault"
    url: /identity/token-vault/
  - text: "AI Agents"
    url: /ai-gateway/entities/ai-agent/
  - text: "Roles and permissions"
    url: /ai-management/roles-and-permissions/

faqs:
  - q: Does creating an agent identity expose my agent through {{site.ai_gateway}}?
    a: |
      No. An agent identity only lets the agent call {{site.ai_gateway}} models and MCP servers with its own credentials.
      To let users and other agents call your agent through the gateway, create an [AI Agent](/ai-gateway/entities/ai-agent/).
  - q: Why can't my agent call a model or an MCP server with its agent identity?
    a: |
      On a gateway that has opted in to the AI Access Policy Engine, the agent can't call a model or an MCP server until an [access rule](#access-rules) allows it.
      Check that a rule on the agent identity, on one of its groups, or on all agents allows the call, and that no rule denies it.
      Also check that the model or MCP server uses an auth strategy that looks up callers in {{site.identity}}.
  - q: Can I convert a user into an agent identity?
    a: |
      No. In the {{site.identity}} API, users and agent identities are [principals](/identity/principals/), and a principal's `kind` can't be changed after creation.
      Create a new agent identity instead.
---

An [agent](/ai-gateway/entities/ai-agent/) is a software system that uses AI to act on its own or on behalf of a user.
When an agent calls your {{site.ai_gateway}} models and MCP servers, it needs its own identity. By creating an agent identity, you can control what it reaches and see what it spends without sharing the credentials of the users who manage it.

An agent identity gives an agent the following dedicated settings:

* Credentials.
* [Access rules](#access-rules)
* [Spend limit](#spend-limit).

{{site.ai_gateway}} attributes the requests made with the agent's credentials to the agent.

Creating an identity for an agent allows the agent to make calls through {{site.ai_gateway}}. Agent identities only covers cases where the agent is the caller. When the agent is the destination that other users or tools need to call, see [AI Agent](/ai-gateway/entities/ai-agent/) to create an agent and expose it through {{site.ai_gateway}}.

{{site.konnect_short_name}} displays agent identities in **Access Management** > **Agents**. On creation, you configure each agent identity with the following settings:

<!-- vale off -->
{% table %}
columns:
  - title: Setting
    key: setting
  - title: What it does
    key: what
  - title: Example
    key: example
rows:
  - setting: "**Name**, **Description**, and **Labels**"
    what: "Identify the agent in **Access Management** and in usage data."
    example: "Name the identity `booking-agent` and label it `team:travel` so admins can find every travel agent."
  - setting: "**Cost center**"
    what: "Sets where the agent's spend is charged. If it's empty, the agent's spend stays unattributed."
    example: "Charge a support bot's model usage to `Customer support`."
  - setting: "[**Identity sources**](#identity-sources)"
    what: "Define how {{site.ai_gateway}} recognizes the agent, like a virtual key or an OAuth client."
    example: "Give a scheduled job a **Key** identity source so that it sends a virtual key with each request."
  - setting: "**Metadata**"
    what: "Stores custom key-value data about the agent. Each value is a string, an integer, a Boolean, or a list of strings or of integers."
    example: "Record `owner: travel-platform` and `environment: production` for audits."
{% endtable %}
<!-- vale on -->

You can change these settings after you created the agent. After creation, you can edit your agent configuration. Editing the agent identity allows you, for example, to add more identity sources.

## Identity sources

An agent identity's sources define how {{site.ai_gateway}} recognizes the agent when it calls models, MCP servers, or other agents.
In the {{site.identity}} API, they're the principal's [credentials and identities](/identity/principals/#principal-configuration).

Identity sources are optional when you create the identity. The following authentication types are available as agent identities sources:

<!-- vale off -->
{% table %}
columns:
  - title: Authentication type
    key: type
  - title: How the agent authenticates
    key: how
  - title: Choose it when
    key: when
rows:
  - type: "[**Key**](/identity/principals/#key-auth)"
    how: "With an API key, generated by {{site.identity}} or entered manually. This is a [virtual key](/ai-access-management/concepts/#virtual-keys) held by the agent."
    when: "The agent calls models, MCP servers, or agents that use a key authentication strategy."
  - type: "[**Basic auth**](/identity/principals/#basic-auth)"
    how: "With a username and password."
    when: "The agent calls a {{site.base_gateway}} [Basic Authentication plugin](/plugins/basic-auth/) that checks credentials against {{site.identity}} principals. {{site.ai_gateway}} doesn't support basic auth."
  - type: "**OAuth client**"
    how: "With a token from an [external identity provider](/identity/principals/#openid-connect), matched by the token's issuer and a claim, or from a [{{site.identity}} auth server](/identity/principals/#auth-server-client), matched by the auth server and client."
    when: "The agent gets tokens from an identity provider, for example to call MCP servers that use an OpenID Connect auth strategy."
  - type: "[**Consumer linking**](/identity/principals/#link-a-principal-to-a-consumer)"
    how: "It doesn't authenticate the agent. It links the agent identity to an existing Consumer, selected by its control plane and name. The control plane can be an {{site.ai_gateway}} or a {{site.base_gateway}} control plane."
    when: "Settings that target a Consumer, like plugins or AI Policies, should apply to the agent's traffic."
  - type: "[**External identifier**](/identity/principals/#custom)"
    how: "By a **Name** and **Value** from another system, like `acme_workload_id` and `wl-3414-us-west`."
    when: "Another system identifies the agent by its own ID, and the agent's tokens carry that ID in a claim. {{site.ai_gateway}} matches the claim value to the identifier to find the agent identity."
{% endtable %}
<!-- vale on -->

Users have the same identity sources.
For the API equivalent of each type, see [Configure credentials and identities](/identity/principals/#configure-credentials-and-identities).

### Authorize an agent to call {{site.ai_gateway}} resources

To allow an agent to call {{site.ai_gateway}} resources, make sure to set up the corresponding auth strategies on:

* The {{site.ai_gateway}} the agent authenticates to.
* The {{site.ai_gateway}} resources the agent needs to access.

The following table lists which auth strategies you need to set up to select an identity source as valid authentication for the agent:

<!-- vale off -->
{% table %}
columns:
  - title: Identity source
    key: type
  - title: "{{site.ai_gateway}} auth strategy"
    key: gateway
  - title: Model, MCP, or AI Agent authentication
    key: resource
rows:
  - type: "**Key**"
    gateway: "A **Key authentication** [auth strategy](/ai-gateway/entities/ai-auth-strategy/) that uses **Kong Identity**."
    resource: |
      * **Model:** **API key** with the **Key authentication** strategy.
      * **MCP server:** **Inbound authentication** with the **Key authentication** strategy.
      * **AI Agent:** **Auth strategy** with the **Key authentication** strategy.
  - type: "**Basic auth**"
    gateway: "Not supported in {{site.ai_gateway}}. Basic auth only applies to the {{site.base_gateway}} [Basic Authentication plugin](/plugins/basic-auth/) with principals enabled."
    resource: "Not supported in {{site.ai_gateway}}."
  - type: "**OAuth client**"
    gateway: "An **OpenID Connect** [auth strategy](/ai-gateway/entities/ai-auth-strategy/) that uses **Kong Identity** for a {{site.identity}} auth server, or **External auth server** for an external identity provider."
    resource: |
      * **Model:** **OAuth 2.0**, the **OpenID Connect** strategy.
      * **MCP server:** **Inbound authentication** with the **OpenID Connect** strategy.
      * **AI Agent:** **Auth strategy** with the **OpenID Connect** strategy.
  - type: "**Consumer linking**"
    gateway: "None. Consumer linking doesn't authenticate the agent. When an auth strategy that uses **Kong Identity** identifies the agent, {{site.ai_gateway}} also loads the linked Consumer."
    resource: "None. The agent authenticates with another identity source, like **Key** or **OAuth client**."
  - type: "**External identifier**"
    gateway: "An **OpenID Connect** [auth strategy](/ai-gateway/entities/ai-auth-strategy/) that uses **Kong Identity** or **External auth server**, with **Use principal lookup** enabled and the **Custom claim** lookup method. Set **Custom identity name** to the external identifier's **Name**, and **Token claim** to the claim that carries its **Value**."
    resource: |
      * **Model:** **OAuth 2.0**, the **OpenID Connect** strategy.
      * **MCP server:** **Inbound authentication** with the **OpenID Connect** strategy.
      * **AI Agent:** **Auth strategy** with the **OpenID Connect** strategy.
{% endtable %}
<!-- vale on -->

## Access rules

Access rules define what your agent can call in {{site.ai_gateway}}. Until an allow rule matches the agent, it's impossible for an agent that uses agent identity's credentials to call resources from an {{site.ai_gateway}} that uses access rules.

You can create access rules on the agent identity page, so all of the agent's rules live in one place. For the rules to apply, you need the following requirements: 

* **{{site.ai_gateway}}:** Add the [Access Policy Engine](/ai-gateway/policies/access-policy-engine/) as a global Access Policy in **Policies** > **Access**. Without it, {{site.ai_gateway}} doesn't enforce access rules, and any agent that passes the auth strategy of a model or MCP server can call that model or MCP server. The AI Access Policy Engine checks calls to both models and MCP servers.
* **Models or MCP servers:** An [auth strategy](#authorize-an-agent-to-call-ai-gateway-resources) that looks up callers in {{site.identity}} on the model or the MCP server.
Without one, {{site.ai_gateway}} can't identify the agent, so it doesn't check the agent identity's rules.

Rules work as follows:

<!-- vale off -->
{% table %}
columns:
  - title: Case
    key: case
  - title: Behavior
    key: behavior
rows:
  - case: "Who the rule applies to"
    behavior: |
      * The agent.
      * A [group](/ai-access-management/concepts/#groups) that the agent belongs to.
      * All agents.
  - case: "No rule exists"
    behavior: "{{site.ai_gateway}} denies the call."
  - case: "One rule allows the call and another denies it"
    behavior: "{{site.ai_gateway}} denies the call."
{% endtable %}
<!-- vale on -->

When you create or change an access rule, {{site.ai_gateway}} applies it as follows:

* **Rules on the agent identity:** {{site.ai_gateway}} applies them when its cached copy of the agent identity expires. By default, this takes up to 10 minutes. To change it, set the directory's [`ttl_secs`](/identity/directories/#lookup-caching).
* **Rules on a group or on all agents:** {{site.ai_gateway}} applies them within about 30 seconds.

To control access per resource instead, set an ACL on the resource itself. You don't need the AI Access Policy Engine for this, but you still need an auth strategy on the resource, because {{site.ai_gateway}} evaluates ACLs after it identifies the caller:

* **Models and MCP servers:** See [Restrict a model to an agent](#restrict-a-model-to-an-agent) for an example.
* **[AI Agents](/ai-gateway/entities/ai-agent/):** Access rules don't cover AI Agents. Use an ACL on the AI Agent, or the [ACL AI Policy](/ai-gateway/policies/acl/). See [AI Agent access control](/ai-gateway/entities/ai-agent/#access-control).

## Spend limit

An agent identity's spend limit is a [budget](/ai-cost-management/budgets/) scoped to the agent.
It tracks what the agent spends through {{site.ai_gateway}} and sends [notifications](/ai-cost-management/budgets/#notification-rules) as spend grows, but it doesn't block the agent's requests.

The limit counts only requests made with the agent's own credentials, not requests from the users who manage the agent.
Limits on the agent's [groups](/ai-access-management/concepts/#groups) and organization-wide budgets also track the agent's spend.

Agents aren't part of the [org chart](/ai-cost-management/org-chart/), so you set an agent's spend limit on its identity settings.
To change the limit's period, remove the limit and set a new one.
To create the limit with the API, [scope the budget](/ai-cost-management/budgets/#budget-scope) to the `subject` field with the reference `principal/$AGENT_ID`.

## Deactivation

Deactivating an agent identity stops the agent from calling {{site.ai_gateway}} without deleting the identity.
{{site.identity}} keeps its credentials, identity sources, groups, access rules, and spend limit, and you can reactivate it at any time.

After you deactivate an agent identity:

* {{site.ai_gateway}} rejects the agent's requests with a `401`, whatever identity source the agent uses. A token that the agent already holds still passes token verification, but the lookup of the agent identity fails.
* A gateway that has cached the agent identity keeps accepting its credentials until its cached copy expires. To customize the cache, set [the directory's `ttl_secs`](/identity/directories/#lookup-caching).
* If the auth strategy is set to continue without a principal when the lookup fails, the request continues without the agent identity instead of failing.
* The agent identity stays in **Access Management** > **Agents** with an **Inactive** badge.

To deactivate an agent identity, click the identity's **Actions** dropdown menu, then select **Deactivate**. To reactivate it, select **Reactivate**.

## Users vs agents

Users and agents are both callers, but they represent different things, and you manage them differently as an admin:

<!--vale off-->
{% feature_table %}
item_title: Features
columns:
  - title: User
    key: user
    center: true
  - title: Agent
    key: agent
    center: true

features:
  - title: "Represents"
    user: "A person"
    agent: "A software system"
  - title: "Created manually by an admin"
    user: true
    agent: true
  - title: "[Imported from an org structure](/ai-access-management/concepts/#import-an-org-structure)"
    user: true
    agent: false
  - title: "[Provisioned automatically](/ai-access-management/concepts/#identity-providers) on first sign-in"
    user: true
    agent: false
  - title: "Signs in through an [identity provider](/ai-access-management/concepts/#identity-providers)"
    user: true
    agent: false
  - title: "Authenticates with a [virtual key](/ai-access-management/concepts/#virtual-keys)"
    user: true
    agent: true
  - title: "Authenticates with an OAuth client from an identity provider"
    user: true
    agent: true
  - title: "Belongs to one or more [groups](/ai-access-management/concepts/#groups)"
    user: true
    agent: true
  - title: "Belongs to a [team](/ai-access-management/concepts/#teams)"
    user: true
    agent: false
  - title: "Has its own access rules"
    user: true
    agent: true
  - title: "Can be deactivated"
    user: true
    agent: true
{% endfeature_table %}
<!--vale on-->

## Configure an agent identity

To set up an agent identity, create it, give it a virtual key, and add access rules that allow it to call models and MCP servers.

### Create an agent identity

Admins create agent identities manually.
In the {{site.identity}} API, an agent identity is a [principal](/identity/principals/) with `kind` set to `agent`.
The kind can't be changed after creation, so a user can't be converted into an agent.

{% navtabs "create-agent-identity" %}
{% navtab "UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **Access Management**.
1. In the Access Management sidebar, click **Agents**.
1. Click **Create agent identity**.
1. In the **Name** field, enter a name for the agent, like `booking-agent`.
1. Optional: In the **Cost center** field, enter where the agent's spend is charged, like `Customer support`.
1. Optional: To add a credential now, click **Add identity source**. See [Identity sources](#identity-sources).
1. Click **New agent**.

To change the agent identity later, select "Edit" from the identity's **Actions** dropdown menu.
{% endnavtab %}
{% navtab "API" %}
Send a `POST` request to the [`/v2/directories/{directoryId}/principals` endpoint](/api/konnect/kong-identity-principals/v2/) with `kind` set to `agent`.
The cost center is stored in the principal's metadata as `cost_center`:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals
status_code: 201
method: POST
body:
  display_name: booking-agent
  kind: agent
  metadata:
    cost_center: Customer support
{% endkonnect_api_request %}
<!--vale on-->

Replace `$DIRECTORY_ID` with the directory ID in the URL of the **Access Management** pages, which has the format `/identity/access-management/{directoryId}/agents`.
The response returns the agent identity's ID in its `id` field.
{% endnavtab %}
{% endnavtabs %}

If the cost center is empty, the agent's spend stays unattributed.
Metadata values can be strings, integers, Booleans, or lists of strings or of integers.

### Generate a virtual key for the agent

A [virtual key](/ai-access-management/concepts/#virtual-keys) lets the agent authenticate to models, MCP servers, and AI Agents that use a **Key authentication** auth strategy.
{{site.identity}} returns the key only once, when it creates the key, so store it right away.

{% navtabs "agent-virtual-key" %}
{% navtab "UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **Access Management**.
1. In the Access Management sidebar, click **Agents**.
1. Click the agent identity.
1. In the **Virtual keys** section, click **New key**.
1. In the **Key name** field, enter a name for the key, like `booking-agent-key`.
1. In the **Key value** section, click **Kong generates the key**.
1. From the **Expires** dropdown menu, select how long the key works.
1. Click **New key**.
1. Copy the key.
{% endnavtab %}
{% navtab "API" %}
Send a `POST` request to the [`/v2/directories/{directoryId}/principals/{principalId}/api-keys` endpoint](/api/konnect/kong-identity-principals/v2/) with `type` set to `v1`.
The following request creates a key named `booking-agent-key` that expires on January 1, 2027:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$AGENT_ID/api-keys
status_code: 201
method: POST
body:
  type: v1
  name: booking-agent-key
  expires_at: '2027-01-01T00:00:00Z'
{% endkonnect_api_request %}
<!--vale on-->

Replace `$DIRECTORY_ID` and `$AGENT_ID` with the IDs in the URL of the agent identity's page, which has the format `/identity/access-management/{directoryId}/agents/{agentId}`.

The response returns the key in its `secret` field.
If you omit `expires_at`, the key never expires.
{% endnavtab %}
{% endnavtabs %}

### Create access rules

On a gateway that has opted in to the AI Access Policy Engine, an agent can't call a model or an MCP server until an [access rule](#access-rules) allows it.

{% navtabs "create-access-rule" %}
{% navtab "UI" %}
To let the agent call a model, do the following:

1. In the {{site.konnect_short_name}} sidebar, click **Access Management**.
1. In the Access Management sidebar, click **Agents**.
1. Click the agent identity.
1. In the **Access rules** section, click **Add access rule**.
1. In the **What** section, click the **Model** tab.
1. Click **Specific models**.
1. From the **Model** dropdown menu, select the models that the agent calls.
1. In the **Effect** section, select **Allow**.
1. In the **Display name** field, enter a name for the rule, like `Booking agent: OpenAI Chat`.
1. Click **Add access rule**.

To cover every model of a provider, click **A whole provider** instead of **Specific models**.
To let the agent call an MCP server, click the **MCP server** tab instead of the **Model** tab.
{% endnavtab %}
{% navtab "API" %}
Send a `POST` request to the `/v1/policies/acls` endpoint with an `agent` anchor.
The following request lets the agent call one model:

<!--vale off-->
{% konnect_api_request %}
url: /v1/policies/acls
status_code: 201
method: POST
body:
  type: definition
  display_name: 'Booking agent: OpenAI Chat'
  anchor:
    type: agent
    id: $AGENT_ID
    directory_id: $DIRECTORY_ID
  effect: allow
  resources:
    - type: Model
      model_id: $MODEL_NAME
{% endkonnect_api_request %}
<!--vale on-->

Replace the following with your actual values:
* `$AGENT_ID` and `$DIRECTORY_ID`: The IDs in the URL of the agent identity's page, which has the format `/identity/access-management/{directoryId}/agents/{agentId}`.
* `$MODEL_NAME`: The AI Model's alias if it has one, otherwise its name. To cover every model, use `*`.

To cover every model of a provider, set `model_id` to `*` and `provider` to the provider's ID.
To deny access instead, set `effect` to `deny`.
{% endnavtab %}
{% endnavtabs %}

### Restrict a model to an agent

Access rules decide what an agent can call. To decide who can call a model, add an ACL to the [AI Model](/ai-gateway/entities/ai-model/) instead.
An ACL that allows a principal only lets that agent identity call the model, even if access rules allow other users and agents.

Principal ACL rules need an [auth strategy](#authorize-an-agent-to-call-ai-gateway-resources) on the model that uses **Kong Identity**, so that the gateway looks up the agent identity. Find the agent's ID in **Access Management** > **Agents**, and the agent identity details page.

{% navtabs "restrict-model-to-agent" %}
{% navtab "UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **{{site.ai_gateway}}**.
1. Click **Models**.
1. Click the model.
1. From the **Actions** dropdown menu, select "Edit".
1. In the **Authentication and access** section, enable **Restrict access with an ACL**.
1. From the dropdown menu, select "Allow".
1. Click **Builder**.
1. From the **Type** dropdown menu, select "Principal".
1. In the **Subject** field, enter the ID of the agent identity.
1. Click **Save**.
{% endnavtab %}
{% navtab "API" %}
Send a `PUT` request to the [`/v1/ai-gateways/{gatewayId}/models/{modelIdOrName}` endpoint](/api/konnect/ai-gateway/v1/) with `access.acls.allow_when` set to a [CEL expression](/ai-gateway/entities/ai-model/#cel-based-acls) that matches the agent identity's ID.
A `PUT` request replaces the whole model, so send every field of the model, not only `access`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/models/$MODEL_NAME
status_code: 200
method: PUT
headers:
  - 'Content-Type: application/json'
body:
  name: $MODEL_NAME
  display_name: $MODEL_NAME
  type: model
  enabled: true
  formats:
    - type: openai
  access:
    auth_strategies:
      - $AUTH_STRATEGY_NAME
    acls:
      allow_when:
        - 'principal.id == "$AGENT_ID"'
  config:
    route:
      paths:
        - /
      model:
        body_param: model
        values:
          - $MODEL_NAME
  capabilities:
    - generate
  targets:
    - name: $TARGET_MODEL
      provider: $PROVIDER_NAME
      config:
        type: openai
{% endkonnect_api_request %}
<!--vale on-->

Replace the following with your actual values:
* `$AI_GATEWAY_ID`: The ID of the {{site.ai_gateway}} that serves the model.
* `$MODEL_NAME`: The name of the AI Model, which clients send in the `model` field of their requests.
* `$AUTH_STRATEGY_NAME`: The name of the auth strategy that uses **Kong Identity**.
* `$AGENT_ID`: The ID of the agent identity.
* `$TARGET_MODEL`: The name of the model at the provider, like `gpt-5-mini`.
* `$PROVIDER_NAME`: The name of the AI Model Provider that serves the target model.
{% endnavtab %}
{% endnavtabs %}

### Deactivate an agent identity

See [Deactivation](#deactivation) for the effects.

{% navtabs "deactivate-agent-identity" %}
{% navtab "UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **Access Management**.
1. In the Access Management sidebar, click **Agents**.
1. Click the agent identity.
1. From the **Actions** dropdown menu, select "Deactivate".
{% endnavtab %}
{% navtab "API" %}
Send a `PATCH` request to the [`/v2/directories/{directoryId}/principals/{principalId}` endpoint](/api/konnect/kong-identity-principals/v2/) with `active` set to `false`:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$AGENT_ID
status_code: 200
method: PATCH
body:
  active: false
{% endkonnect_api_request %}
<!--vale on-->

To reactivate the agent identity, set `active` to `true`.
{% endnavtab %}
{% endnavtabs %}