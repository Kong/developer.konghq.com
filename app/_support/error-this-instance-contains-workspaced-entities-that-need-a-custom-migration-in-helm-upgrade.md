---
title: "Error: This instance contains workspaced entities that need a custom migration in Helm upgrade"
content_type: support
description: "If this error appears during a Helm upgrade, it usually means you are using an older chart version; update the Helm repo and rerun the upgrade."
products:
  - kic
works_on:
  - on-prem
  - konnect

tags:
  - helm
  - upgrade
tldr:
  q: "Why does my Helm upgrade fail with `This instance contains workspaced entities that need a custom migration`?"
  a: |
    If this error appears during a `helm upgrade`, it usually means you are using an older Helm chart version.
    Update the Helm repo locally with `helm repo update`, then rerun the upgrade.
related_resources:
  - text: Kong Helm Chart documentation
    url: https://github.com/Kong/charts#documentation
---

## Problem

When running a Helm upgrade, you encounter the following error:

```
This instance contains workspaced entities that need a custom migration.
please use the provided helpers to migrate them:
kong migrations upgrade-workspace-table vaults_beta
Error: nginx not running in prefix: /tmp/tmp.okiPjN Run with --v (verbose) or --vv (debug) for more details
```
{:.no-copy-code.wrap}

## Solution

1. Make sure the Helm repo is updated locally:

   ```bash
   helm repo update
   ```

2. Then proceed with the Helm upgrade:

   ```bash
   helm upgrade kong-test -f values.yaml kong/kong --set migrations.preUpgrade=true --set migrations.postUpgrade=false
   ```

You can find more information about the Helm upgrade in the [Kong Helm Chart documentation](https://github.com/Kong/charts#documentation).
