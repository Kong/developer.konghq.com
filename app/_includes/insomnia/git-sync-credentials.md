1. Add your credentials in either of these locations:

   * The Git Sync project settings
   * **Preferences** > **Credentials**

1. Select the credentials for your Git repository. Insomnia supports these credential types:

   * **GitHub** and **GitLab**: Sign in to your account with OAuth.
   * **Access Token**: Use a personal access token from any Git provider, for example Bitbucket or Azure DevOps.
   * **System Git Credentials**: Use the credentials from the Git credential helper on your computer. For more information, see [System Git Credentials](#system-git-credentials).

{:.warning}
> Insomnia does not enforce secret protection in your repository. Use [private environments](/insomnia/environments/), external vaults, or repository scanners to manage sensitive data.

### Repository URLs

Git Sync connects to remote repositories over HTTPS only. Insomnia doesn't use SSH keys, so enter the HTTPS clone URL of your repository, not the SSH URL. For example, for Azure DevOps:

* Use `https://dev.azure.com/ORG/PROJECT/_git/REPO`.
* Don't use `git@ssh.dev.azure.com:v3/ORG/PROJECT/REPO`.

### System Git Credentials

With **System Git Credentials**, Insomnia doesn't store a token. When Insomnia needs to authenticate, it runs `git credential fill` and uses the credential that your Git credential helper returns. If the remote rejects that credential, Insomnia tells the helper to delete it and asks for a new one.

To use System Git Credentials, you need:

* Git installed on your computer.
* A credential helper configured in Git.
* A valid HTTPS credential for the repository host. Credential helpers match credentials by host, or by host and path if you set `credential.useHttpPath` in Git.

#### Git Credential Manager

You can use [Git Credential Manager (GCM)](https://github.com/git-ecosystem/git-credential-manager) as your credential helper, especially for Azure DevOps. GCM works with GitHub, GitLab, Bitbucket, and Azure DevOps.

To check that GCM is installed and configured, run:

```sh
git credential-manager --version
git config --get-all credential.helper
```

To install GCM, see the [GCM installation instructions](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/install.md).

{% new_in 13.5 %} With GCM, you can sign in from Insomnia without using a terminal:

* When a Git operation needs credentials, GCM opens a sign-in window or browser tab.
* After you sign in, Insomnia saves the credential in GCM, so you don't need to sign in again.
* If a saved credential has expired, Insomnia deletes it and asks you to sign in again.
* Background syncs only use saved credentials and never open a sign-in window. If a background sync can't authenticate, Insomnia asks you to sign in the next time you run a Git operation yourself.

#### Other credential helpers

Only GCM supports signing in from Insomnia. With other credential helpers, such as macOS Keychain, sign in once from a terminal so the helper stores a credential for the host. For example, run a Git command against the repository's HTTPS URL:

```sh
git ls-remote https://dev.azure.com/ORG/PROJECT/_git/REPO
```

When Git asks for a password, enter a personal access token. After this, Insomnia can use the stored credential.

### Azure DevOps

To use Git Sync with an Azure DevOps repository, use one of these authentication methods:

* **System Git Credentials with GCM** (recommended): Install [Git Credential Manager](#git-credential-manager) and navigate to **Credentials** > **System Git Credentials** in the preferences settings for the project.
* **Access Token**: Create an Azure DevOps [personal access token](https://learn.microsoft.com/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate) with the **Code (Read & Write)** scope, then add it as an **Access Token** credential.
* **System Git Credentials with another helper**: Store a personal access token in your system credential store from a terminal, as described in [Other credential helpers](#other-credential-helpers), then navigate to **Credentials** > **System Git Credentials** in the preferences settings for the project.
