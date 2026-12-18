## Create an AI Model Provider and AI Model

The AI Model Provider stores your OpenAI credentials. The key is read from your environment when you apply the configuration, so it isn't stored in the file.

The AI Model exposes `gpt-6-luna` at `/llm`, the base path the agent uses as its `OPENAI_BASE_URL`. It has the `agentic` capability, which serves the Responses API at `/llm/responses`. The sample agent needs that, because GPT-6 models don't accept function tools together with reasoning on Chat Completions. Add `generate` if another client needs `/llm/chat/completions`.

{% entity_examples %}
ai_gateway_model_providers:
  - ref: openai
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: openai
    display_name: OpenAI
    type: openai
    config:
      auth:
        type: basic
        headers:
          - name: Authorization
            value: !secret {source: !env OPENAI_AUTH_HEADER}
ai_gateway_models:
  - ref: gpt-6-luna
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: gpt-6-luna
    display_name: GPT-6 Luna
    type: model
    capabilities: [agentic]
    formats:
      - type: openai
    config:
      route:
        paths:
          - /llm
    targets:
      - name: gpt-6-luna
        provider: !ref openai#name
        config:
          type: openai
{% endentity_examples %}

## Validate the AI Model route

Send a request to the `/llm/responses` route to confirm the gateway reaches OpenAI:

<!-- vale off -->
{% validation request-check %}
url: /llm/responses
method: POST
headers:
  - 'Content-Type: application/json'
body:
  model: gpt-6-luna
  input: Say hello in three words.
status_code: 200
retry: true
{% endvalidation %}
<!-- vale on -->

## Start the A2A agent

Create a `docker-compose.yaml` file. `OPENAI_BASE_URL` points the agent at the AI Model route instead of OpenAI, and `OPENAI_MODEL` matches the AI Model's name:

```sh
cat <<'EOF' > docker-compose.yaml
services:
  a2a-agent:
    container_name: a2a-kongair-agent
    image: ghcr.io/kong/a2a-kongair-openai-agent:sha-de90da2
    environment:
      - OPENAI_API_KEY=placeholder
      - OPENAI_BASE_URL=http://kong-ai-quickstart-gateway:8000/llm
      - OPENAI_MODEL=gpt-6-luna
      - OPENAI_REASONING_EFFORT=none
      - KONGAIR_BASE_URL=https://api.kong-air.com
      - PUBLIC_AGENT_URL=http://localhost:10000
    ports:
      - "10000:10000"
    networks:
      - default
networks:
  default:
    name: kong-ai-quickstart-net
    external: true
EOF
```
{: data-test-step="block" }

The compose file joins `kong-ai-quickstart-net`, the network the {{site.ai_gateway}} quickstart script creates, so the agent reaches the gateway by its container name, `kong-ai-quickstart-gateway`.

Start the agent:

```sh
docker compose up -d --wait
```
{: data-test-step="block" }
