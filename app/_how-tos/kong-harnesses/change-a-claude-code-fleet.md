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
  ai-gateway: '2.2'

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
  konnect:
    - name: KONG_SSL_CERT
    - name: KONG_SSL_CERT_KEY
  inline:
    - title: jq
      icon_url: /assets/icons/code.svg
      include_content: md/ai-gateway/v2/prereqs/kong-harnesses-jq
    - title: Anthropic
      icon_url: /assets/icons/anthropic.svg
      include_content: md/ai-gateway/v2/prereqs/anthropic
    - title: "{{ site.claude_code }}"
      icon_url: /assets/icons/third-party/claude.svg
      include_content: md/ai-gateway/v2/prereqs/kong-harnesses-claude-code
    - title: A trusted certificate for the gateway
      position: before
      include_content: kong-harnesses/trusted-gateway-cert

tldr:
  q: How do I change a managed {{ site.claude_code }} fleet after the first rollout?
  a: |
    Run `kong-harnesses fleet build --record RECORD_FILE` with the flags of the change, such as `--claude-code-minimum` and `--claude-code-maximum` for a version range or `--model` for a new model.
    Test the new build on one computer in each policy group, then deploy it to the rest.

cleanup:
  inline:
    - title: Clean up kong-harnesses
      content: |
        Remove the build folders, the {{ site.claude_code }} settings that kong-harnesses added, and the profile:

        ```sh
        rm -rf earlier-build later-build
        kong-harnesses profile cleanup --client claude-code
        kong-harnesses profile delete "$PROFILE_NAME"
        ```

        `profile delete` asks you to type the profile name to confirm.
    - title: Clean up the local certificate
      include_content: kong-harnesses/trusted-gateway-cert-cleanup
    - title: Clean up {{site.ai_gateway}} resources
      include_content: cleanup/products/ai-gateway

---

Change a deployed fleet build by rebuilding it from its record, testing it on one computer, and deploying it to the rest of the group.
With a [gateway settings route](/kong-harnesses/gateway-settings-route/), change the profile instead: set the new model, or `requiredMinimumVersion` and `requiredMaximumVersion` in `clients.claude-code.settings`, and build again with `--claude-code-minimum`.

{:.info}
> If you already deployed a fleet build, set `PROFILE_NAME` to its profile and `RECORD_FILE` to its record file (`kong-harnesses-fleet-*.json`), and start at [Choose the change](#choose-the-change).

## Create the AI Auth Strategy

A change starts from a fleet build that your computers have now.
That build needs an AI Auth Strategy, an AI Model, a profile, and a key for each developer.

Create a `key-auth` [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/) that reads the key from the `Authorization` header or the `x-api-key` header:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/auth-strategies
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
  - 'Accept: application/json, application/problem+json'
body:
  display_name: Developer key auth
  name: developer-key-auth
  type: key-auth
  config:
    key_names:
      - Authorization
      - x-api-key
    header_auth_schemes:
      - Bearer
    key_in_header: true
    key_in_query: false
    hide_credentials: true
{% endkonnect_api_request %}
<!--vale on-->

## Create the AI Model

Create an [AI Model Provider](/ai-gateway/entities/ai-model-provider/) with your Anthropic key, and an [AI Model](/ai-gateway/entities/ai-model/) for `claude-haiku-5-5`, the earlier model:

{% entity_examples %}
ai_gateway_model_providers:
  - ref: anthropic
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    display_name: Anthropic
    name: anthropic
    type: anthropic
    config:
      auth:
        type: basic
        headers:
          - name: x-api-key
            value: !secret {source: !env ANTHROPIC_API_KEY}
ai_gateway_models:
  - ref: claude-haiku-5-5
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    display_name: claude-haiku-5-5
    name: claude-haiku-5-5
    type: model
    capabilities:
      - generate
    formats:
      - type: anthropic
    targets:
      - name: claude-haiku-5-5
        provider: anthropic
        config:
          type: anthropic
    access:
      auth_strategies:
        - developer-key-auth
    config:
      route:
        paths:
          - /
        model:
          body_param: model
          values:
            - claude-haiku-5-5
{% endentity_examples %}

## Create an AI Consumer and its key

An [AI Consumer](/ai-gateway/entities/ai-consumer/) identifies the developer at the gateway.
Create one, and an API key for it.

1. Create the AI Consumer:

   {% capture developer_consumer %}
   {% entity_examples %}
   ai_gateway_consumers:
     - ref: developer
       ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
       display_name: Developer
       name: developer
       type: api-key
       policies: []
   {% endentity_examples %}
   {% endcapture %}
   {{ developer_consumer | indent }}

1. Get the ID of the `developer` AI Consumer:

   ```sh
   export CONSUMER_ID="$(kongctl get ai-gateway consumers \
     --gateway-id "$AI_GATEWAY_ID" developer \
     --output json --jq '.id' --jq-raw-output \
     --pat "$KONNECT_TOKEN")"
   ```
   {: data-test-step="block"}

1. Create an API key for the AI Consumer, and save it in `KONG_HARNESSES_STATIC_KEY`, the variable that an `environment-key` profile reads:

   {% capture developer_credential %}
   <!--vale off-->
   {% konnect_api_request %}
   url: /v1/ai-gateways/$AI_GATEWAY_ID/consumers/$CONSUMER_ID/credentials
   status_code: 201
   method: POST
   headers:
     - 'Content-Type: application/json'
     - 'Accept: application/json, application/problem+json'
   body:
     display_name: Developer key
     name: developer-key
     type: api-key
   extract_body:
     - name: 'api_key'
       variable: KONG_HARNESSES_STATIC_KEY
   capture:
     - variable: KONG_HARNESSES_STATIC_KEY
       command: "jq -er '.api_key | strings'"
   {% endkonnect_api_request %}
   <!--vale on-->
   {% endcapture %}
   {{ developer_credential | indent }}

## Create the kong-harnesses profile

A kong-harnesses profile names the gateway, how developers sign in, and the model that {{ site.claude_code }} starts with.
It doesn't hold secrets.

The gateway origin is `https://localhost:8443`, the HTTPS port of the quickstart data plane.
An `environment-key` profile reads the key from `KONG_HARNESSES_STATIC_KEY`, so it needs no `login`.

Create a profile named `fleet-demo` with [`kong-harnesses profile create`](/kong-harnesses/profile/create/):

```sh
export PROFILE_NAME=fleet-demo
export GATEWAY_ORIGIN=https://localhost:8443
kong-harnesses profile create \
  --name "$PROFILE_NAME" \
  --sign-in environment-key \
  --gateway-origin "$GATEWAY_ORIGIN" \
  --model claude-haiku-5-5
```
{: data-test-step="block"}

## Create the earlier build

Build for Linux with [`kong-harnesses fleet build`](/kong-harnesses/fleet/build/), with a `--model` for the Opus family.
Then save the path of the record file, which a change starts from:

```sh
kong-harnesses fleet build \
  --profile "$PROFILE_NAME" \
  --platform linux \
  --executable /usr/bin/kong-harnesses \
  --no-policy \
  --model 'opus=claude-haiku-5-5' \
  --output-dir earlier-build
export RECORD_FILE="$(ls earlier-build/kong-harnesses-fleet-*.json)"
```
{: data-test-step="block"}

The build skips the checks that need your gateway when it can't read the model list, and says so.

## Choose the change

{% table %}
columns:
  - title: Change
    key: change
  - title: "`CHANGE_FLAGS`"
    key: flags
  - title: Before you rebuild
    key: before
rows:
  - change: "Limit the {{ site.claude_code }} versions"
    flags: "`--claude-code-minimum OLDEST_VERSION --claude-code-maximum NEWEST_VERSION`"
    before: "Choose [the range](#limit-the-claude-code-versions) from releases that you tested."
  - change: "Move to a new model"
    flags: "`--model 'FAMILY=NEW_MODEL_ID'`"
    before: "[Create the new AI Model](#move-to-a-new-model)."
  - change: "Undo an earlier choice"
    flags: "The flag in [Undo an earlier choice](#undo-an-earlier-choice)"
    before: "None."
{% endtable %}

### Limit the {{ site.claude_code }} versions

{{ site.claude_code }} refuses to start outside the range, and updates only to releases inside it.
Use releases that you tested through {{ site.ai_gateway }}, in the form that `claude --version` prints.
`--claude-code-minimum` takes `2.1.278` or later, and `--claude-code-maximum` takes `2.1.285` or later.
{{ site.claude_code }} 2.1.285 added the `allowedProviders` managed setting, which limits the API providers a computer may use.
{{ site.claude_code }} can update to any release inside the range, so test those releases too.
If the current range doesn't permit a release in the new range, install that release on each computer in the same maintenance window as the new build.

### Move to a new model

Create the new model as a separate [AI Model](/ai-gateway/entities/ai-model/) that has the same settings as the earlier one.
It uses the AI Model Provider and the AI Auth Strategy of the earlier AI Model, and `claude-sonnet-5-5` is the new model name:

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
        - developer-key-auth
    config:
      route:
        paths:
          - /
        model:
          body_param: model
          values:
            - claude-sonnet-5-5
{% endentity_examples %}

Save the new model name:

```sh
export NEW_MODEL_ID=claude-sonnet-5-5
```
{: data-test-step="block"}

Copy the `access` settings, [AI Policies](/ai-gateway/entities/ai-model/#attach-ai-policies), and `config` of the earlier AI Model, because the fleet sends requests to the earlier path.

Give the new AI Model its own `config.route.model` value.

Keep the earlier AI Model until no client uses it.
A session fails when {{ site.ai_gateway }} doesn't serve its model.

`--model 'FAMILY=NEW_MODEL_ID'` moves one model family to the new model:

* `FAMILY` is `opus`, `sonnet`, `haiku`, or `fable`.
* `NEW_MODEL_ID` is the `config.route.model` value of the new AI Model.

Pass the flag once for each family you change, and pass every `--model` of the earlier build again.
A family without a `--model` uses the profile's model.

If the new model needs a newer {{ site.claude_code }} release, [limit the versions](#limit-the-claude-code-versions) in the same rebuild.

### Undo an earlier choice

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

{% include kong-harnesses/fleet-rebuild.md change='--model "opus=claude-haiku-5-5" --model "sonnet=$NEW_MODEL_ID"' policy="--no-policy" folder="later-build" %}

Without a connection to the gateway, `fleet build` still builds, skips the checks that need the gateway, such as the model list, and says so.

## Test the build on one computer

On one managed computer in each policy group:

1. Note the release that `claude --version` prints, so you can put it back.
   For a new range, install a release inside it.
1. For a new model, start a session with `claude -n TEST_SESSION`, and leave it open.
1. Deploy only the build in `later-build` to the test computer, or assign the new MDM policy only to it.
1. Run `kong-harnesses doctor --profile "$PROFILE_NAME" --client claude-code`, and confirm the new build ID.
   `doctor` names a build ID only on a computer that has the build.
1. Send a prompt in a new session.
   For a new model, also send one in the open session, then run `/model FAMILY` and `/status` in the new session to confirm `NEW_MODEL_ID`, and find the request in the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger).

If a test fails, put the test computer back on the earlier build.

## Deploy the build to the other computers

{% include kong-harnesses/fleet-deploy-rest.md pin=true %}

If `/status` still shows the earlier model after a restart, ask the developer to run `/model FAMILY`.
After a model change, remove the earlier AI Model once the [Events debugger](/ai-cost-management/analytics-and-debugging/#events-debugger), filtered by **Model**, stops showing requests for it.

## Validate

Check the new build folder:

{% validation custom-command %}
command: kong-harnesses fleet check later-build
expected:
  return_code: 0
render_output: false
{% endvalidation %}

The command prints the following and exits with `0`:

```text
Machine settings : checked
Desktop settings : checked
```

Confirm that the settings of the build name the new model:

{% validation custom-command %}
command: jq -e --arg model "$NEW_MODEL_ID" '.env.ANTHROPIC_DEFAULT_SONNET_MODEL == $model' "$(find later-build -path '*managed-settings.d/kong-harnesses.json')"
expected:
  return_code: 0
render_output: false
{% endvalidation %}

The command prints `true`.
If it prints `false`, the build doesn't name the new model, and the command exits with a non-zero code.

Confirm that the record of the build holds the new model:

{% validation custom-command %}
command: jq -e --arg model "$NEW_MODEL_ID" '.models.sonnet == $model' later-build/kong-harnesses-fleet-*.json
expected:
  return_code: 0
render_output: false
{% endvalidation %}

The command prints `true`.

Confirm that {{ site.ai_gateway }} serves the new model for the AI Consumer key:

{% validation custom-command %}
command: >-
  curl -sS -o /dev/null -w '%{http_code}' "$GATEWAY_ORIGIN/v1/messages"
  -H "x-api-key: $KONG_HARNESSES_STATIC_KEY"
  -H 'anthropic-version: 2023-06-01'
  -H 'content-type: application/json'
  -d "{\"model\":\"$NEW_MODEL_ID\",\"max_tokens\":16,\"messages\":[{\"role\":\"user\",\"content\":\"Reply with: ok\"}]}"
expected:
  return_code: 0
  message: "200"
render_output: false
{% endvalidation %}

The command prints the HTTP status code `200`, without a trailing newline.
