---
title: Enterprise account management

description: Learn how to manage your {{ site.insomnia }} Enterprise account.

content_type: reference
layout: reference
breadcrumbs: 
  - /insomnia/
  - /insomnia/enterprise/
products:
    - insomnia
search_aliases:
  - insomnia enterprise

tier: enterprise
related_resources:
  - text: Enterprise
    url: /insomnia/enterprise/
  - text: Enterprise user management
    url: /insomnia/enterprise-user-management/
  - text: Get started with {{ site.insomnia }} Enterprise
    url: /insomnia/enterprise-onboarding/

faqs:
  - q: How do I know what type of user I am?
    a: |
      In [{{ site.insomnia }} Admin](https://app.insomnia.rest/app/home), from the user drop-down menu, view the badge below your name and email address. There are three badges:
      - Owner: Owners have full administrative control. Owners manage organization settings, billing, authentication methods, user access, and security features. Each organization must have at least one owner.
      - Co-owner: Co-owners have nearly the same administrative capabilities as owners and can help manage users and organization settings. Co-owners exist to ensure continuity if the owner becomes unavailable. For reliability and access recovery, we strongly recommend always having at least one co-owner.
      - Member: Members access and work within projects assigned to them, based on the permissions granted by an owner or a co-owner. Members can't manage organization-wide settings, billing, or authentication configuration.
  - q: What happens if I enable both Domain Lock and Domain Capture on my account?
    a: |
      If you enable both Domain Capture and Domain Lock, Domain Capture takes priority for new sign-ups. New users that sign up with a verified company email domain are automatically added to the Enterprise organization and assigned a license, as long as license seats are available.

      {{ site.insomnia }} enforces Domain Lock in the following cases:
      - Existing users with a verified email domain who are not already part of the Enterprise organization must still be explicitly invited.
      - When no license seats are available, {{ site.insomnia }} blocks new sign-ups with that domain unless an administrator invites the user.     

---

## Enable Enterprise membership

To upgrade your account to the Enterprise plan:
1. Contact the [sales team](https://insomnia.rest/pricing/contact) to get an activation code.
1. In [{{ site.insomnia }} Admin](https://app.insomnia.rest/app/home), click **Plan & billing**, then click **Enter Activation Code** at the bottom and enter your activation code.

{:.info}
> **Notes**:
> * Activation codes are single-use. The first user who enters the activation code activates the Enterprise plan for the account and then consequently becomes the [Owner](/insomnia/terminology/#user-roles).
> * You can only use one activation at a time. If you've received more than one code, always use the newest one. If you have any issues, reach out to your Customer Success Manager.

If you have requested to increase the number of seats in your instance, you should get a new activation code. Follow the same steps to update your instances with the new seats.

## Add domains

You can use domains in your {{ site.insomnia }} Enterprise account to manage users.

To create a domain:
{% include insomnia/new-domain.md %}

Once the domain is verified, you can configure its settings to control users with email addresses in that domain.

### Domain capture

{% include insomnia/domain-capture.md %}

### Domain lock

Use domain lock to remove access to your {{ site.insomnia }} Enterprise account for existing Essentials users and uninvited new users.

To enable domain lock, navigate to [**Enterprise tools** > **Domains**](https://app.insomnia.rest/app/enterprise/domains/list), specify the domain, and then click the **Lock** toggle.

When you enable domain lock on a specific domain, all users from that domain will no longer be able to access your organization's {{ site.insomnia }} Enterprise account. For example:
- **Existing users without an Enterprise invite:** Ariel is an existing Essentials user and wasn’t invited to the Enterprise account. Now, when `Ariel@oldkong.com` attempts to sign in to {{ site.insomnia }} with that address, she won't have access to the Enterprise account.
- **Users without an account, but with a matching email domain:** George doesn't have an {{ site.insomnia }} account, but has an email address `george@DomainLockExample.com`. When George creates an {{ site.insomnia }} account, the domain lock blocks his sign-in, which means that he can't access the {{ site.insomnia }} Enterprise account or its features.

{:.info}
> If you enable both domain capture and domain lock on the same verified domain in {{ site.insomnia }}, then domain capture takes priority for new sign-ups and overrides domain lock.

### Invite control
Use invite control to specify which domains can receive invitations to your Enterprise organizations.

To configure invite control, navigate to **Policies** > [**Invites**](https://app.insomnia.rest/app/enterprise/policies/invite) and define the rules to apply to your organizations.

You can set your preference for allowing invitations from the following domain types:
- **All domains**: Invites to any email domain are accepted which includes personal addresses.
- **Only verified domains**: Invites are restricted to domains already added and verified in the Domains section of Enterprise tools.
- **Custom domains**: Invites are limited to manually specified domains or sub‑domains for a specific organization, even if those domains are not globally verified.

## Manage storage

{% include insomnia/enterprise-storage.md %}

## Enforce hiding confidential values

{% new_in 13.5 %} Enterprise administrators can require every user in the account to hide [confidential values](/insomnia/environments/#confidential-variables) in previews and the console. To enforce this, navigate to **Policies** > [**Governance**](https://app.insomnia.rest/app/enterprise/policies/governance) > **Security** and enable the setting.

When the setting is enforced, the **Hide Confidential values in Preview/Console** preference in the {{ site.insomnia }} app is turned on and locked, and shows **Enforced by your organization**.

{:.info}
> Users can still remove the confidential marking from an environment variable, so the enforcement can't guarantee that environment variables stay hidden. Values from [external vaults](/insomnia/external-vault/) are always treated as confidential, so they stay hidden. To keep a value hidden across your organization, store it in an external vault.

## Discoverable Git Sync projects

{% new_in 13.6 %} Enterprise administrators can let members discover the [Git Sync projects](/insomnia/storage/#discoverable-git-sync-projects) that other members create in an organization. A discoverable project shares its name and Git repository with the organization, so other members can connect to it with their own Git credentials. Git credentials are still required, and the Git provider controls access to the repository.

To configure this policy, navigate to **Policies** > [**Git Sync**](https://app.insomnia.rest/app/enterprise/policies/git) and, under **Help members discover Git projects?**, select one of the following options:
* **No, members set up each repository themselves** (default): Git Sync projects stay on each member's computer. Each member must create a project and connect it to the repository. If you switch back to this option, projects that were already shared are hidden from members.
* **Yes, if the project creator says so**: When a member creates a Git Sync project for a repository that isn't shared in the organization yet, {{ site.insomnia }} asks whether to share it with the organization.
* **Yes, for all new projects**: Every new Git Sync project for a repository that isn't shared in the organization yet is shared with all members of that organization. The creator isn't asked.

The policy applies to every organization in the account. Enabling it shares only projects that members create from then on, not projects that already exist.

## Manage co-owners

The owner of an {{ site.insomnia }} Enterprise account can invite other users to be co-owners of the account.

### Add a co-awner

1. [Invite](/insomnia/organizations/#invite-users-to-your-organization) the user to your an organization in your Enterprise account.
1. Once they have accepted the invitation, go to [**Co-owners**](https://app.insomnia.rest/app/enterprise/co-owners), search for the user's email address and select a role, then click **Invite**.

{:.decorative}
> You must identify and add a co-owner to your account to ensure that the account is accessible and operational, even if an owner leaves.

### Remove a co-owner

When you remove a co-owner, you choose the level of access they keep as a
regular user of the account:

- **Keep as a member**: The user remains a member of every organization in the account.
- **Remove from organizations**: The user loses access to all organizations. You can [invite them back](/insomnia/organizations/#invite-users-to-your-organization) later from **Organizations**.