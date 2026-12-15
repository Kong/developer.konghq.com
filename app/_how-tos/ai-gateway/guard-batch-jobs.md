---
title: Guard the input file of a batch job with AI Prompt Guard
permalink: /ai-gateway/guard-batch-jobs/
content_type: how_to
related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: AI Prompt Guard
    url: /ai-gateway/policies/ai-prompt-guard/
  - text: Block content in batch files
    url: /ai-gateway/block-content-in-batch-files/

description: Protect batch jobs by attaching the AI Prompt Guard Policy to the AI Model that handles file uploads, and create the job through a separate AI Model with the batches capability.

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
  q: How do I guard the requests that a batch job sends to an LLM provider?
  a: Attach the AI Prompt Guard Policy to an AI Model with the `files` capability, and upload the batch file through it. Expose `batches` on a separate AI Model without the Policy, and create the job from the uploaded file.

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

## Create the AI Model Provider, AI Models, and AI Prompt Guard Policy

A batch job request doesn't contain the prompts.
It only names the uploaded input file in `input_file_id`, so the [AI Prompt Guard Policy](/ai-gateway/policies/ai-prompt-guard/) inspects the file when it's uploaded, not when the job is created.

Create two [AI Models](/ai-gateway/entities/ai-model/) that share one [AI Model Provider](/ai-gateway/entities/ai-model-provider/):

* One AI Model with the `files` capability, served on `/guarded/files`, with the Policy attached
* One AI Model with the `batches` capability, served on `/batches`, without the Policy, because AI Prompt Guard rejects requests without a prompt, such as status checks and cancellations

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
  - ref: guarded-batch-files
    name: guarded-batch-files
    display_name: guarded-batch-files
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    type: api
    enabled: true
    formats: [{ type: openai }]
    config:
      route:
        paths:
          - /guarded
    capabilities: [files]
    policies: [ !ref batch-file-prompt-guard#name ]
    targets:
      - name: openai-files
        provider: generic-openai
        config:
          type: openai
  - ref: batch-jobs
    name: batch-jobs
    display_name: batch-jobs
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    type: api
    enabled: true
    formats: [{ type: openai }]
    config:
      route:
        paths:
          - /
    capabilities: [batches]
    targets:
      - name: openai-batches
        provider: generic-openai
        config:
          type: openai
{% endentity_examples %}

## Create the batch files

Create a file with allowed content and a file with a denied phrase:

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

## Upload the batch file

Upload the file with the denied phrase first.
The Policy refuses it, so there is no file to create a job from:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -s -X POST http://localhost:8000/guarded/files \
    -F purpose=batch \
    -F file=@denied.jsonl
expected:
  return_code: 0
render_output: false
message: |
  {"error":{"message":"prompt pattern is blocked."}}
{% endvalidation %}
<!--vale on-->

The response is the Policy's rejection message:

```json
{"error":{"message":"prompt pattern is blocked."}}
```
{:.no-copy-code}

Upload the clean file and save its ID:

<!--vale off-->
{% validation custom-command %}
command: |
  export BATCH_FILE_ID=$(curl -s -X POST http://localhost:8000/guarded/files \
    -F purpose=batch \
    -F file=@clean.jsonl | jq -r '.id')
  echo $BATCH_FILE_ID
expected:
  return_code: 0
render_output: false
message: |
  file-abc123
{% endvalidation %}
<!--vale on-->

The output is the ID of the stored file:

```
file-abc123
```
{:.no-copy-code}

## Create the batch job

Create the batch job from the uploaded file:

<!--vale off-->
{% validation custom-command %}
command: |
  export BATCH_ID=$(curl -s -X POST http://localhost:8000/batches \
    -H 'Content-Type: application/json' \
    -d "{
      \"input_file_id\": \"$BATCH_FILE_ID\",
      \"endpoint\": \"/v1/chat/completions\",
      \"completion_window\": \"24h\"
    }" | jq -r '.id')
  echo $BATCH_ID
expected:
  return_code: 0
render_output: false
message: |
  batch_abc123
{% endvalidation %}
<!--vale on-->

The output is the ID of the batch job:

```
batch_abc123
```
{:.no-copy-code}

{{site.ai_gateway}} accepts the job without inspecting it and logs a warning.
The Policy already checked the file at upload.

The job runs at the provider until it finishes.
To stop it earlier, send `POST /batches/$BATCH_ID/cancel`.

{:.warning}
> A file that was uploaded through an AI Model without the Policy, or before you attached the Policy, is not inspected.
> Always upload batch files through the guarded AI Model.

## Validate configuration

Check the status of the job:

<!--vale off-->
{% validation custom-command %}
command: |
  curl -s http://localhost:8000/batches/$BATCH_ID | jq -r '.object, .input_file_id == env.BATCH_FILE_ID'
expected:
  return_code: 0
render_output: false
message: |
  batch
  true
{% endvalidation %}
<!--vale on-->

The output looks like the following:

```
batch
true
```
{:.no-copy-code}

The job exists and uses the input file that the Policy checked.
