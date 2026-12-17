---
title: "Access management concepts"
content_type: reference
layout: reference
permalink: /ai-access-management/concepts/
works_on:
  - konnect

products:
  - ai-gateway
breadcrumbs:
  - /ai-gateway/
tags:
  - ai
  - access-control
  - authentication

min_version:
  ai-gateway: '2.4'

description: "How to add users and agents, create teams and groups, and manage access to {{site.ai_gateway}} resources."

related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: "Principals"
    url: /identity/principals/
  - text: "AI Vaults"
    url: /ai-gateway/entities/ai-vault/
  - text: "AI Consumers"
    url: /ai-gateway/entities/ai-consumer/
  - text: "AI Auth Strategies"
    url: /ai-gateway/entities/ai-auth-strategy/
  - text: "Token Vault"
    url: /identity/token-vault/
  - text: "Agents"
    url: /ai-access-management/agents/
  - text: "Authenticate to a GitHub MCP server with Token Vault and Okta"
    url: /ai-gateway/use-token-vault-with-github-mcp-server/
  - text: "Virtual keys"
    url: /ai-access-management/virtual-keys/
  - text: "Groups"
    url: /identity/groups/
  - text: "AI Access Policy Engine"
    url: /ai-gateway/policies/access-policy-engine/
  - text: "Org chart in {{site.ai_cost_management}}"
    url: /ai-cost-management/org-chart/
  - text: "AI Management roles and permissions"
    url: /ai-management/roles-and-permissions/#access-management
  - text: "Migrate {{site.ai_gateway}} Consumers to users"
    url: /ai-gateway/consumer-to-user-migration/

faqs:
 
---

Access management allows you to define who can use your organization's resources, like [models](/ai-gateway/entities/ai-model/) or [MCP servers](/ai-gateway/entities/ai-mcp-server/), in {{site.ai_gateway}}.

Access management features define:

* Who can make requests to your {{site.ai_gateway}} resources.
* What they are allowed to do.
* Which limits apply to them.
* How your organization is structured.

Callers are [users](#users) or [agents](#agents). A [group](#groups) or project can hold a [virtual key](#virtual-keys). You can apply rules to each caller individually, or in bulk using groups.

## What access management controls

The users, agents, and groups that you create in access management are stored in {{site.identity}}, not in your {{site.ai_gateway}} control planes.
{{site.identity}} calls users and agents [principals](/identity/principals/).
When a caller sends a request to an {{site.ai_gateway}} resource, the resource's [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) looks up the caller in {{site.identity}}.
{{site.ai_gateway}} can then apply the caller's access rules and attribute the request to them.

The following table shows which section of **Access Management** to use, depending on what you want to control:

{% table %}
columns:
  - title: To control
    key: goal
  - title: Use
    key: section
  - title: Applies to
    key: applies
rows:
  - goal: "Which people can call your {{site.ai_gateway}} resources, and what they can call"
    section: "[Users](#users)"
    applies: "AI Models and AI MCP Servers, through access rules."
  - goal: "Which software agents can call your {{site.ai_gateway}} resources, what they can call, and what they spend"
    section: "[Agents](/ai-access-management/agents/)"
    applies: "AI Models and AI MCP Servers, through access rules."
  - goal: "Access rules, spend limits, or virtual keys shared by many users and agents"
    section: "[Groups](/identity/groups/)"
    applies: "AI Models and AI MCP Servers, through access rules, spend limits, and virtual keys on the group."
  - goal: "Which identity providers users sign in with, and whether users are created on first sign-in"
    section: "[Identity providers](#identity-providers)"
    applies: "Users and Token Vault."
  - goal: "The credentials that {{site.ai_gateway}} uses to call third-party services on behalf of a caller"
    section: "[Token Vault](#token-vault)"
    applies: "[AI MCP Servers](/ai-gateway/entities/ai-mcp-server/#token-vault) that use Token Vault for upstream authentication, and [AI Vaults](/ai-gateway/entities/ai-vault/) that use Token Vault as their backend."
  - goal: "The API keys that callers send instead of your provider API keys"
    section: "[Virtual keys](/ai-access-management/virtual-keys/)"
    applies: "AI Models, AI MCP Servers, and AI Agents that use a Key Auth AI Auth Strategy with {{site.identity}}."
{% endtable %}

## Where {{site.ai_gateway}} controls access

Access management defines your callers and their rules, but some access decisions happen in {{site.ai_gateway}} instead:

* **Enforcing access rules:** {{site.ai_gateway}} enforces access rules only on resources that identify callers through {{site.identity}}, and only with the [AI Access Policy Engine](/ai-gateway/policies/access-policy-engine/).
* **Who can call an AI Agent:** Access rules cover AI Models and AI MCP Servers. To control access to an [AI Agent](/ai-gateway/entities/ai-agent/), use an ACL on the AI Agent or the [ACL Policy](/ai-gateway/policies/acl/).
* **AI Consumers and AI Consumer Groups:** You manage [AI Consumers](/ai-gateway/entities/ai-consumer/) and [AI Consumer Groups](/ai-gateway/entities/ai-consumer-group/) in each {{site.ai_gateway}} control plane, separately from access management users, agents, and groups. To apply AI Consumer settings to a user or an agent, see [Principal mapping](/ai-gateway/entities/ai-auth-strategy/#principal-mapping).

To choose between access rules and ACLs, see [Choose between access control options](/ai-gateway/policies/access-policy-engine/#choose-between-access-control-options).

## Users

A user is a person who is added to the system in one of the following ways:

{% table %}
columns:
  - title: Method
    key: method
  - title: Description
    key: description
  - title: Requirements
    key: requirements
rows:
  - method: "Manual creation"
    description: "An admin creates the user."
    requirements: "A user name and a user email."
  - method: "Org structure import"
    description: "An admin uploads a CSV file containing the org structure."
    requirements: "A CSV file with the required columns."
  - method: "Automatic user provisioning"
    description: "The user signs in for the first time and is created automatically."
    requirements: "An [identity provider](#identity-providers) with **Automatic user provisioning** enabled."
{% endtable %}

To invite a new user to view their usage and request models, turn on **Invite this user to view their usage on {{site.konnect_short_name}}** in the **New User** form.

To stop a user from signing in while keeping their history, deactivate the user instead of deleting them.

Users imported from an org structure file are managed by that file:

* Their name and email are read-only.
* You can't delete them. If a later import no longer lists them, they are deactivated, not deleted.

{:.info}
> To change imported users, import an updated org chart.

You can view all users in one searchable table. Search matches on the user's name. You can filter the table by team and status, and show or hide columns such as metadata and labels.

Open a user to see their details. The **Provisioned by** field shows how the user was added, for example **Imported** for users from an [org structure import](#import-an-org-structure).

To migrate AI Consumers to users and agents without changing their API keys, see [Migrate {{site.ai_gateway}} Consumers to users](/ai-gateway/consumer-to-user-migration/).

### Teams

A team is a type of [group](#groups) that reflects your org structure, such as a department.
Teams are created automatically when you import an org chart that groups users into teams.
They can't be created manually, and you can't manually assign a user to an existing team.

Teams can be nested under a parent team.
Teams can't hold [virtual keys](#virtual-keys).

### Import an org structure

To add users and teams in bulk, upload your org structure as a CSV file from the org chart: in the {{site.konnect_short_name}} sidebar, click **Cost Management**, then click **Org Chart**.

Because teams change only through import, upload the file again whenever your org structure changes. Users that the new file no longer lists are deactivated, not deleted.

See [Org chart in {{site.ai_cost_management}}](/ai-cost-management/org-chart/) for the file format, the upload steps, and how to set spend limits on teams and people.

## Agents

{{site.konnect_short_name}} allows you to create custom identities for agents. An agent identity lets an agent call your {{site.ai_gateway}} models and MCP servers with its own credentials, access rules, and spend limit, separate from the users who manage it.

See [Agent identities](/ai-access-management/agents/) to learn how to give your agents access to {{site.ai_gateway}}.
If you want to expose an agent through {{site.ai_gateway}} so that users and other agents can call it, see [AI Agent](/ai-gateway/entities/ai-agent/) instead.

The following table compares agent identities and AI Agents:

<!--vale off-->
{% table %}
columns:
  - title: Aspect
    key: aspect
  - title: Agent identity
    key: identity
  - title: AI Agent
    key: entity
rows:
  - aspect: "**Role in a request**"
    identity: "The caller. The agent sends requests to your models, MCP servers, and other agents."
    entity: "The destination. Users and other agents send requests to the agent through {{site.ai_gateway}}."
  - aspect: "**Where it lives**"
    identity: "In {{site.identity}}, as a [principal](/identity/principals/). Listed in **Access Management** > **Agents**."
    entity: "In an {{site.ai_gateway}} control plane, as an [entity](/ai-gateway/entities/)."
  - aspect: "**What you configure**"
    identity: "Name, cost center, [identity sources](/ai-access-management/agents/#identity-sources), and metadata."
    entity: "The upstream agent URL, the protocol (`a2a` or `http`), and how callers authenticate."
  - aspect: "**How access is controlled**"
    identity: "Access rules on the agent identity, on its [groups](#groups), or on all agents decide what the agent can call."
    entity: "ACLs on the AI Agent or the [ACL Policy](/ai-gateway/policies/acl/) decide who can call the agent."
  - aspect: "**Use it when**"
    identity: "You want to control what an agent reaches and track what it spends."
    entity: "You want to route traffic to an agent through {{site.ai_gateway}} and observe it."
{% endtable %}
<!--vale on-->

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
  - title: "[Imported from an org structure](#import-an-org-structure)"
    user: true
    agent: false
  - title: "[Provisioned automatically](#identity-providers) on first sign-in"
    user: true
    agent: false
  - title: "Signs in through an [identity provider](#identity-providers)"
    user: true
    agent: false
  - title: "Authenticates with a [virtual key](/ai-access-management/virtual-keys/)"
    user: true
    agent: true
  - title: "Authenticates with an OAuth client from an identity provider"
    user: true
    agent: true
  - title: "Belongs to one or more [groups](/identity/groups/)"
    user: true
    agent: true
  - title: "Belongs to a [team](#teams)"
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

## Groups

A group is a named list of users and agents.
Instead of setting an access rule on each member, you set it once on the group, and it applies to every member.
A spend limit set on a group is shared: it caps what all members spend together.
A group can also hold a virtual key.
Requests made with that key authenticate as the group.

There are three types of groups:

* **Group:** Shares rules, spend limits, or keys across a set of users and agents.
* **[Team](#teams):** Reflects your org structure. Created only by [importing an org structure](#import-an-org-structure).
* **Project:** Groups the users and agents that work on a specific effort, such as a hackathon. A project doesn't grant access by itself.

See [Groups](/identity/groups/) for a comparison of the group types and how to add members.

## Access rules

Access rules define what a caller (a user, an agent, or a group) can call in {{site.ai_gateway}}. When {{site.ai_gateway}} identifies the caller in {{site.identity}}, it only allows the call if an allow rule matches the caller.

You can create access rules in **Access Management**, so all of the caller's rules live in one place. For the rules to apply, you need the following requirements: 

* **On {{site.ai_gateway}}:** In **Policies** > **Access**, opt your gateway in to the [Access Policy Engine](/ai-gateway/policies/access-policy-engine/). Without it, {{site.ai_gateway}} doesn't enforce access rules, and any caller that passes the auth strategy of a model or MCP server can call that model or MCP server. The AI Access Policy Engine checks calls to both models and MCP servers.
* **On Models or MCP servers:** An [auth strategy](/ai-access-management/agents/#authorize-an-agent-to-call-ai-gateway-resources) that identifies the caller in {{site.identity}} (**{{site.identity}}** mode, or **External auth server** mode with **Use principal lookup** enabled). Without one, {{site.ai_gateway}} can't identify the caller, so it doesn't check the caller's rules.

{% include /ai-gateway/access-policy-engine-deny-by-default.md %}

You can apply rules to a single user or agent, or to a group.
Rules can also apply to all users, all agents, or the whole organization.
If there are no rules or one rule allows a call while another denies it, {{site.ai_gateway}} denies the call.

{:.warning}
> Access rules match a model by its [alias](/ai-gateway/entities/ai-model/#request-routing-rules), or by its name if it has no alias. If you change a model's alias, add or remove one, or rename a model that has no alias, update the access rules that reference the model in **Access Management**. Otherwise, the rules no longer match the model: allow rules stop granting access to it, and deny rules stop blocking it.

When you create or change an access rule, {{site.ai_gateway}} applies it as follows:

* **Rules on a user or an agent:** {{site.ai_gateway}} applies them when its cached copy of the [principal](/identity/principals/) expires. By default, this takes up to 10 minutes. To change it, set the directory's [`ttl_secs`](/identity/directories/#lookup-caching).
* **Rules on a group, on all users or agents, or on the organization:** {{site.ai_gateway}} applies them within about 30 seconds.

To control access per resource instead, set an ACL on the resource itself. You don't need the AI Access Policy Engine for this, but you still need an auth strategy on the resource, because {{site.ai_gateway}} evaluates ACLs after it identifies the caller:

* **Models and MCP servers:** See [Restrict a model to an agent](/ai-access-management/agents/#restrict-a-model-to-an-agent) for an example.
* **[AI Agents](/ai-gateway/entities/ai-agent/):** Access rules don't cover AI Agents. Use an ACL on the AI Agent, or the [ACL Policy](/ai-gateway/policies/acl/). See [AI Agent access control](/ai-gateway/entities/ai-agent/#access-control).

## Identity providers

An identity provider is an external service, like Okta or Auth0, that signs the tokens users present when they sign in. {{site.konnect_short_name}} trusts the providers you list and uses them to verify that those tokens are genuine.

When you add an identity provider, you give it a name and an issuer URL. You can also:

* [Enable automatic user provisioning](/identity/token-vault/#trusted-idp) so that users are created the first time they sign in. Automatic user provisioning doesn't give users access to the credentials stored in [Token Vault](/identity/token-vault/). An admin must grant that access explicitly.
* Choose whether Token Vault trusts the provider.


To stop Token Vault from relying on a provider, remove its trust. To delete a provider you no longer need, delete it from the list.

[Token Vault](#token-vault) needs at least one trusted identity provider to verify callers.

To learn more, see [Token Vault's trusted IdP](/identity/token-vault/#trusted-idp).

## Token Vault

Token Vault stores credentials for third-party services so that {{site.ai_gateway}} can call them on behalf of a caller. When a caller acts on behalf of a user, Token Vault checks that user against a trusted identity provider before releasing credentials.

To set it up:

1. Add at least one trusted [identity provider](#identity-providers).
1. Configure how Token Vault authenticates with this provider.
1. Create credential providers. A credential provider uses either OAuth or a static API key.

When you set up an [MCP server](/ai-gateway/entities/ai-mcp-server/), you can choose a credential provider for outbound authentication as an alternative to pass-through. To see the credentials that Token Vault holds for a user, open the user's details and go to **Remote credentials**.

To learn more, see [Token Vault](/identity/token-vault/).

## Virtual keys

A virtual key is an API key that lets a caller use {{site.ai_gateway}}.
For example, an organization with one Anthropic API key can generate a virtual key for each Claude Code user instead of sharing the real key. The user holds the virtual key, while the provider API keys stay in [Token Vault](#token-vault) instead of in your apps.

Use virtual keys to:

* **Reinforce API key security:** Virtual keys can be generated and deleted, and the caller never receives the provider API key.
* **Attribute and control costs:** Requests made with a virtual key are attributed to its holder: a [user](#users), an [agent](#agents), or a [group](#groups).

See [Virtual keys](/ai-access-management/virtual-keys/) to set up, create, and manage virtual keys.
