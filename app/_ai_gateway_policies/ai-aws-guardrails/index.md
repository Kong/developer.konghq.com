---
min_version:
  ai-gateway: '2.0'
works_on:
  - on-prem
  - konnect
products:
  - ai-gateway
content_type: plugin
description: 'Use AWS Guardrails to validate requests and/or responses before forwarding them between clients and upstream LLMs.'
categories:
  - ai
tags:
  - ai
  - safety
related_resources:
  - text: Use the AI AWS Guardrails Policy
    url: /ai-gateway/how-to/use-ai-aws-guardrails-policy/
---

The AI AWS Guardrails Policy enforces introspection on both inbound requests and outbound responses handled by the [AI Model](/ai-gateway/entities/ai-model/) entity. It integrates with the [AWS Bedrock Guardrails](https://aws.amazon.com/bedrock/guardrails/) service to apply compliance and safety policies at the {{site.ai_gateway}} level. This ensures all data exchanged between clients and upstream LLMs adheres to the configured security standards.

## Prerequisites

Before using the AI AWS Guardrails Policy, you must define your guardrail policies in AWS. You can do this through:

* The [AWS Console](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-components.html)
* The [CreateGuardrail API](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_CreateGuardrail.html)

## How it works

The AI AWS Guardrails Policy includes a configurable [`response_buffer_size`](/ai-gateway/policies/ai-aws-guardrails/reference/#schema--config-response-buffer-size) parameter. This setting controls how many characters of the upstream LLM response are buffered during streaming before being sent to the AWS Guardrails service for inspection. For example, setting `response_buffer_size` to `50` means the AI AWS Guardrails Policy will collect 50 characters from the upstream model before sending them to AWS Guardrails for evaluation. Guardrail evaluation runs in chunks as the response streams in.

{:.info}
> A smaller buffer size allows faster policy evaluation and quicker response rejection but may increase the number of guardrail calls. Larger sizes reduce API calls but may delay policy enforcement.

For response and request inspection, the Policy by default guards input only. You can change this behavior with the [`guarding_mode`](/ai-gateway/policies/ai-aws-guardrails/reference/#schema--config-guarding-mode) field, which supports `INPUT`, `OUTPUT`, or `BOTH`.

## Message selection

{% include_cached md/ai-gateway/v2/guardrail-message-selection.md policy="ai-aws-guardrails" %}

### Masking

When you set `allow_masking`, the guardrail service returns one masked text for the whole request, so the Policy needs exactly one message to write that text back into.
Select either `user` or `tool_result`, with `message_countback: 1`:

```yaml
config:
  allow_masking: true
  message_selection:
    user:
      message_countback: 1
```

`system`, `assistant`, `tool_call`, and `reasoning` can't be masked.
`assistant`, `tool_call`, and `reasoning` don't have a single text field to write into, and the Policy never rewrites the system prompt.
{{site.ai_gateway}} rejects a configuration that selects one of these keys, more than one key, or more than one message when you save it.
To mask across several messages, keep using the legacy fields.


## Text chunking

{% include_cached md/ai-gateway/v2/guardrail-chunking.md service="AWS Bedrock Guardrails service" window=10000 audit=true streaming=true %}

AWS publishes its limit as a quota in text units, and one text unit is 1,000 characters.
The quota varies by AWS Region, so convert your own quota to characters before you set `chunking.max_chunk_size`.

When `allow_masking` is `true`, the Policy joins the masked parts in order. Two rules apply:

* [`chunking.overlap`](./reference/#schema--config-chunking-overlap) must be at most half of [`chunking.max_chunk_size`](./reference/#schema--config-chunking-max-chunk-size).
  A masked part can't repeat, so the Policy cuts without overlap and then masks the text around each cut in a second set of calls.
  `overlap` sets how many characters on each side of a cut that second set covers.
* [`text_source`](./reference/#schema--config-text-source) must be `last_message` when you don't set [`message_selection`](./reference/#schema--config-message-selection), because any other source sends the request body as one encoded JSON string, which can't be cut at a sentence end. A `message_selection` replaces `text_source`, so this rule doesn't apply to it.

## Rejection modes

The {{page.name}} Policy responds to a blocked request or response according to its rejection mode.

{% include_cached md/ai-gateway/v2/guardrail-rejection-modes.md name=page.name %}

In `none` mode, the error message is the blocked message that you configured for the guardrail in AWS.
The following response is the body for a request blocked in `none` mode:

```json
{
  "error": {
    "message": "Blocked by AWS guardrail (input)"
  }
}
```

In `verbose` mode, `reason` is the same blocked message, and `detail` is the list of assessments that AWS Bedrock Guardrails returned for the content.
The assessments depend on which filters in your AWS guardrail matched.
For example, a request that contains a word from a custom word filter returns the following response:

```json
{
  "error": {
    "type": "guardrail_rejected",
    "plugin": "ai-aws-guardrails",
    "reason": "Blocked by AWS guardrail (input)",
    "code": "GUARDRAIL_BLOCKED",
    "detail": [
      {
        "appliedGuardrailDetails": {
          "guardrailId": "dlk3bhgw5pms",
          "guardrailVersion": "DRAFT",
          "guardrailArn": "arn:aws:bedrock:us-east-1:123456789012:guardrail/dlk3bhgw5pms",
          "guardrailOrigin": ["REQUEST"],
          "guardrailOwnership": "SELF"
        },
        "wordPolicy": {
          "customWords": [
            {
              "match": "bananaphone",
              "action": "BLOCKED",
              "detected": true
            }
          ]
        }
      }
    ]
  }
}
```

{:.warning}
> In `verbose` mode, the `detail` field includes the guardrail ARN, which contains your AWS account ID, along with the matched content.
> Only use `verbose` mode for clients that you trust with this information.

To return this response, set [`config.rejection_mode`](/ai-gateway/policies/ai-aws-guardrails/reference/#schema--config-rejection-mode) to `verbose`:

{% entity_example %}
type: policy
data:
  display_name: AI AWS Guardrails - Verbose Rejection
  name: ai-aws-guardrails
  type: ai-aws-guardrails
  config:
    aws_region: us-east-1
    guardrails_id: ${guardrails_id}
    guardrails_version: DRAFT
    aws_access_key_id: ${aws_access_key_id}
    aws_secret_access_key: ${aws_secret_access_key}
    rejection_mode: verbose
variables:
  aws_access_key_id:
    value: $AWS_ACCESS_KEY_ID
    description: The AWS access key ID of an IAM identity with the `bedrock:ApplyGuardrail` permission.
  aws_secret_access_key:
    value: $AWS_SECRET_ACCESS_KEY
    description: The AWS secret access key of the IAM identity.
  guardrails_id:
    value: $GUARDRAILS_ID
    description: Your Guardrails ID.
formats:
  - konnect-api
  - kongctl
{% endentity_example %}

## Detect without blocking

{% include_cached md/ai-gateway/v2/guardrail-continue-on-detection.md name=page.name logs_detection=true %}

## Batch files and batch jobs

{% include_cached md/ai-gateway/v2/guardrail-batch-files.md name=page.name guarding_mode=true external=true %}

## Format

This Policy works with all of the AI Model entity's [`model.capabilities` settings](/ai-gateway/entities/ai-model/#capabilities).

## AWS IAM roles

The AI AWS Guardrails Policy supports AWS Identity and Access Management (IAM) roles. This allows the AWS Bedrock Guardrails service to be accessed using role assumption instead of static credentials.

To use AWS IAM roles with the Policy, set the [`config.aws_assume_role_arn`](/ai-gateway/policies/ai-aws-guardrails/reference/#schema--config-aws-assume-role-arn), and [`config.aws_role_session_name`](/ai-gateway/policies/ai-aws-guardrails/reference/#schema--config-aws-role-session-name).

{:.info}
> **Note:** These fields can be used with or without static AWS credentials (`config.aws_access_key_id` and `config.aws_secret_access_key`).

## TLS verification

[`config.ssl_verify`](/ai-gateway/policies/ai-aws-guardrails/reference/#schema--config-ssl-verify) is enabled by default. The Policy verifies the TLS certificate when connecting to the AWS Bedrock service. To disable this, set `ssl_verify: false`.

## Logging

The AI AWS Guardrails Policy emits structured log data for every inspected request and response. For the full list of log fields, see the [{{site.ai_gateway}} audit log reference](/ai-gateway/ai-audit-log-reference/#ai-aws-guardrails-logs).

To log the raw content of blocked requests and responses, enable [`config.log_blocked_content`](/ai-gateway/policies/ai-aws-guardrails/reference/#schema--config-log-blocked-content). When enabled, the blocked prompt or response body appears under `ai.proxy.aws-guardrails.input_faulty_prompt` and `ai.proxy.aws-guardrails.output_faulty_response` in each log entry.

## Forward proxy support

{% include md/ai-gateway/v2/forward-proxy.md %}