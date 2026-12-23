---
title: Manage connections in Token Vault credentials manager
permalink: /how-to/manage-token-vault-connections/
content_type: how_to
description: Connect your GitHub, Atlassian, or other accounts to AI agents and manage access for each provider in Token Vault credentials manager.
breadcrumbs:
  - /identity/
  - /identity/token-vault/
products:
  - identity
  - ai-gateway
works_on:
  - konnect
min_version:
  ai-gateway: '2.3'
tags:
  - authentication
  - kong-identity
  - mcp
automated_tests: false

tldr:
  q: How do I connect my account before an agent calls a tool?
  a: |
    Sign in at the credentials manager URL your administrator shared.
    Under **Credential Providers**, click **Connect** for each provider you need and approve access in the new tab.
    Return to credentials manager and check that **Status** shows **Active**.

prereqs:
  skip_product: true
  show_works_on: false
  inline:
    - title: Access to credentials manager
      content: |
        Ask your administrator for your organization's credentials manager URL.
        You need your organization's sign-in credentials and an account with each provider you want to connect.
      icon_url: /assets/icons/identity.svg

faqs:
  - q: How do I remove a provider connection?
    a: |
      Under **Credential Providers**, click **Delete connection** in the provider's row.
      Credentials manager revokes your stored credential for that provider.
      For example, disconnecting GitHub leaves your Atlassian connection active.

      To reconnect, click **Connect** and authorize access again.

related_resources:
  - text: Token Vault
    url: /identity/token-vault/
  - text: Credential enrollment
    url: /identity/token-vault/credentials/#credential-enrollment
---

You can connect your accounts in Token Vault credentials manager before an AI agent needs them.
For example, if an agent reads GitHub issues and creates Jira tickets, connect GitHub and Atlassian on the same page.
You [authorize each provider separately](/identity/token-vault/credentials/#credential-enrollment).
If several [MCP servers](/ai-gateway/entities/ai-mcp-server/) use the same GitHub connection, you only need to connect GitHub once.

## Sign in to credentials manager

1. Open the credentials manager URL your administrator shared.
1. If you see the sign-in page, click the sign-in button.
1. If prompted, sign in with the account you use with your agent.

Under **Credential Providers**, find the provider in the **Connector** column.
If **Status** shows **Active**, you can use that connection without authorizing it again.

## Connect a provider

1. In the row for an **Inactive** provider, such as GitHub, click **Connect**.
   A new tab opens.
1. If your organization prompts you to sign in again, use the account you used to sign in to credentials manager.
1. If the provider prompts you to sign in, use the account you want your agent to access.
1. Review the permissions the provider requests.
1. Approve access if you agree to those permissions.
1. When you see **Authorization complete**, return to the credentials manager tab.

Repeat these steps for each additional provider your agent needs.

## Validate the connection

Under **Credential Providers**, check that **Status** shows **Active** for each provider you connected.
The list refreshes every 30 seconds and when you switch back to the credentials manager tab.
If a provider still shows **Inactive**, check that you completed authorization in the provider's tab.
If the provider is missing or **Status** shows **Error**, contact your administrator.
