---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
related_resources:
  - text: AI Semantic Prompt Guard Policy
    url: /ai-gateway/policies/ai-semantic-prompt-guard/
  - text: AI AWS Guardrails Policy
    url: /ai-gateway/policies/ai-aws-guardrails/
  - text: AI Azure Content Safety Policy
    url: /ai-gateway/policies/ai-azure-content-safety/
  - text: AI Custom Guardrail Policy
    url: /ai-gateway/policies/ai-custom-guardrail/
---

The AI Prompt Guard Policy lets you configure a series of [PCRE-compatible](https://www.pcre.org/) regular expressions as allow or deny lists, to guard against misuse of text completion requests.

You can use this AI Policy to allow or block specific prompts, words, phrases, or otherwise have more control over how an LLM model is used when called via {{site.ai_gateway}}.

It does this by scanning all chat messages where the role is `user` for the specific expressions set.

For chat requests, this means the Policy only evaluates the `messages[].content` field of the request body against the `allow` and `deny` rules. Other parts of the request body, such as `model` or other parameters, are not scanned.

You can use a combination of `allow` and `deny` rules to preserve integrity and compliance when serving an LLM model using {{site.ai_gateway}}.

* **For `llm/v1/chat` type models**: You can optionally configure the Policy to ignore existing chat history, wherein it will only scan the trailing `user` message. The `allow_all_conversation_history` and `match_all_roles` fields that control this are deprecated. To choose which messages the Policy scans, including tool calls and tool results, see [Message selection](#message-selection).
* **For `llm/v1/completions` type models**: There is only one `prompt` field, thus the whole prompt is scanned on every request.

## Message selection

{% include_cached md/ai-gateway/v2/guardrail-message-selection.md policy="ai-prompt-guard" local=true %}


## Text chunking

{% include_cached md/ai-gateway/v2/guardrail-chunking.md local=true subject="prompt" window=10000 %}

This Policy matches regular expressions locally, so the window only limits the text each pass reads.
A pattern that straddles two parts can go undetected, so set `chunking.overlap` if your patterns can cross a boundary.
A match on a deny pattern in any part blocks the text.
When the Policy has allow patterns, a match in any part allows the text, and a text where no part matches is blocked.

## How it works

The AI Prompt Guard Policy matches lists of regular expressions to requests routed through the {{site.ai_gateway}}.

The matching behavior is as follows:
* If any `deny` expressions are set, and the request matches any regex pattern in the `deny` list, the request is blocked.
* If any `allow` expressions are set, but the request matches none of the allowed expressions, the request is also blocked.
* If any `allow` expressions are set, and the request matches one of the `allow` expressions, the request passes through to the LLM.
* If there are both `deny` and `allow` expressions set, the `deny` condition takes precedence over `allow`. Any request that matches an entry in the `deny` list is blocked, even if it also matches an expression in the `allow` list. If the request does not match an expression in the `deny` list, then it must match an expression in the `allow` list to be passed through to the LLM.

## Rejection modes

The {{page.name}} Policy responds to a blocked request according to its rejection mode.

{% include_cached md/ai-gateway/v2/guardrail-rejection-modes.md name=page.name request_only=true %}

For example, a request that matches a `deny_patterns` entry returns the following response in `verbose` mode.
The `detail.matched_pattern` field contains the pattern that matched:

```json
{
  "error": {
    "type": "guardrail_rejected",
    "plugin": "ai-prompt-guard",
    "reason": "prompt pattern is blocked",
    "code": "GUARDRAIL_BLOCKED",
    "detail": {
      "matched_pattern": "(?i)ignore previous instructions"
    }
  }
}
```

When a request fails to match any `allow_patterns` entry, the `detail` field is omitted.

To return this response, set [`config.rejection_mode`](/ai-gateway/policies/ai-prompt-guard/reference/#schema--config-rejection-mode) to `verbose`:

{% entity_example %}
type: policy
data:
  display_name: AI Prompt Guard - Verbose Rejection
  name: ai-prompt-guard
  type: ai-prompt-guard
  config:
    deny_patterns:
    - (?i)ignore previous instructions
    rejection_mode: verbose
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

## Detect without blocking

{% include_cached md/ai-gateway/v2/guardrail-continue-on-detection.md name=page.name logs_detection=true %}

{% entity_example %}
type: policy
data:
  display_name: AI Prompt Guard - Detection Only
  name: ai-prompt-guard
  type: ai-prompt-guard
  config:
    deny_patterns:
    - (?i)ignore previous instructions
    continue_on_detection: true
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

## Batch files and batch jobs

{% include_cached md/ai-gateway/v2/guardrail-batch-files.md name=page.name %}

## Best practices

Configure the AI Prompt Guard Policy to detect hidden unicode characters that attackers commonly use to embed malicious instructions in user input:

{% entity_example %}
type: policy
data:
  display_name: AI Prompt Guard - Hidden Unicode Detection
  name: ai-prompt-guard
  type: ai-prompt-guard
  config:
    deny_patterns:
    - (\xE2\x80[\x8B-\x8D]|\xEF\xBB\xBF)
    - \xE2\x80[\xAA-\xAE]
    - \xE2\x81[\xA0-\xAF]
    - \xF3\xA0\x80[\xA0-\xBF]|\xF3\xA0\x81[\x80-\xBF]
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

In this example:
- `(\xE2\x80[\x8B-\x8D]|\xEF\xBB\xBF)`: Detects zero-width characters (`U+200B`-`U+200D`, `U+FEFF`)
- `\xE2\x80[\xAA-\xAE]`: Detects bidirectional text controls (`U+202A`-`U+202E`)
- `\xE2\x81[\xA0-\xAF]`: Detects format controls (`U+2060`-`U+206F`)
- `\xF3\xA0\x80[\xA0-\xBF]|\xF3\xA0\x81[\x80-\xBF]`: Detects unicode tag characters (`U+E0020`-`U+E007F`)

These patterns block invisible characters that can hide prompt injection attempts. Zero-width and bidirectional control characters render as blank space in most interfaces but remain visible to the LLM, allowing attackers to insert hidden commands.