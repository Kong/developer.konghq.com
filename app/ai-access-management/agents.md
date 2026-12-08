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
  ai-gateway: '2.3'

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
      An agent that authenticates with its agent identity's credentials can't call a model or an MCP server until an [access rule](#access-rules) on the identity allows it.
      When no rule matches, access is denied, and a rule that denies access wins over a rule that allows it.
  - q: Can I convert a user into an agent identity?
    a: |
      No. In the {{site.identity}} API, users and agent identities are [principals](/identity/principals/), and a principal's `type` can't be changed after creation.
      Create a new agent identity instead.
---

An [agent](/ai-gateway/entities/ai-agent/) is a software system that uses AI to act on its own or on behalf of a user.
When an agent calls your {{site.ai_gateway}} models and MCP servers, it needs its own identity. By creating an agent identity, you can control what it reaches and see what it spends without sharing the credentials of the users who manage it.

An agent identity gives an agent the following dedicated settings:

* Credentials.
* [Access rules](#access-rules)
* [Spend limit](#set-a-spend-limit).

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
    what: "Stores custom key-value data about the agent. Each value is a string, a number, a Boolean, or a list."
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
    how: "With an API key, generated by {{site.identity}} or entered manually. This is a [virtual key](/ai-access-management/concepts/#virtual-keys) held by the agent. Its secret is shown only once, when you click **Add**."
    when: "The agent calls models, MCP servers, or agents that use a key authentication strategy."
  - type: "[**Basic auth**](/identity/principals/#basic-auth)"
    how: "With a username and password."
    when: "A gateway that the agent calls checks basic auth credentials against {{site.identity}}."
  - type: "**OAuth client**"
    how: "With a token from an [external identity provider](/identity/principals/#openid-connect), matched by the token's issuer and a claim, or from a [{{site.identity}} auth server](/identity/principals/#auth-server-client), matched by the auth server and client."
    when: "The agent gets tokens from an identity provider, for example to call MCP servers that use an OpenID Connect auth strategy."
  - type: "[**Consumer linking**](/identity/principals/#link-a-principal-to-a-consumer)"
    how: "As an existing {{site.base_gateway}} Consumer, selected by its control plane and name."
    when: "Consumer-scoped plugins should apply to the agent's traffic."
  - type: "[**External identifier**](/identity/principals/#custom)"
    how: "By a **Name** and **Value** from another system, like `acme_workload_id` and `wl-3414-us-west`."
    when: "Another system identifies the agent by its own ID, and {{site.identity}} should look up the agent by that ID."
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
  - title: Model or MCP authentication
    key: resource
rows:
  - type: "**Key**"
    gateway: "A **Key authentication** [auth strategy](/ai-gateway/entities/ai-auth-strategy/) that uses **Kong Identity**."
    resource: |
      * **Model:** **API key** with the **Key authentication** strategy.
      * **MCP server:** **Inbound authentication** with the **Key authentication** strategy.
      * **AI Agent:** **Auth strategy** with the **Key authentication** strategy.
  - type: "**Basic auth**"
    gateway: "Not supported."
    resource: "Not supported."
  - type: "**OAuth client**"
    gateway: "An **OpenID Connect** [auth strategy](/ai-gateway/entities/ai-auth-strategy/) that uses **Kong Identity** for a {{site.identity}} auth server, or **External auth server** for an external identity provider."
    resource: |
      * **Model:** **OAuth 2.0**, the **OpenID Connect** strategy.
      * **MCP server:** **Inbound authentication** with the **OpenID Connect** strategy.
      * **AI Agent:** **Auth strategy** with the **OpenID Connect** strategy.
  - type: "**Consumer linking**"
    gateway: "Not supported. Consumer linking applies to {{site.base_gateway}} Consumers, so that Consumer-scoped plugins run for the agent's traffic."
    resource: "Not supported."
  - type: "**External identifier**"
    gateway: "<!-- TODO: confirm which auth strategy looks up a custom identity -->"
    resource: "<!-- TODO -->"
{% endtable %}
<!-- vale on -->

## Access rules

An agent that authenticates with its agent identity's credentials can't call any model or MCP server until an access rule on the identity allows it.
When no rule matches, access is denied, and a rule that denies access wins over a rule that allows it.
Rules apply to the agent directly, or through the [groups](/ai-access-management/concepts/#groups) it belongs to.

To let the agent call a model, do the following:

1. In the {{site.konnect_short_name}} sidebar, click **Access Management**.
1. In the Access Management sidebar, click **Agents**.
1. Click the agent identity.
1. In the **Access** section, click **Add access rule**.
1. Click the **Model** tab.
1. From the **Model** dropdown menu, select the model that the agent calls.
1. Select **Allow**.
1. In the **Display name** field, enter a name for the rule, like `Booking agent: OpenAI Chat`.
1. Click **Add access rule**.

To cover every model of a provider, click the **A whole provider** tab instead of selecting models.
To let the agent call an MCP server, click the **MCP server** tab instead of the **Model** tab.

Gateways apply a new or changed access rule the next time they refresh the caller, which can take a few minutes.
Access rules apply only to authenticated requests.
Access rules don't apply to requests to [AI Agents](/ai-gateway/entities/ai-agent/): an AI Agent's auth strategy and ACL control who can reach it.

## CLARIFY: Use an agent identity in an agent

An agent uses its agent identity by sending the identity's virtual key with each request to {{site.ai_gateway}} models, MCP servers, and AI Agents.
To set it up, add a **Key** [identity source](#identity-sources) to the agent identity, then configure the agent to send the key in the header that the resource's auth strategy defines, like `apikey`.

## Set a spend limit

An agent identity's spend limit caps what the agent spends on {{site.ai_gateway}} resources.
To set it, click **Set spend limit** on the identity's page.
The lowest limit set on the agent or on its groups applies.

## Deactivate an agent identity

An agent can't authenticate with a deactivated agent identity's credentials until you reactivate the identity, and the credentials are kept.
A gateway that has cached the agent's credentials may keep allowing access until the cache expires.
To deactivate an agent identity, select "Deactivate" from the identity's **Actions** dropdown menu.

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

## Create an agent identity

Admins create agent identities manually.
To create an agent identity, do the following:

1. In the {{site.konnect_short_name}} sidebar, click **Access Management**.
1. In the Access Management sidebar, click **Agents**.
1. Click **Create agent identity**.
1. In the **Name** field, enter a name for the agent, like `booking-agent`.
1. Optional: To add a credential now, click **Add identity source**. See [Identity sources](#identity-sources).
1. Click **New agent**.

An agent identity also has a description, labels, a cost center, and metadata:

* **Cost center:** Where the agent's spend is charged, like `Customer support`. If it's empty, the agent's spend stays unattributed. In the {{site.identity}} API, it's stored in the principal's metadata as `cost_center`.
* **Metadata:** Key-value pairs. Each value is a string, a number, a Boolean, or a list.

To change any of them later, select "Edit" from the identity's **Actions** dropdown menu.

In the {{site.identity}} API, an agent identity is a [principal](/identity/principals/) with `type` set to `agent`.
The type can't be changed after creation, so a user can't be converted into an agent.

## Generate a virtual key for the agent

To have {{site.identity}} generate a virtual key for an agent identity, send a `POST` request to the [`/v2/directories/{directoryId}/principals/{principalId}/api-keys` endpoint](/api/konnect/kong-identity-principals/v2/) with `type` set to `v1`.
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
Store the secret right away, since {{site.identity}} only returns it when it creates the key.
If you omit `expires_at`, the key never expires.
