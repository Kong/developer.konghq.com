---
title: Configure third-party Git credentials for Git Sync in Insomnia
content_type: how_to
permalink: /how-to/configure-third-party-git-credentials-git-sync/

products:
  - insomnia

description: Configure authentication and commit identity when using Git Sync in Insomnia.

tags:
  - git
  - git-sync

tldr:
  q: How do I configure Git credentials for Git Sync in Insomnia?
  a: Add your Git credentials in **Preferences > Credentials**, select a repository and branch, and confirm the author name and email used for commits.

faqs:
  - q: Where does Insomnia get Git credentials from?
    a: Insomnia uses the credential that you selected during Git Sync setup. If you navigate to **Credentials** > **System Git Credentials** in the preferences settings, Insomnia gets credentials from the Git credential helper on your computer.
  - q: Can Insomnia use my existing local Git configuration for authentication?
    a: |
      Yes. Navigate to **Credentials** > **System Git Credentials** in the preferences settings for the project. Insomnia runs `git credential fill` and uses the credential that your Git credential helper returns for the repository host. Insomnia doesn't use SSH keys, so the repository URL must use HTTPS.

      If authentication fails, check that Git is installed, that a credential helper is configured, and that you have access to the repository. For more information, see [System Git Credentials](/insomnia/storage/#system-git-credentials).
  - q: How do I use Git Sync with Azure DevOps?
    a: |
      Use the HTTPS clone URL of the repository, for example `https://dev.azure.com/ORG/PROJECT/_git/REPO`. To authenticate, navigate to **Credentials** > **System Git Credentials** in the preferences settings. You can also use an Azure DevOps personal access token with the **Code (Read & Write)** scope as an **Access Token** credential. For more information, see [Azure DevOps](/insomnia/storage/#azure-devops).
  - q: Why don’t my private repositories appear when configuring Git credentials?
    a: |
      Repository visibility depends on how you authenticate with GitHub.

      If you use the GitHub App integration, the app must be granted access to the required private repositories in GitHub. To verify your configuration, navigate to your [GitHub Installations](https://github.com/apps/insomnia-desktop/installations/select_target).

      If you use a Personal Access Token (PAT), use a fine-grained token and ensure that it includes access to the required private repositories. 
      
      {:.warning}
      > Classic tokens may not include repository access depending on how they were configured.

prereqs:
  inline:
    - title: Git repository access
      content: |
        Ensure that you have access to the Git repository and required permissions to both push and pull changes.
      icon_url: /assets/icons/git.svg   

related_resources:
  - text: Storage options in Insomnia
    url: /insomnia/storage/
  - text: Synchronize an Insomnia project with Git
    url: /how-to/synchronize-with-git/
---
Insomnia Git Sync lets you store and version Insomnia project data in an external Git repository. To push and pull changes, Insomnia requires credentials that authenticate with your Git provider. For example, GitHub, GitLab, Bitbucket, or Azure DevOps.

Insomnia connects to repositories over HTTPS only, so use the HTTPS clone URL of your repository. To use the credentials from the Git credential helper on your computer instead of adding a credential to Insomnia, navigate to **Credentials** > **System Git Credentials** in the preferences settings for the project. For more information, see [System Git Credentials](/insomnia/storage/#system-git-credentials).

You can configure Git credentials:
- In **Insomnia Preferences**
- During **Git Sync project setup**

## Add credentials in Preferences

Adding credentials in **Preferences** lets you reuse them across projects.
1. In Insomnia, click **Preferences**.
2. Click **Credentials**.
3. Under **Git Credentials**, click **Add Credential**.
4. Choose one of the following:
   - **GitHub**: Complete the OAuth flow.
   - **GitLab**: Complete the OAuth flow.
   - **Access Token**: Enter the required fields, such as base URL and access token. For Azure DevOps, use a personal access token with the **Code (Read & Write)** scope.
5. Click **Save Credential**.

Insomnia stores the credential and makes it available when creating or cloning Git Sync projects.

You don't need to add **System Git Credentials** in **Preferences**. It's always available in the credential list.

## Validation

To confirm that you've successfully configured your git credentials:
1. In the Insomnia application, in the **PROJECTS** panel, select the name of your branch.
1. Click **Repository Settings**.
1. Verify that your Git profile is present.