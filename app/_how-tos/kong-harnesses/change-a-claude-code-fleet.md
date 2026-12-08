---
title: Change a {{ site.claude_code }} fleet
content_type: how_to
permalink: /kong-harnesses/change-a-claude-code-fleet/
breadcrumbs:
  - /kong-harnesses/

description: Change a deployed {{ site.claude_code }} fleet build, such as its version range or its model, test the change on one computer, and deploy it to the rest.

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kong-harnesses
  - kongctl

automated_tests: false

min_version:
  ai-gateway: '2.3'

entities:
  - ai-model

tags:
  - ai
  - anthropic

related_resources:
  - text: Plan a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/fleet-build-options/
  - text: Serve {{ site.claude_code }} fleet settings from a gateway settings route
    url: /kong-harnesses/gateway-settings-route/
  - text: Remove a {{ site.claude_code }} fleet build with kong-harnesses
    url: /kong-harnesses/remove-a-claude-code-fleet-build/
  - text: "{{ site.claude_code }} model configuration"
    url: https://code.claude.com/docs/en/model-config

prereqs:
  inline:
    - title: A fleet build
      content: |
        Roll out {{ site.claude_code }} with `kong-harnesses fleet build`.
        Keep the record file of that build (`kong-harnesses-fleet-*.json`) and the policy that your computers get now.

tldr:
  q: How do I change a managed {{ site.claude_code }} fleet after the first rollout?
  a: |
    Run `kong-harnesses fleet build --record RECORD_FILE` with the flags of the change, such as `--claude-code-minimum` and `--claude-code-maximum` for a version range or `--model` for a new model.
    Test the new build on one computer in each policy group, then deploy it to the rest.
---

Every change to a deployed fleet build is a rebuild from the record of that build, which you test on one computer and then deploy to the others.
This page is for a build without a gateway settings route.
With a [gateway settings route](/kong-harnesses/gateway-settings-route/), set the new model, or `requiredMinimumVersion` and `requiredMaximumVersion` in the `clients.claude-code.settings` of the profile, and build again with `--claude-code-minimum`.

## Choose the change

Pass the flags of your change to the rebuild as `CHANGE_FLAGS`:

{% table %}
columns:
  - title: Change
    key: change
  - title: "`CHANGE_FLAGS`"
    key: flags
rows:
  - change: "[Limit the {{ site.claude_code }} versions](#limit-the-claude-code-versions)"
    flags: "`--claude-code-minimum OLDEST_VERSION --claude-code-maximum NEWEST_VERSION`"
  - change: "[Move to a new model](#move-to-a-new-model)"
    flags: "`--model 'FAMILY=NEW_MODEL_ID'`"
  - change: "[Undo an earlier choice](#undo-an-earlier-choice)"
    flags: "The flag that reverts it."
{% endtable %}

### Limit the {{ site.claude_code }} versions

{{ site.claude_code }} updates itself, so a release that you haven't tested can install on every managed computer.
A [kong-harnesses](/kong-harnesses/) fleet build sets a version range in the managed settings.
{{ site.claude_code }} refuses to start outside the range, and it updates only to releases inside the range.

Choose `OLDEST_VERSION` and `NEWEST_VERSION` from the {{ site.claude_code }} releases that you tested through {{ site.ai_gateway }}.
Use the three-number form that `claude --version` prints, for example `2.1.285`.

{% table %}
columns:
  - title: Bound
    key: bound
  - title: Rule
    key: rule
  - title: Why
    key: why
rows:
  - bound: "`OLDEST_VERSION`"
    rule: "`2.1.285` or later."
    why: "A release earlier than `2.1.163` ignores version bounds. A release earlier than `2.1.285` doesn't keep every session on the gateway."
  - bound: "`NEWEST_VERSION`"
    rule: "`2.1.285` or later."
    why: "{{ site.claude_code }} can update to any release inside the range, so test the releases between the bounds too."
{% endtable %}

To limit the fleet to one release, use the same version for both bounds.

{:.warning}
> **Check the current range before you install a release:** {{ site.claude_code }} refuses to start when its release is outside the range that applies.
> If the range in the current policy does not permit a release in the new range, install that release on each computer in the same maintenance window as the new build.

### Move to a new model

When Anthropic releases a new Claude model, your managed {{ site.claude_code }} computers keep using the earlier model until you move them.
You add the new model to {{ site.ai_gateway }}, and then rebuild the fleet with the new model name.
Developers switch the next time they restart {{ site.claude_code }}, so active sessions keep working.

Create the new model as a separate [AI Model](/ai-gateway/entities/ai-model/) that has the same settings as the earlier one.
Replace `anthropic` and `okta-oidc` with the AI Model Provider and AI Auth Strategy of your earlier AI Model, and `claude-sonnet-5-5` with the new model name:

<!-- TODO: Test this entity on a {{site.konnect_short_name}} AI Gateway before publishing. -->

{% entity_examples %}
ai_gateway_models:
  - ref: new-model
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    display_name: claude-sonnet-5-5
    name: claude-sonnet-5-5
    type: model
    capabilities:
      - generate
    formats:
      - type: anthropic
    targets:
      - name: claude-sonnet-5-5
        provider: anthropic
        config:
          type: anthropic
    access:
      auth_strategies:
        - okta-oidc
    config:
      route:
        paths:
          - /
        model:
          body_param: model
          values:
            - claude-sonnet-5-5
{% endentity_examples %}

Match the earlier AI Model in three more ways:

* Copy its other `access` settings, such as `access.acls`, and attach the same [AI Policies](/ai-gateway/entities/ai-model/#attach-ai-policies), such as guardrails and rate limits.
* Copy `config.route.paths` and the rest of `config`, such as `response_streaming`, from the earlier AI Model.
  The fleet sends requests to the path of the earlier AI Model, such as `/claude-code-sso` in the [Claude Code SSO cookbook](/cookbooks/claude-code-sso/), so a new AI Model on another path gets none of them.
* Give the new AI Model its own `config.route.model` value, so each model gets its own requests.

{:.warning}
> **Keep the earlier AI Model active:** Do not remove it until every policy group has the new build and no client sends requests to it.
> A {{ site.claude_code }} session fails when {{ site.ai_gateway }} does not serve its model.

Rebuild with `--model 'FAMILY=NEW_MODEL_ID'`, where:

* `FAMILY` is the {{ site.claude_code }} model family to move: `opus`, `sonnet`, `haiku`, or `fable`. To move more than one family, repeat the option.
* `NEW_MODEL_ID` is one of the `values` in `config.route.model` of the new AI Model. In the example it matches the AI Model name, but the two can differ.

If the earlier build set `--model` for a family that you don't name, `fleet build` refuses until you pass that option again.
A family with no earlier `--model` gets the model that the profile uses now, which can differ from the earlier one.

If the new model needs a newer {{ site.claude_code }} release, [limit the versions](#limit-the-claude-code-versions) in the same rebuild.
Find the earliest release in [Model configuration](https://code.claude.com/docs/en/model-config).

### Undo an earlier choice

To change a deployed build, pass the `kong-harnesses-fleet-*.json` record that it wrote with `--record`.
If the earlier build kept your Desktop settings, pass `--desktop-policy` again.
A rebuild fails when it drops a choice that the record holds, so pass the same flag again, or revert it:

{% table %}
columns:
  - title: Earlier flag
    key: earlier
  - title: To revert
    key: revert
rows:
  - earlier: "`--model`"
    revert: "Pass `--profile-models`, and leave out the family's `--model`."
  - earlier: "`--mcp-servers`"
    revert: >-
      From `any`, pass `allowlist` or `exclusive`.
      From `exclusive`, [remove the build](/kong-harnesses/remove-a-claude-code-fleet-build/) and start a new one without `--record`.
  - earlier: "`--claude-code-minimum`, `--claude-code-maximum`"
    revert: "Pass `--claude-code-any-version`."
  - earlier: "`--host-settings merge`"
    revert: "Pass `--host-settings ignore`, and make sure no policy source sets `parentSettingsBehavior` to `merge`."
  - earlier: "`--wsl inherit`"
    revert: "Pass `--wsl ignore`, and make sure no Windows administrator source enables `wslInheritsWindowsSettings`."
  - earlier: "`--mcp-url`, `--mcp-command`"
    revert: "Pass `--gateway-mcp-only` to drop the entries you don't list."
{% endtable %}

## Rebuild the managed settings

{% include kong-harnesses/fleet-rebuild.md change="CHANGE_FLAGS" %}

Without a connection to the gateway, `fleet build` still builds, skips the checks that need the gateway, such as the model list, and says so.

## Test the build on one computer

### Test a version range

Test the build on one managed computer in each policy group:

1. Run `claude --version` to note the current release, so you can put it back if a test fails.
   If that release is outside the new range, install a release from `OLDEST_VERSION` to `NEWEST_VERSION`.
1. Deploy only the build in `NEW_FOLDER` to the test computer.
   For an MDM build, assign the new MDM policy only to the test computer.
1. Run `kong-harnesses doctor --profile PROFILE_NAME --client claude-code` and confirm the new build ID.
1. Start {{ site.claude_code }} with `claude`, send a prompt, and confirm that it replies.

If a test fails, put the test computer back on the earlier build.

### Test a new model

Test the build on one managed computer in each policy group:

1. Start a session with `claude -n TEST_SESSION`, run `/model FAMILY`, and run `/status` to confirm that it shows the earlier model.
   Send a prompt, and leave the session open.
1. In another terminal, deploy only the build in `NEW_FOLDER` to the test computer.
   For an MDM build, assign the new MDM policy only to the test computer.
1. Run `kong-harnesses doctor --profile PROFILE_NAME --client claude-code` and confirm the new build ID.
1. Send another prompt in the open session to confirm that {{ site.claude_code }} replies.
   Then exit, resume with `claude --resume TEST_SESSION`, and run `/status` to confirm that the session no longer uses the earlier model.
1. Start a new session with `claude`, run `/model FAMILY`, and run `/status` to confirm that it shows `NEW_MODEL_ID`.
   Send a prompt, and confirm in the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger) that the new model served the request.

If a test fails, put the test computer back on the earlier build.

## Deploy the build to the other computers

{% include kong-harnesses/fleet-deploy-rest.md pin=true %}

Developers get the new model when they restart {{ site.claude_code }}.
If `/status` still shows the earlier model, ask them to run `/model FAMILY`.

## Remove the earlier AI Model

When every policy group has the new build, check the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger), filtered by **Model**.
After the Events debugger stops showing new requests for the earlier model, remove the earlier AI Model from {{ site.ai_gateway }}.

## Validate

On a managed computer, run [`kong-harnesses doctor`](/kong-harnesses/doctor/):

{% validation custom-command %}
command: kong-harnesses doctor --profile PROFILE_NAME --client claude-code
expected:
  return_code: 0
render_output: false
{% endvalidation %}

The command exits with code `0`, and its output names the build ID of the build that you deployed.
Then check that `claude --version` prints a release from `OLDEST_VERSION` to `NEWEST_VERSION`, or start {{ site.claude_code }} and run `/status` to confirm that it shows `NEW_MODEL_ID`.
