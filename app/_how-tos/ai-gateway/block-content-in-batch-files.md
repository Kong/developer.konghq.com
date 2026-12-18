---
title: Block content in batch files with AI Prompt Guard
permalink: /ai-gateway/block-content-in-batch-files/
content_type: how_to
related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: AI Prompt Guard
    url: /ai-gateway/policies/ai-prompt-guard/
  - text: Guard the input file of a batch job
    url: /ai-gateway/guard-batch-jobs/

description: Use the AI Prompt Guard Policy on an AI Model with the files capability to refuse batch input files that contain denied content.

products:
  - ai-gateway

works_on:
  - konnect

min_version:
  ai-gateway: '2.4'

entities:
  - ai-model-provider
  - ai-model
  - ai-policy

tags:
  - ai
  - safety

tldr:
  q: How do I block a batch input file with denied content before {{site.ai_gateway}} sends it to the LLM provider?
  a: Attach the AI Prompt Guard Policy to an AI Model with the `files` capability. The Policy refuses the whole upload if one record of the JSON Lines file matches a deny pattern.

tools:
  - kongctl

prereqs:
  inline:
    - title: OpenAI API key
      include_content: md/ai-gateway/v2/prereqs/openai-kongctl

cleanup:
  inline:
    - title: Clean up Konnect environment
      include_content: cleanup/platform/konnect
      icon_url: /assets/icons/gateway.svg
    - title: Destroy the {{site.base_gateway}} container
      include_content: cleanup/products/gateway
      icon_url: /assets/icons/gateway.svg

---

## Create the AI Model Provider, AI Model, and AI Prompt Guard Policy

Create an [AI Model Provider](/ai-gateway/entities/ai-model-provider/), an [AI Model](/ai-gateway/entities/ai-model/), and an [AI Prompt Guard Policy](/ai-gateway/policies/ai-prompt-guard/).
The AI Model has the `files` capability, which exposes the file upload endpoint, and the Policy is attached to it, so every upload is checked.
The Policy blocks any record whose request body matches `internal use only`.

{% entity_examples %}
ai_gateway_model_providers:
  - ref: generic-openai
    name: generic-openai
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    type: openai
    config:
      auth:
        type: basic
        headers:
          - name: Authorization
            value: !secret {source: !env OPENAI_AUTH_HEADER}
ai_gateway_policies:
  - ref: batch-file-prompt-guard
    name: batch-file-prompt-guard
    display_name: batch-file-prompt-guard
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    type: ai-prompt-guard
    enabled: true
    global: false
    config:
      deny_patterns:
        - "(?i).*internal use only.*"
ai_gateway_models:
  - ref: batch-files
    name: batch-files
    display_name: batch-files
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    type: api
    enabled: true
    formats: [{ type: openai }]
    config:
      route:
        paths:
          - /
    capabilities: [files]
    policies: [ !ref batch-file-prompt-guard#name ]
    targets:
      - name: openai-files
        provider: generic-openai
        config:
          type: openai
{% endentity_examples %}

## Create the batch files

Create two JSON Lines files.
Each line is one batch request.
The second file has a denied phrase in its second record.

```bash
cat > clean.jsonl <<'EOF'
{"custom_id":"request-1","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-6-luna","messages":[{"role":"user","content":"What is DNS?"}]}}
{"custom_id":"request-2","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-6-luna","messages":[{"role":"user","content":"What is TLS?"}]}}
EOF

cat > denied.jsonl <<'EOF'
{"custom_id":"request-1","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-6-luna","messages":[{"role":"user","content":"What is DNS?"}]}}
{"custom_id":"request-2","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-6-luna","messages":[{"role":"user","content":"Summarize this document marked internal use only."}]}}
EOF
```
{: data-test-step="block"}

## Validate configuration

Upload both files to the `/files` endpoint.

{% navtabs "batch-file-guard-tests" %}
{% navtab "Allowed: file without denied content" %}

The Policy reads both records, finds no match, and the provider stores the file.
The response is a file object.
The `id` identifies the stored file, and `status` is `processed` once the provider accepts it:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -s -X POST http://localhost:8000/files \
    -F purpose=batch \
    -F file=@clean.jsonl | jq '{id, filename, bytes, purpose, status}'
expected:
  return_code: 0
render_output: false
message: |
  {
    "id": "file-abc123",
    "filename": "clean.jsonl",
    "bytes": 310,
    "purpose": "batch",
    "status": "processed"
  }
{% endvalidation %}
<!--vale on-->

The output looks like the following:

```json
{
  "id": "file-abc123",
  "filename": "clean.jsonl",
  "bytes": 310,
  "purpose": "batch",
  "status": "processed"
}
```
{:.no-copy-code}

{% endnavtab %}
{% navtab "Denied: file with a denied record" %}

The second record matches `deny_patterns`, so the Policy refuses the whole upload and {{site.ai_gateway}} doesn't send any file to the provider:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -s -X POST http://localhost:8000/files \
    -F purpose=batch \
    -F file=@denied.jsonl
expected:
  return_code: 0
render_output: false
message: |
  {"error":{"message":"prompt pattern is blocked."}}
{% endvalidation %}
<!--vale on-->

The output looks like the following:

```json
{"error":{"message":"prompt pattern is blocked."}}
```
{:.no-copy-code}

The response follows the Policy's [rejection mode](/ai-gateway/policies/ai-prompt-guard/#rejection-modes).
In the default `none` mode, the status code is `400`.

{% endnavtab %}
{% endnavtabs %}
