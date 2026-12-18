---
title: Synchronize an Insomnia project with Git
permalink: /how-to/synchronize-with-git/
content_type: how_to

description: Create a new Insomnia project and enable Git Sync.

products:
- insomnia

tech_preview: true

tags:
- collections
- mock-servers
- git

search_aliases:
  - git sync

prereqs:
    inline:
    - title: Git repository
      content: |
        When you create an Insomnia project with Git Sync, you can either add the repository now or later (if you're using Insomnia 11.5 or later). If you want to add the repository when you create the project, you can either use an existing repository with Insomnia content or an empty repository.
      icon_url: /assets/icons/git.svg

tldr:
    q: How can I push content from Insomnia to a Git repository?
    a: Create a remote Git repository and an Insomnia project with Git Sync. Select the Git provider and connect to the repository. In the project, click the button at the bottom of the left pane to see the Git Sync menu and push your changes.

faqs:
  - q: Why can I only see public repositories after connecting GitHub?
    a: |
      If you can see only public repositories but not private repositories, review your [GitHub App installation settings](https://github.com/apps/insomnia-desktop/installations/select_target).

      Insomnia uses the GitHub App integration. The app must be granted access to private repositories during installation.

      To verify repository access:

      1. Navigate to [Insomnia GitHub App](https://github.com/apps/insomnia-desktop).
      2. Click **Configure**.
      3. Select your account or organization.
      4. Under **Repository access**, confirm that:
         - **All repositories** is selected, or
         - The required private repositories are explicitly included.
      5. If you make changes, click **Save**.

      {:.info}
      > After updating the installation settings, disconnect and reconnect GitHub in Insomnia if the repositories still don't appear.
  - q: Which Personal Access Token should I use for Git Sync?
    a: |
      If you authenticate using a Personal Access Token (PAT), use a **fine-grained** PAT.

      Navigate to [Github Personal access tokens](https://github.com/settings/personal-access-tokens) and ensure that the token is configured to allow access to the repositories you want to sync.    
  - q: Why do I get a 403 error when committing?
    a: |  
      A **403 Forbidden** error usually indicates that Insomnia does not have access to the target repository.

      If you use GitHub, navigate to [Github applications](https://github.com/apps/insomnia-desktop) to ensure that the Insomnia GitHub App is installed and has access to the repository.
      
      {:.warning}
      > If you use a managed GitHub account that restricts GitHub App installation, use the **Git** tab and configure the repository with the generic Git workflow instead.
  - q: I tried the Insomnia beta version and then downgraded back to the release version. Why do I get a 'Could not find HEAD' error?
    a: |
      You haven't lost anything in your project, but after downgrading you need to specify which branch to use in your Git Sync project again. To fix the error:

      1. Open your project.
      2. Restart Insomnia.
      3. Open the Git menu in the bottom-left corner.
      4. Select your desired branch.

related_resources:
  - text: Storage options in Insomnia
    url: /insomnia/storage/
  - text: Git Sync
    url: /insomnia/git-sync/

---

## Create a project

{:.info}
> A Projects storage type isn't fixed. If you have an existing [cloud](/insomnia/storage/#cloud-sync) or [local](/insomnia/storage/#local-vault) project, you can also update it to use Git Sync from the projects **Settings** option.

1. In your Insomnia organization, click the **+** button under **PROJECTS** in the left pane.
1. In the **Project name** field, name your project.
1. In the **Type** field, click **Git Sync**.
1. Select whether you want to clone the repository from GitHub, GitLab, another Git remote, or a local folder:

{% capture sync %}
1. Click **Scan for files**.
1. Click **Clone Project**.
{% endcapture %}

{% navtabs "repo" %}

{% navtab "GitHub" %}
{% include how-tos/steps/insomnia-github.md %}
{{ sync }}
{% endnavtab %}

{% navtab "GitLab" %}
{% include how-tos/steps/insomnia-gitlab.md %}
{{ sync }}
{% endnavtab %}

{% navtab "Git" %}
{% include how-tos/steps/insomnia-git.md %}
{{ sync }}
{% endnavtab %}

{% navtab "Local folder" %}
{% include how-tos/steps/insomnia-git-local-folder.md %}
{% endnavtab %}

{% endnavtabs %}

If your Git repository already contains Insomnia content, you will be prompted to import the content to your project. You can also create the Git Sync project now and add a repository later. 

{:.info}
> {% new_in 13.6 %} If your Enterprise administrator made Git Sync projects discoverable, {{ site.insomnia }} can share your new project with the organization, and projects that other members shared appear greyed out in the sidebar. For more information, see [Discoverable Git Sync projects](/insomnia/storage/#discoverable-git-sync-projects).

{:.info}
> If the repository contains legacy Insomnia content prior to 11.0, Insomnia will convert this content to the new format introduced in newer versions.

## Commit and push the content to your repository

Once you've created content or made changes to existing content in your project, you can push the changes to your repository:

1. From the bottom of the left pane, click the name of the branch.
1. Click **Commit**.
1. Enter a commit message.
1. Stage changes by clicking the **+** button next to the changes that you want to commit to the repository and click **Commit**.
1. Click the name of the branch again and click **Push 1 Commit**.

Git status notifications appear at the bottom right corner of the window.

