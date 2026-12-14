You need a running A2A-compliant agent. This guide uses a sample KongAir travel agent that uses OpenAI and LangGraph to answer flight route queries.

Create a `docker-compose.yaml` file:

```sh
cat <<'EOF' > docker-compose.yaml
services:
  a2a-agent:
    container_name: a2a-kongair-agent
    image: ghcr.io/kong/a2a-kongair-openai-agent:sha-07fd048
    environment:
      - OPENAI_API_KEY=${OPENAI_API_KEY}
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
{: data-test-prereq="block"}

Start the agent:

```sh
docker compose up -d --wait
```
{: data-test-prereq="block"}

The agent listens on port 10000 and uses the A2A JSON-RPC protocol to handle flight route queries. The compose file joins `kong-ai-quickstart-net`, the same network the {{site.ai_gateway}} quickstart script creates for {{site.base_gateway}}, so the gateway service can reach the agent by its container name, `a2a-kongair-agent`.
