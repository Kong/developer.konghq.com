{% if include.section == "question" %}

How do I set up {{ site.claude_code }} for my developers?
{% elsif include.section == "answer" %}

Setup with [kong-harnesses](/kong-harnesses/) requires {{site.ai_gateway}} 2.3 or later.
Protect the AI Model with an `openid-connect` [AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/), and create a kong-harnesses profile for the gateway with `kong-harnesses profile create --model {{ include.model }}`.
The command asks for the details of your identity provider and gateway, or takes them as flags.
[Set up {{ site.claude_code }} with kong-harnesses](/ai-gateway/set-up-claude-code-with-kong-harnesses/) walks through each step with Okta, including the identity provider and gateway values.
When the command asks how developers get a credential for the gateway, choose **Sign in through an identity provider**.
When you pass flags instead of answering the prompts, leave out `--sign-in` so the profile uses identity provider sign-in.
{%- if include.provider == "bedrock" %}
The AI Model in this guide accepts the Anthropic format, so keep the default `anthropic` provider in the profile, even though the model runs on Bedrock.
{%- endif %}

Save the profile as a file with `kong-harnesses profile get`, which requires [jq](https://jqlang.org/download/):

```sh
kong-harnesses profile get <profile> -o json | jq .profile > <profile>.json
```

{% if include.provider == "bedrock" %}
In that file, add `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS` and `ENABLE_TOOL_SEARCH` to `env` in `clients.claude-code.settings`, so {{ site.claude_code }} doesn't send the experimental beta fields that Bedrock rejects.
This also turns off tool search, so {{ site.claude_code }} sends every tool schema in full:

```json
{
  "clients": {
    "claude-code": {
      "settings": {
        "env": {
          "CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS": "1",
          "ENABLE_TOOL_SEARCH": "false"
        }
      }
    }
  }
}
```

{% endif %}
Give developers the file or an HTTPS URL to it.
Each developer runs `kong-harnesses setup <profile-source> --client claude-code`, which signs them in and writes the gateway address and a credential helper to their own {{ site.claude_code }} settings.

{% endif %}
