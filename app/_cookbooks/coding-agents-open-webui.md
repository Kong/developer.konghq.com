---
title: "AI Tool Integration: Open WebUI"
description: Point Open WebUI at {{site.ai_gateway_name}} with explicit Model IDs.
url: "/cookbooks/coding-agents-open-webui/"
content_type: cookbook
layout: cookbook
products:
  - ai-gateway
tools:
  - kongctl
works_on:
  - konnect
min_version:
  ai-gateway: '2.4'
categories:
  - agents
  - llm
  - access-control
featured: false
popular: false
prereqs:
  skip_product: true
  skip_tool: true
  inline:
    - title: "{{site.konnect_product_name}}"
      content: |
        This tutorial uses {{site.konnect_product_name}}. The {{site.ai_gateway}} [quickstart script](https://get.konghq.com/ai) provisions a recipe-scoped {{site.ai_gateway}} and local data plane.

        1. Create a new personal access token by opening the [{{site.konnect_short_name}} PAT page](https://cloud.konghq.com/global/account/tokens) and selecting **Generate Token**.
        1. Export your token. You reuse the same token later for kongctl commands:

           ```bash
           export KONNECT_TOKEN='YOUR_KONNECT_PAT'
           ```

        1. Set the recipe-scoped {{site.ai_gateway}} name and run the quickstart script:

           ```bash
           export KONNECT_CONTROL_PLANE_NAME='coding-agents-open-webui-recipe'
           curl -Ls https://get.konghq.com/ai | bash -s -- -k $KONNECT_TOKEN
           ```

           This provisions an {{site.ai_gateway}} named `coding-agents-open-webui-recipe`, a local data plane connected to it, and prints `export` lines for the rest of the session vars, including `AI_GATEWAY_ID`. Paste those into your shell when prompted.
    - title: kongctl
      content: |
        This tutorial uses [kongctl](/kongctl/) to manage {{site.ai_gateway}} configuration.

        1. Install **kongctl** from the [kongctl documentation](/kongctl/).
        1. Verify it's installed:

           ```bash
           kongctl version
           ```
    - title: Docker
      icon_url: /assets/icons/third-party/docker.svg
      content: |
        This tutorial runs Open WebUI in a container with Docker Compose.

        1. Install [Docker](https://docs.docker.com/get-started/get-docker/) with the Compose plugin.
        1. Verify that Compose is installed:

           ```bash
           docker compose version
           ```
    - title: AI Credentials
      content: |
        Pick the provider you want to route to and export its credentials. The provider's tab in [Apply the Kong configuration](#apply-the-kong-configuration) reads these variables.

        {% navtabs "Providers" %}
        {% navtab "OpenAI" %}
        1. [Create an OpenAI account](https://auth.openai.com/create-account).
        1. [Get an API key](https://platform.openai.com/api-keys).
        1. Export the API key:

           ```sh
           export OPENAI_TOKEN='Bearer sk-YOUR-KEY'
           ```
        {% endnavtab %}
        {% endnavtabs %}
overview: |
  Put {{site.ai_gateway_name}} between Open WebUI and OpenAI, so that the organization's OpenAI key stays in Kong and each Open WebUI deployment authenticates with its own key that you can revoke. You'll set up:

  * An AI Consumer key that Open WebUI sends as a standard Bearer token
  * A Key Auth AI Auth Strategy that reads the AI Consumer key from the Bearer token
  * An AI Model that accepts one model ID, which you list in the Open WebUI connection settings
---

## What this cookbook solves

Most teams connect Open WebUI directly to OpenAI with the organization's API key in each deployment, which causes the following problems:

{% table %}
columns:
  - title: Problem
    key: problem
  - title: Solution
    key: solution
rows:
  - problem: "Open WebUI saves the connection's API key in its own database ([`OPENAI_API_KEYS` is a persistent setting](https://docs.openwebui.com/reference/env-configuration/)), so each instance, volume, and backup holds a credential that bills the organization's account."
    solution: "The AI Model Provider keeps the OpenAI key in Kong. Open WebUI holds only an AI Consumer key, and Kong sends the OpenAI key upstream."
  - problem: "Each deployment uses the same key, so the provider bill is one line item, and you can't revoke one deployment without rotating the key everywhere."
    solution: "The Key Auth AI Auth Strategy authenticates each deployment as an AI Consumer. Kong rejects a missing or unknown key with `401` before any upstream call, and deleting one credential revokes one deployment."
  - problem: "OpenAI-compatible clients send the API key only as `Authorization: Bearer <key>`, so a gateway in front of them has to accept that header without client changes."
    solution: "The Key Auth AI Auth Strategy reads the AI Consumer key from `Authorization: Bearer <key>`, so Open WebUI keeps its standard connection settings."
  - problem: "Open WebUI fills its model selector from the backend's `/models` endpoint, and [some OpenAI-compatible backends don't serve it](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible)."
    solution: "The AI Model accepts one model ID, `CHAT_MODEL`, and Kong serves that ID in a [model list](/ai-gateway/model-list/) at `/coding-agents/models`. The selector shows exactly what Kong serves."
{% endtable %}

## Try it out

Apply the configuration, connect Open WebUI to Kong, then send requests with and without the AI Consumer key and chat from the browser.

### Apply the Kong configuration

The configuration creates an AI Model Provider with the organization's OpenAI key, a Key Auth AI Auth Strategy that reads the AI Consumer key from a Bearer token, an AI Consumer with an API key, and an AI Model on `/coding-agents`. A kongctl namespace scopes every resource, so you can remove this configuration without affecting anything else on the same {{site.ai_gateway}}. See the [kongctl documentation](/kongctl/) for more on namespaces.

Adopt the quickstart {{site.ai_gateway}} into a kongctl namespace so that kongctl can manage it. Adoption adds the `KONGCTL-namespace` label to the {{site.ai_gateway}}:

```bash
kongctl adopt ai-gateway "${KONNECT_CONTROL_PLANE_NAME}" \
  --namespace "${KONNECT_CONTROL_PLANE_NAME}" \
  --pat "${KONNECT_TOKEN}"
```

Generate the AI Consumer's API key. Open WebUI sends this key to Kong instead of an OpenAI key. The credential's `api_key` field is write-only, so its value must come from an environment variable:

```bash
export CONSUMER_API_KEY="coding-agents-demo-$(openssl rand -hex 8)"
```

Select your provider. The tab exports `CHAT_MODEL`, the only model ID that the AI Model accepts and the model that Kong requests from OpenAI, then applies the configuration. Provider credentials come from the prerequisites.

{% navtabs "Providers" %}
{% navtab "OpenAI" %}

Export the model env var:

```bash
export CHAT_MODEL='gpt-4o-mini'
```

Apply the Kong configuration:

```bash
cat <<'EOF' > kong-recipe.yaml
_defaults:
  kongctl:
    namespace: coding-agents-open-webui-recipe
ai_gateway_model_providers:
- ref: coding-agents-openai-provider
  ai_gateway: !lookup {id: !env 'AI_GATEWAY_ID'}
  name: coding-agents-openai-provider
  display_name: coding-agents-openai
  type: openai
  config:
    auth:
      type: basic
      headers:
      - name: Authorization
        value: !secret {source: !env 'OPENAI_TOKEN'}
ai_gateway_auth_strategies:
- ref: coding-agents-key-auth
  ai_gateway: !lookup {id: !env 'AI_GATEWAY_ID'}
  name: coding-agents-key-auth
  display_name: coding-agents key auth
  type: key-auth
  config:
    key_names:
    - Authorization
    header_auth_schemes:
    - Bearer
    hide_credentials: true
ai_gateway_consumers:
- ref: coding-agents-consumer
  ai_gateway: !lookup {id: !env 'AI_GATEWAY_ID'}
  name: coding-agents-consumer
  display_name: coding-agents demo consumer
  type: api-key
  credentials:
  - ref: coding-agents-credential
    name: coding-agents-credential
    display_name: coding-agents demo API key
    type: api-key
    api_key: !secret {source: !env 'CONSUMER_API_KEY'}
ai_gateway_models:
- ref: coding-agents-openai
  ai_gateway: !lookup {id: !env 'AI_GATEWAY_ID'}
  name: coding-agents-openai
  display_name: coding-agents (OpenAI-compatible)
  type: model
  formats:
  - type: openai
  capabilities:
  - generate
  access:
    auth_strategies:
    - coding-agents-key-auth
  config:
    max_request_body_size: 16777216
    response_streaming: allow
    logging:
      payloads: true
    route:
      paths:
      - /coding-agents
      protocols:
      - http
      - https
      methods:
      - POST
      - GET
      - OPTIONS
      strip_path: true
      model:
        body_param: model
        values:
        - !env 'CHAT_MODEL'
  targets:
  - name: !env 'CHAT_MODEL'
    provider: coding-agents-openai-provider
    config:
      type: openai
EOF

kongctl apply -f kong-recipe.yaml -o text --auto-approve --pat "${KONNECT_TOKEN}"

rm -f kong-recipe.yaml
```
{: data-test-step="block" .collapsible }

{% endnavtab %}
{% endnavtabs %}

### Connect Open WebUI to Kong

Run Open WebUI in Docker with an OpenAI-compatible connection to the AI Model. The following [Open WebUI environment variables](https://docs.openwebui.com/reference/env-configuration/) configure the connection:

* `OPENAI_API_BASE_URLS` and `OPENAI_API_KEYS` set the connection URL and the AI Consumer key. `host.docker.internal` lets the container reach the data plane on port `8000` of your host.
* `OPENAI_API_CONFIGS` sets the options of each connection, keyed by the connection's index. `model_ids` lists the model IDs of the connection. Kong also serves a [model list](/ai-gateway/model-list/) with the same ID at `/coding-agents/models`, so `model_ids` is optional.
* `DEFAULT_MODELS` selects the model on a new chat.
* `ENABLE_OLLAMA_API` set to `False` turns off the default Ollama connection.
* `WEBUI_AUTH` set to `False` turns off the Open WebUI sign-in for this local test. Open WebUI allows this only on a new installation with no users.

Docker Compose replaces `${CONSUMER_API_KEY}` and `${CHAT_MODEL}` with the values from your shell ([variable interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/)), so the model ID always matches the AI Model. Create the Compose file in an empty directory:

```bash
cat <<'EOF' > compose.yaml
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    ports:
      - "3081:8080"
    environment:
      OPENAI_API_BASE_URLS: "http://host.docker.internal:8000/coding-agents"
      OPENAI_API_KEYS: "${CONSUMER_API_KEY}"
      OPENAI_API_CONFIGS: "{\"0\": {\"enable\": true, \"model_ids\": [\"${CHAT_MODEL}\"]}}"
      DEFAULT_MODELS: "${CHAT_MODEL}"
      ENABLE_OLLAMA_API: "False"
      WEBUI_AUTH: "False"
    extra_hosts:
      - "host.docker.internal:host-gateway"
    volumes:
      - open-webui:/app/backend/data
volumes:
  open-webui:
EOF
```

Start Open WebUI from the same directory, in the shell where `CONSUMER_API_KEY` and `CHAT_MODEL` are exported:

```bash
docker compose up -d
```

Open WebUI saves these connection values in its database at the first start, and uses the saved values instead of the environment variables after a restart. To apply changed values, run `docker compose down -v` and start Open WebUI again.

### Send a request through the AI Model

Call Chat Completions with the AI Consumer key as a Bearer token, the same way Open WebUI does:

```bash
curl -sS -X POST "http://localhost:8000/coding-agents/chat/completions" \
  -H "Authorization: Bearer ${CONSUMER_API_KEY}" \
  -H "Content-Type: application/json" \
  -d "{
    \"model\": \"${CHAT_MODEL}\",
    \"messages\": [{\"role\": \"user\", \"content\": \"Reply with exactly: open-webui-ok\"}]
  }"
```

The response is an OpenAI Chat Completions object, with different IDs and token counts:

```text
{
  "id": "chatcmpl-...",
  "object": "chat.completion",
  "model": "gpt-4o-mini-2024-07-18",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "open-webui-ok"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 15,
    "completion_tokens": 5,
    "total_tokens": 20
  }
}
```
{:.no-copy-code}

### Send a request without the AI Consumer key

Send the same request without the `Authorization` header:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' -X POST "http://localhost:8000/coding-agents/chat/completions" \
  -H "Content-Type: application/json" \
  -d "{\"model\": \"${CHAT_MODEL}\", \"messages\": [{\"role\": \"user\", \"content\": \"hi\"}]}"
```

Kong rejects the request before it reaches OpenAI:

```text
401
```
{:.no-copy-code}

### Chat from Open WebUI

Open `http://localhost:3081`, select the model from `CHAT_MODEL`, and send `Reply with exactly: open-webui-ok`. Open WebUI shows the reply `open-webui-ok`.

The connection settings, under **Settings > Connections** in the admin section, have a **Verify Connection** button that calls `/models`. Kong serves the [model list](/ai-gateway/model-list/) at `/coding-agents/models` with the same Key Auth AI Auth Strategy as chat requests, so the verification succeeds ([Open WebUI: connection verification](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible)).

### Check the results

The requests and the Open WebUI chat confirm the following:

{% table %}
columns:
  - title: Behavior
    key: behavior
  - title: Evidence
    key: evidence
rows:
  - behavior: "AI Consumer authentication with a Bearer token"
    evidence: "The request with `Authorization: Bearer` and the AI Consumer key returns a completion. The Key Auth AI Auth Strategy read the key after the `Bearer ` prefix and matched it to `coding-agents-consumer`."
  - behavior: "Authentication before any upstream call"
    evidence: "The request without a key gets `401`. Kong never contacted OpenAI."
  - behavior: "One model ID"
    evidence: "Open WebUI lists only the model from `model_ids`, and the AI Model accepts it because it equals `CHAT_MODEL`."
  - behavior: "Provider credentials stay in Kong"
    evidence: "Open WebUI only held the AI Consumer key. The AI Model Provider added the OpenAI key to each upstream request."
{% endtable %}

To review the created entities, and per-consumer usage, open the `coding-agents-open-webui-recipe` {{site.ai_gateway}} in [{{site.konnect_short_name}}](https://cloud.konghq.com/). For traffic across all your {{site.ai_gateway}}s, use the **Observability** menu.

## How it works

Open WebUI sends each chat request to Kong with the AI Consumer key as a Bearer token. Kong reads the AI Consumer key from the Bearer token, authenticates the AI Consumer, selects the AI Model that matches the model ID, and forwards the request to OpenAI with the organization's key.

<!-- vale off -->
{% mermaid %}
sequenceDiagram
    participant W as Open WebUI
    participant K as Kong AI Gateway
    participant O as OpenAI

    W->>K: POST /coding-agents/chat/completions (Authorization: Bearer AI Consumer key)
    activate K
    K->>K: Key Auth AI Auth Strategy validates the Bearer token (else 401)
    K->>K: Select the AI Model whose model value matches the request
    K->>K: AI Model Provider adds the organization's OpenAI key
    K->>O: Chat Completions request
    activate O
    O-->>K: Response, streamed when requested
    deactivate O
    K-->>W: OpenAI-format response
    deactivate K
{% endmermaid %}
<!-- vale on -->

### Key Auth AI Auth Strategy and AI Consumer

Authentication is an AI Auth Strategy, not an AI Policy. The Key Auth AI Auth Strategy reads the AI Consumer key from the `Authorization` header and matches the key against the AI Consumer credentials. On a match, Kong attaches the AI Consumer to the request. The AI Consumer is the identity that rate limits, ACLs, and analytics use.

The following settings configure the Key Auth AI Auth Strategy and the AI Consumer:

{% table %}
columns:
  - title: Setting
    key: setting
  - title: Purpose
    key: purpose
rows:
  - setting: "`key_names: [Authorization]`"
    purpose: "Kong reads the key from the `Authorization` header."
  - setting: "`header_auth_schemes: [Bearer]`"
    purpose: "Kong reads the key after the `Bearer ` prefix. The scheme match ignores case. See [API key authentication](/ai-gateway/entities/ai-auth-strategy/#api-key-authentication)."
  - setting: "`hide_credentials: true`"
    purpose: "Kong removes the `Authorization` header before it forwards the request, and the AI Model Provider sets its own `Authorization` header with the OpenAI key. OpenAI never sees the AI Consumer key."
  - setting: "`credentials[].api_key`"
    purpose: "The AI Consumer's key. The field is write-only, so it takes a `!secret` reference to `CONSUMER_API_KEY`."
{% endtable %}

Kong adds `X-Consumer-Username` and related headers to the upstream request, not to the response. Per-consumer usage appears in {{site.konnect_short_name}} analytics.

### AI Model Provider and AI Model

The AI Model Provider holds the organization's OpenAI key. The AI Model exposes `/coding-agents`, accepts OpenAI-format requests whose `model` field equals `CHAT_MODEL`, and has one target that uses the AI Model Provider.

The following settings configure the AI Model Provider and the AI Model:

{% table %}
columns:
  - title: Setting
    key: setting
  - title: Purpose
    key: purpose
rows:
  - setting: "`config.auth` (AI Model Provider)"
    purpose: "The `Authorization` header with the OpenAI key, from `OPENAI_TOKEN` with its `Bearer ` prefix. Kong adds it to each upstream request."
  - setting: "`formats: [{type: openai}]`"
    purpose: "The AI Model accepts OpenAI Chat Completions requests, the format that Open WebUI sends."
  - setting: "`capabilities: [generate]`"
    purpose: "The AI Model serves `/chat/completions` and `/completions`. The [model list](/ai-gateway/model-list/) at `/models` isn't a capability. Kong serves it for each AI Model with the `openai` format, unless `config.listed` is `false`."
  - setting: "`config.route.model`"
    purpose: "Kong reads the `model` field of the request body (`body_param: model`) and selects this AI Model only if the value equals `CHAT_MODEL`. An AI Model accepts one value."
  - setting: "`targets[].name`"
    purpose: "The model that Kong requests from OpenAI, also `CHAT_MODEL`. Set it to another model to change what OpenAI serves without changing Open WebUI."
  - setting: "`config.route.paths` and `strip_path: true`"
    purpose: "Open WebUI adds `/chat/completions` to the connection URL. Kong matches `/coding-agents` and removes it before it forwards the request."
  - setting: "`config.route.methods`"
    purpose: "Open WebUI sends chat requests with `POST`. The AI Model also accepts `GET` and `OPTIONS` on the same path."
  - setting: "`config.route.protocols: [http, https]`"
    purpose: "Accepts HTTP, so Open WebUI can call the local data plane at `http://host.docker.internal:8000`."
  - setting: "`config.max_request_body_size: 16777216`"
    purpose: "Accepts request bodies up to 16 MB, instead of the 8 MB default. Long chats send the full conversation with each request."
  - setting: "`config.response_streaming: allow`"
    purpose: "Kong passes streamed responses to Open WebUI, which shows tokens as they arrive."
  - setting: "`config.logging.payloads: true`"
    purpose: "Kong logs request and response payloads. Chat messages can contain sensitive data, so set it to `false` if you only need usage metrics. The default is `false`."
{% endtable %}

{:.info}
> **Production credentials:** This cookbook stores the AI Consumer's API key and the OpenAI key in environment variables for simplicity. In production, use [AI Vaults](/ai-gateway/entities/ai-vault/) to reference them from a secret manager, for example AWS Secrets Manager, HashiCorp Vault, GCP Secret Manager, or Azure Key Vault.

## Variations and next steps

You can change or extend this configuration in the following ways:

{% table %}
columns:
  - title: Variation
    key: variation
  - title: How
    key: how
rows:
  - variation: "Give each deployment its own key"
    how: "Add an AI Consumer and credential for each Open WebUI deployment or team, and set each deployment's `OPENAI_API_KEYS` to its own key. Usage and revocation then work for each deployment. The AI Model and AI Model Provider don't change."
  - variation: "Keep environment variables authoritative"
    how: "Set [`ENABLE_PERSISTENT_CONFIG`](https://docs.openwebui.com/reference/env-configuration/) to `False`. Open WebUI then reads the connection from the environment variables at each start, and changes in the admin UI last only until the next restart."
  - variation: "Offer more models"
    how: "Add one AI Model for each model ID on the same `/coding-agents` path, each with its own `config.route.model.values`, and add each ID to `model_ids`. See the [Basic LLM routing cookbook](/cookbooks/basic-llm-routing/) for two AI Models on one path."
  - variation: "Add per-consumer token limits"
    how: "Attach the [AI Rate Limiting Advanced](/ai-gateway/policies/ai-rate-limiting-advanced/) Policy to give each AI Consumer its own token budget, so one deployment can't use up the organization's quota."
  - variation: "Connect another chat UI"
    how: "The [LibreChat cookbook](/cookbooks/coding-agents-librechat/) points another browser chat UI at the same kind of AI Model."
{% endtable %}

## Cleanup

Stop Open WebUI, remove its volume, and delete the Compose file. Run these commands in the directory that holds `compose.yaml`:

```bash
docker compose down -v
rm -f compose.yaml
```

The recipe's kongctl namespace scoped all resources, so this teardown removes only this recipe's configuration. Tear down the local data plane and delete the {{site.ai_gateway}} from {{site.konnect_short_name}}:

```bash
export KONNECT_CONTROL_PLANE_NAME='coding-agents-open-webui-recipe' && curl -Ls https://get.konghq.com/ai | bash -s -- -d -k $KONNECT_TOKEN
```
