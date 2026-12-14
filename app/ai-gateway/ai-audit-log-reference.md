---
title: "{{site.ai_gateway}} audit log reference"
content_type: reference
layout: reference

products:
  - ai-gateway

tags:
  - ai
  - logging

min_version:
  ai-gateway: '2.0'
breadcrumbs:
  - /ai-gateway/
description: "{{site.ai_gateway}} provides a standardized logging format for AI Policies, enabling the emission of analytics events and facilitating the aggregation of AI usage analytics across various providers."

related_resources:
  - text: "{{site.ai_gateway}}"
    url: /ai-gateway/
  - text: "{{site.ai_gateway}} logs"
    url: /ai-gateway/ai-logs/
  - text: Monitor AI LLM metrics (Prometheus)
    url: /ai-gateway/monitor-ai-llm-metrics/
  - text: "Gen AI OpenTelemetry metrics reference"
    url: /ai-gateway/ai-otel-metrics/
  - text: Model cost management
    url: /ai-gateway/model-cost-management/

works_on:
  - on-prem
  - konnect
---

{{site.ai_gateway}} emits structured analytics logs for [AI Policies](/ai-gateway/policies/) following the same patterns as {{site.base_gateway}}. This means {{site.ai_gateway}} logs are written to [the same locations](/ai-gateway/ai-logs/#where-are-ai-gateway-logs-located) as other Kong logs, such as `/usr/local/kong/logs/error.log`, or to Docker container logs if you're running a data plane in a containerized environment. 

You can set the [global log level](/ai-gateway/ai-logs/#configure-log-levels) for {{site.ai_gateway}} via the [`kong.conf`](/gateway/configuration/) file or the Admin API. You can control log verbosity by adjusting the `log_level` setting (for example, `info`, `notice`, `warn`, `error`, `crit`) to determine which log entries are captured.

When operating {{site.ai_gateway}} alongside {{site.base_gateway}}, logs are stored separately in each product's run time environment.

You can also use [logging Policies](/ai-gateway/policies/?category=logging) to route these logs to external systems, such as file systems, log aggregators, or monitoring tools.

## Log details

Each {{site.ai_gateway}} Policy returns a set of tokens. Log entries include the following details:

### Core logs

{{site.ai_gateway}} logs capture detailed information about the request and response payloads, token usage, model details, latency, and cost metrics. They provide a comprehensive view of each AI interaction.

{:.info}
> For [OpenAI Files API](https://developers.openai.com/api/reference/resources/files/methods/list) requests, {{site.ai_gateway}} records cost and token usage only when a client downloads a batch output file.
> See [Batch API pricing](/ai-cost-management/price-catalog/#batch-api-pricing).

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.payload.request`"
    description: The request payload sent to the upstream AI provider.
  - property: "`ai.proxy.payload.response`"
    description: The response payload received from the upstream AI provider.
  - property: "`ai.proxy.usage.prompt_tokens`"
    description: |
      The number of tokens used for prompting.
      The gateway reports this field only for text-based requests (chat, completions, embeddings).
      This field is deprecated.
      Use `ai.proxy.usage.input_tokens` instead, which the gateway reports for every request category.
  - property: "`ai.proxy.usage.prompt_tokens_details`"
    description: |
      A breakdown of prompt tokens (`cached_tokens`, `audio_tokens`, `cache_write_tokens`, `cache_write_tokens_by_ttl`).
  - property: "`ai.proxy.usage.prompt_tokens_details.cached_tokens`"
    description: |
      The number of prompt tokens read from the provider's prompt cache. This counts cache reads only. Cache writes are reported in `cache_write_tokens`.
  - property: "`ai.proxy.usage.prompt_tokens_details.cache_write_tokens`"
    description: |
      The total number of prompt tokens written to the provider's prompt cache, across all cache TTLs.
  - property: "`ai.proxy.usage.prompt_tokens_details.cache_write_tokens_by_ttl`"
    description: |
      An object that breaks `cache_write_tokens` down by cache TTL, with the keys `5m` and `1h`.
      For example, `{"5m": 3543, "1h": 0}`.
  - property: "`ai.proxy.usage.completion_tokens`"
    description: |
      The number of tokens used for completion.
      The gateway reports this field only for text-based responses (chat, completions).
      This field is deprecated.
      Use `ai.proxy.usage.output_tokens` instead, which the gateway reports for every request category.
  - property: "`ai.proxy.usage.completion_tokens_details`"
    description: |
       A breakdown of completion tokens (`rejected_prediction_tokens`, `reasoning_tokens`, `accepted_prediction_tokens`, `audio_tokens`).
  - property: "`ai.proxy.usage.total_tokens`"
    description: |
      The total number of tokens used (input + output).
  - property: "`ai.proxy.usage.input_tokens`"
    description: |
      The total number of input tokens across all modalities (text, image, audio, and video).
      The gateway reports this field for every request category, including text generation and embeddings.
  - property: "`ai.proxy.usage.input_tokens_details`"
    description: |
      A breakdown of input tokens by modality (`text_tokens`, `image_tokens`, `audio_tokens_count`, `video_tokens`).
      The breakdown also includes the cache fields `cached_tokens`, `cache_write_tokens`, and `cache_write_tokens_by_ttl`, with the same meaning as in `ai.proxy.usage.prompt_tokens_details`.
  - property: "`ai.proxy.usage.output_tokens`"
    description: |
      The total number of output tokens across all modalities (text, image, audio, and video).
      The gateway reports this field for every request category, including text generation and embeddings.
  - property: "`ai.proxy.usage.output_tokens_details`"
    description: |
      A breakdown of output tokens by modality (`text_tokens`, `audio_tokens`, `image_tokens`, `video_tokens`).
  - property: "`ai.proxy.usage.cost`"
    description: |
      The total cost of the request.
      This is the sum of `input_token_cost` and `output_token_cost`.
  - property: "`ai.proxy.usage.input_token_cost`"
    description: |
      The cost of the input side of the request, including cache-read, cache-write, and other input tokens.
  - property: "`ai.proxy.usage.output_token_cost`"
    description: |
      The cost of the output side of the request.
  - property: "`ai.proxy.usage.service_tier`"
    description: |
      The service tier the provider reported for the request, for example `flex`.
      The gateway logs this field only when the provider returns a service tier.
  - property: "`ai.proxy.usage.billing_region`"
    description: |
      The billing region of the request that selects the [regional price](/ai-cost-management/price-catalog/#regional-pricing) of the model.
      The gateway logs this field only when it can determine the request's region.
  - property: "`ai.proxy.usage.time_per_token`"
    description: |
      Average time to generate an output token (ms).
  - property: "`ai.proxy.usage.time_to_first_token`"
    description: |
      Time to receive the first output token (ms).
  - property: "`ai.proxy.meta.request_model`"
    description: The model used for the AI request.
  - property: "`ai.proxy.meta.response_model`"
    description: The model used to generate the AI response.
  - property: "`ai.proxy.meta.provider_name`"
    description: The name of the AI service provider.
  - property: "`ai.proxy.meta.plugin_id`"
    description: Unique identifier of the Policy instance.
  - property: "`ai.proxy.meta.model_id`"
    description: The ID of the [AI Model](/ai-gateway/entities/ai-model/) entity that handled the request.
  - property: "`ai.proxy.meta.llm_latency`"
    description: |
      Time taken by the LLM provider to generate the full response (ms).
  - property: "`ai.proxy.meta.request_mode`"
    description: |
      The request mode. Can be `oneshot`, `stream`, or `realtime`.
{% endtable %}

### AI AWS Guardrails logs

If you use the [AI AWS Guardrails Policy](/ai-gateway/policies/ai-aws-guardrails/), {{site.ai_gateway}} logs include fields under the `ai.proxy.aws-guardrails` object. These fields capture processing latency, the guardrails configuration applied, block reasons, and masking behavior.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.aws-guardrails.aws_region`"
    description: The AWS region where the guardrail was applied.
  - property: "`ai.proxy.aws-guardrails.guardrails_id`"
    description: The unique identifier of the guardrail configuration applied.
  - property: "`ai.proxy.aws-guardrails.guardrails_version`"
    description: "The version of the guardrail applied. Can be a numeric version or `DRAFT`."
  - property: "`ai.proxy.aws-guardrails.mode`"
    description: |
       The content guarding mode configured for the Policy. Possible values: `INPUT`, `OUTPUT`, `BOTH`.
  - property: "`ai.proxy.aws-guardrails.input_processing_latency`"
    description: The time, in milliseconds, spent processing the request through the guardrail.
  - property: "`ai.proxy.aws-guardrails.output_processing_latency`"
    description: The time, in milliseconds, spent processing the response through the guardrail.
  - property: "`ai.proxy.aws-guardrails.input_chunk_count`"
    description: The number of text units the Policy read for the request, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check, for example when `message_selection` matches nothing, or when an error ends the check before the Policy reads any text. Otherwise, the value is `1` when `config.chunking.enabled` is `false`. See [Text chunking](/ai-gateway/policies/ai-aws-guardrails/#text-chunking).
  - property: "`ai.proxy.aws-guardrails.output_chunk_count`"
    description: The number of text units the Policy read for the response, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check or an error ends it before the Policy reads any text. For a streamed response, the count adds up over all parts and includes calls that failed.
  - property: "`ai.proxy.aws-guardrails.input_block_reason`"
    description: The reason the request was blocked. Empty if the request was allowed.
  - property: "`ai.proxy.aws-guardrails.output_block_reason`"
    description: The reason the response was blocked. Empty if the response was allowed.
  - property: "`ai.proxy.aws-guardrails.input_masked`"
    description: "`true` if the request content was masked rather than blocked. Only present when `config.allow_masking` is `true`."
  - property: "`ai.proxy.aws-guardrails.output_masked`"
    description: "`true` if the response content was masked rather than blocked. Only present when `config.allow_masking` is `true`."
  - property: "`ai.proxy.aws-guardrails.input_block_source`"
    description: |
       The name of the Policy that blocked the request. Empty if the request was allowed.
  - property: "`ai.proxy.aws-guardrails.output_block_source`"
    description: |
       The name of the Policy that blocked the response. Empty if the response was allowed.
  - property: "`ai.proxy.aws-guardrails.input_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose request was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.aws-guardrails.output_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose response was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.aws-guardrails.guards_triggered_count`"
    description: |
       A counter that increments each time a block is triggered on either the input or output within a single request.
  - property: "`ai.proxy.aws-guardrails.input_faulty_prompt`"
    description: |
       The raw request prompt that was blocked. Only present when `config.log_blocked_content` is `true`.
  - property: "`ai.proxy.aws-guardrails.output_faulty_response`"
    description: |
       The raw response that was blocked. Only present when `config.log_blocked_content` is `true`.
{% endtable %}

### AI GCP Model Armor logs

If you use the [AI GCP Model Armor Policy](/ai-gateway/policies/ai-gcp-model-armor/), {{site.ai_gateway}} logs include fields under the `ai.proxy.gcp-model-armor` object. These fields capture the template applied, processing latency, and reasons for blocking when content is flagged.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.gcp-model-armor.template_id`"
    description: The GCP Model Armor template identifier applied to the request.
  - property: "`ai.proxy.gcp-model-armor.input_processing_latency`"
    description: The time, in milliseconds, spent processing the request through Model Armor.
  - property: "`ai.proxy.gcp-model-armor.output_processing_latency`"
    description: The time, in milliseconds, spent processing the response through Model Armor.
  - property: "`ai.proxy.gcp-model-armor.input_chunk_count`"
    description: The number of text units the Policy read for the request, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check, for example when `message_selection` matches nothing, or when an error ends the check before the Policy reads any text. Otherwise, the value is `1` when `config.chunking.enabled` is `false`. See [Text chunking](/ai-gateway/policies/ai-gcp-model-armor/#text-chunking).
  - property: "`ai.proxy.gcp-model-armor.output_chunk_count`"
    description: The number of text units the Policy read for the response, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check or an error ends it before the Policy reads any text. For a streamed response, the count adds up over all parts and includes calls that failed.
  - property: "`ai.proxy.gcp-model-armor.input_block_reason`"
    description: "The check type or types that caused the request to be blocked, comma-separated (for example, `sexually_explicit`, `dangerous`). Empty if the request was allowed."
  - property: "`ai.proxy.gcp-model-armor.output_block_reason`"
    description: "The check type or types that caused the response to be blocked, comma-separated. Empty if the response was allowed."
  - property: "`ai.proxy.gcp-model-armor.mode`"
    description: |
       The content guarding mode configured for the Policy. Possible values: `INPUT`, `OUTPUT`, `BOTH`.
  - property: "`ai.proxy.gcp-model-armor.input_block_source`"
    description: |
       The name of the Policy that blocked the request. Empty if the request was allowed.
  - property: "`ai.proxy.gcp-model-armor.output_block_source`"
    description: |
       The name of the Policy that blocked the response. Empty if the response was allowed.
  - property: "`ai.proxy.gcp-model-armor.input_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose request was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.gcp-model-armor.output_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose response was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.gcp-model-armor.guards_triggered_count`"
    description: |
       A counter that increments each time a block is triggered on either the input or output within a single request.
  - property: "`ai.proxy.gcp-model-armor.input_faulty_prompt`"
    description: |
       The raw request prompt that was blocked. Only present when `config.log_blocked_content` is `true`.
  - property: "`ai.proxy.gcp-model-armor.output_faulty_response`"
    description: |
       The raw response that was blocked. Only present when `config.log_blocked_content` is `true`.
{% endtable %}

### AI Azure Content Safety logs

If you use the [AI Azure Content Safety Policy](/ai-gateway/policies/ai-azure-content-safety/), {{site.ai_gateway}} writes to two separate log paths.

The first path records per-category severity data from the Azure Content Safety API. Each entry represents a category that breached its configured rejection threshold. Multiple entries can appear per request depending on which categories were configured and what was detected.

For information on categories and severity levels, see [Harm categories in Azure AI Content Safety](https://learn.microsoft.com/en-us/azure/foundry-classic/openai/concepts/content-filter-severity-levels).

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.audit.azure_content_safety.<CATEGORY>`"
    description: "The numeric rejection severity threshold for the category that was breached (for example, `Hate`, `Violence`). Defined by `config.categories[*].rejection_level`. Multiple entries can appear per request."
{% endtable %}

The second path records Policy metadata and block reasons under the `ai.proxy.azure-content-safety` object:

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.azure-content-safety.azure_tenant_id`"
    description: The Azure tenant ID used for authentication.
  - property: "`ai.proxy.azure-content-safety.azure_client_id`"
    description: The Azure client ID used for authentication.
  - property: "`ai.proxy.azure-content-safety.azure_api_version`"
    description: The Azure Content Safety API version used for the request.
  - property: "`ai.proxy.azure-content-safety.azure_content_safety_url`"
    description: The Azure Content Safety endpoint URL.
  - property: "`ai.proxy.azure-content-safety.input_processing_latency`"
    description: The time, in milliseconds, spent processing the request through Azure Content Safety.
  - property: "`ai.proxy.azure-content-safety.output_processing_latency`"
    description: The time, in milliseconds, spent processing the response through Azure Content Safety.
  - property: "`ai.proxy.azure-content-safety.input_chunk_count`"
    description: The number of text units the Policy read for the request, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check, for example when `message_selection` matches nothing, or when an error ends the check before the Policy reads any text. Otherwise, the value is `1` when `config.chunking.enabled` is `false`. See [Text chunking](/ai-gateway/policies/ai-azure-content-safety/#text-chunking).
  - property: "`ai.proxy.azure-content-safety.output_chunk_count`"
    description: The number of text units the Policy read for the response, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check or an error ends it before the Policy reads any text. For a streamed response, the count adds up over all parts and includes calls that failed.
  - property: "`ai.proxy.azure-content-safety.input_block_reason`"
    description: The reason the request was blocked. Empty if the request was allowed.
  - property: "`ai.proxy.azure-content-safety.output_block_reason`"
    description: The reason the response was blocked. Empty if the response was allowed.
  - property: "`ai.proxy.azure-content-safety.mode`"
    description: |
       The content guarding mode configured for the Policy. Possible values: `INPUT`, `OUTPUT`, `BOTH`.
  - property: "`ai.proxy.azure-content-safety.input_block_source`"
    description: |
       The name of the Policy that blocked the request. Empty if the request was allowed.
  - property: "`ai.proxy.azure-content-safety.output_block_source`"
    description: |
       The name of the Policy that blocked the response. Empty if the response was allowed.
  - property: "`ai.proxy.azure-content-safety.input_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose request was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.azure-content-safety.output_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose response was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.azure-content-safety.guards_triggered_count`"
    description: |
       A counter that increments each time a block is triggered on either the input or output within a single request.
  - property: "`ai.proxy.azure-content-safety.input_faulty_prompt`"
    description: |
       The raw request prompt that was blocked. Only present when `config.log_blocked_content` is `true`.
  - property: "`ai.proxy.azure-content-safety.output_faulty_response`"
    description: |
       The raw response that was blocked. Only present when `config.log_blocked_content` is `true`.
{% endtable %}

### AI Lakera Guard logs

If you use the [AI Lakera Guard Policy](/ai-gateway/policies/ai-lakera-guard/), {{site.ai_gateway}} logs include additional fields under the `ai.proxy.lakera-guard` object. These fields capture processing latency, Lakera-assigned request UUIDs, block reasons, and violation details when requests or responses are blocked.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.lakera-guard.lakera_service_url`"
    description: "The Lakera API endpoint used for inspection (for example, `https://api.lakera.ai/v2/guard`)."
  - property: "`ai.proxy.lakera-guard.lakera_project_id`"
    description: "The Lakera project identifier used for the inspection. Defaults to `default` if no project ID is configured."
  - property: "`ai.proxy.lakera-guard.mode`"
    description: |
       The content guarding mode configured for the Policy. Possible values: `INPUT`, `OUTPUT`, `BOTH`.
  - property: "`ai.proxy.lakera-guard.input_processing_latency`"
    description: The time, in milliseconds, that Lakera took to process the request.
  - property: "`ai.proxy.lakera-guard.output_processing_latency`"
    description: The time, in milliseconds, that Lakera took to process the response.
  - property: "`ai.proxy.lakera-guard.input_chunk_count`"
    description: The number of text units the Policy read for the request, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check, for example when `message_selection` matches nothing, or when an error ends the check before the Policy reads any text. Otherwise, the value is `1` when `config.chunking.enabled` is `false`. See [Text chunking](/ai-gateway/policies/ai-lakera-guard/#text-chunking).
  - property: "`ai.proxy.lakera-guard.output_chunk_count`"
    description: The number of text units the Policy read for the response, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check or an error ends it before the Policy reads any text. For a streamed response, the count adds up over all parts and includes calls that failed.
  - property: "`ai.proxy.lakera-guard.input_request_uuid`"
    description: The unique identifier assigned by Lakera for the inspected request.
  - property: "`ai.proxy.lakera-guard.output_request_uuid`"
    description: The unique identifier assigned by Lakera for the inspected response.
  - property: "`ai.proxy.lakera-guard.input_block_reason`"
    description: The detector type that caused Lakera to block the request. Empty if the request was allowed.
  - property: "`ai.proxy.lakera-guard.output_block_reason`"
    description: The detector type that caused Lakera to block the response. Empty if the response was allowed.
  - property: "`ai.proxy.lakera-guard.input_block_detail`"
    description: "An array of violation objects present when Lakera blocks a request. Each object includes `policy_id`, `detector_id`, `project_id`, `message_id`, `detected` (boolean), and `detector_type` (for example, `moderated_content/hate`)."
  - property: "`ai.proxy.lakera-guard.output_block_detail`"
    description: "An array of violation objects present when Lakera blocks a response. The structure matches `input_block_detail`."
  - property: "`ai.proxy.lakera-guard.input_block_source`"
    description: |
       The name of the Policy that blocked the request. Empty if the request was allowed.
  - property: "`ai.proxy.lakera-guard.output_block_source`"
    description: |
       The name of the Policy that blocked the response. Empty if the response was allowed.
  - property: "`ai.proxy.lakera-guard.input_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose request was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.lakera-guard.output_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose response was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.lakera-guard.guards_triggered_count`"
    description: |
       A counter that increments each time a block is triggered on either the input or output within a single request.
  - property: "`ai.proxy.lakera-guard.input_faulty_prompt`"
    description: |
       The raw request prompt that was blocked. Only present when `config.log_blocked_content` is `true`.
  - property: "`ai.proxy.lakera-guard.output_faulty_response`"
    description: |
       The raw response that was blocked. Only present when `config.log_blocked_content` is `true`.
{% endtable %}

### AI Custom Guardrail logs 

If you use the [AI Custom Guardrail Policy](/ai-gateway/policies/ai-custom-guardrail/), {{site.ai_gateway}} logs include additional fields under the `custom-guardrail` object. These fields record guardrail processing latency, block reasons, and the source and AI Consumer identity associated with any triggered guards.

The following fields appear in structured AI logs when the AI Custom Guardrail Policy is enabled:

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.custom-guardrail.mode`"
    description: |
      The inspection mode configured for the guardrail. For example, `BOTH` means both input and output are inspected.
  - property: "`ai.proxy.custom-guardrail.input_processing_latency`"
    description: The time (in milliseconds) taken to process the input through the guardrail.
  - property: "`ai.proxy.custom-guardrail.output_processing_latency`"
    description: The time (in milliseconds) taken to process the output through the guardrail.
  - property: "`ai.proxy.custom-guardrail.input_chunk_count`"
    description: The number of text units the Policy read for the request, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check, for example when `message_selection` matches nothing, or when an error ends the check before the Policy reads any text. Otherwise, the value is `1` when `config.chunking.enabled` is `false`. See [Text chunking](/ai-gateway/policies/ai-custom-guardrail/#text-chunking).
  - property: "`ai.proxy.custom-guardrail.output_chunk_count`"
    description: The number of text units the Policy read for the response, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check or an error ends it before the Policy reads any text. For a streamed response, the count adds up over all parts and includes calls that failed.
  - property: "`ai.proxy.custom-guardrail.input_block_reason`"
    description: The reason the input was blocked. Empty if the input was not blocked.
  - property: "`ai.proxy.custom-guardrail.output_block_reason`"
    description: The reason the output was blocked. Empty if the output was not blocked.
  - property: "`ai.proxy.custom-guardrail.input_block_source`"
    description: The source that triggered the input block (for example, `ai-custom-guardrail`). Empty if the input was not blocked.
  - property: "`ai.proxy.custom-guardrail.output_block_source`"
    description: The source that triggered the output block. Empty if the output was not blocked.
  - property: "`ai.proxy.custom-guardrail.input_block_consumer_id`"
    description: the AI Consumer ID associated with the blocked input request. Set to `unknown` if the AI Consumer can't be identified.
  - property: "`ai.proxy.custom-guardrail.output_block_consumer_id`"
    description: the AI Consumer ID associated with the blocked output response. Empty if the output was not blocked.
  - property: "`ai.proxy.custom-guardrail.guards_triggered_count`"
    description: The number of individual guard rules that were triggered during the request.
{% endtable %}

{:.info}
> The Policy also allows you to define [custom metrics](/ai-gateway/policies/ai-custom-guardrail/#metrics) based on Lua expressions.

### AI NVIDIA NeMo Guardrail logs

If you use the [AI NVIDIA NeMo Guardrail Policy](/ai-gateway/policies/ai-nvidia-nemo-guardrail/), {{site.ai_gateway}} logs include fields under the `ai.proxy.nvidia-nemo-guardrail` object. These fields capture the guarding mode, processing latency, block reasons, and violation details when requests or responses are blocked.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.nvidia-nemo-guardrail.mode`"
    description: |
       The content guarding mode configured for the Policy. Possible values: `INPUT`, `OUTPUT`, `BOTH`.
  - property: "`ai.proxy.nvidia-nemo-guardrail.input_processing_latency`"
    description: The time, in milliseconds, spent processing the request through NeMo Guardrails.
  - property: "`ai.proxy.nvidia-nemo-guardrail.output_processing_latency`"
    description: The time, in milliseconds, spent processing the response through NeMo Guardrails.
  - property: "`ai.proxy.nvidia-nemo-guardrail.input_chunk_count`"
    description: The number of text units the Policy read for the request, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check, for example when `message_selection` matches nothing, or when an error ends the check before the Policy reads any text. Otherwise, the value is `1` when `config.chunking.enabled` is `false`. See [Text chunking](/ai-gateway/policies/ai-nvidia-nemo-guardrail/#text-chunking).
  - property: "`ai.proxy.nvidia-nemo-guardrail.output_chunk_count`"
    description: The number of text units the Policy read for the response, where a text unit is one chunk or one masking boundary window. The value is `0` when the Policy skips the check or an error ends it before the Policy reads any text. For a streamed response, the count adds up over all parts and includes calls that failed.
  - property: "`ai.proxy.nvidia-nemo-guardrail.input_block_reason`"
    description: "The name of the rail that blocked the request, for example `self check input`. Empty if the request was allowed."
  - property: "`ai.proxy.nvidia-nemo-guardrail.output_block_reason`"
    description: "The name of the rail that blocked the response, for example `self check output`. Empty if the response was allowed."
  - property: "`ai.proxy.nvidia-nemo-guardrail.input_block_source`"
    description: |
       The name of the Policy that blocked the request, for example `ai-nvidia-nemo-guardrail`. Empty if the request was allowed.
  - property: "`ai.proxy.nvidia-nemo-guardrail.output_block_source`"
    description: |
       The name of the Policy that blocked the response. Empty if the response was allowed.
  - property: "`ai.proxy.nvidia-nemo-guardrail.input_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose request was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.nvidia-nemo-guardrail.output_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose response was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.proxy.nvidia-nemo-guardrail.input_faulty_prompt`"
    description: |
       The raw request prompt that was blocked. Only present when `config.log_blocked_content` is `true`.
  - property: "`ai.proxy.nvidia-nemo-guardrail.output_faulty_response`"
    description: |
       The raw response that was blocked. Only present when `config.log_blocked_content` is `true`.
{% endtable %}

A blocked request or response also populates the shared `ai.proxy.guardrail_triggered` object, common across AI guardrail policies:

* `blocked_content`: The content that triggered the block.
* `block_source`: The Policy that produced the block.
* `block_direction`: `AI_GUARDRAIL_BLOCK_INPUT` or `AI_GUARDRAIL_BLOCK_OUTPUT`.

This object is populated even when the Policy has `config.continue_on_detection` set to `true`, in which case the request or response isn't blocked.
The [AI Prompt Guard](/ai-gateway/policies/ai-prompt-guard/) and [AI Semantic Prompt Guard](/ai-gateway/policies/ai-semantic-prompt-guard/) Policies also populate this object starting from {{site.ai_gateway}} 2.3.

### AI Prompt Guard, AI Semantic Prompt Guard, and AI Semantic Response Guard logs

If you use the [AI Prompt Guard](/ai-gateway/policies/ai-prompt-guard/), [AI Semantic Prompt Guard](/ai-gateway/policies/ai-semantic-prompt-guard/), or [AI Semantic Response Guard](/ai-gateway/policies/ai-semantic-response-guard/) Policy, {{site.ai_gateway}} 2.3 and later can log the content that the Policy blocked.
Set `config.log_blocked_content` to `true` to enable it.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy[\"prompt-guard\"].input_faulty_prompt`"
    description: |
       The raw request prompt that the AI Prompt Guard Policy blocked. Only present when `config.log_blocked_content` is `true`.
  - property: "`ai.proxy[\"semantic-prompt-guard\"].input_faulty_prompt`"
    description: |
       The raw request prompt that the AI Semantic Prompt Guard Policy blocked. Only present when `config.log_blocked_content` is `true`.
  - property: "`ai.proxy[\"semantic-response-guard\"].output_faulty_response`"
    description: |
       The raw response that the AI Semantic Response Guard Policy blocked. For streaming responses, this is the blocked chunk. Only present when `config.log_blocked_content` is `true`.
{% endtable %}

The AI Prompt Guard, AI Semantic Prompt Guard, and AI Semantic Response Guard Policies populate the shared `ai.proxy.guardrail_triggered` object starting from {{site.ai_gateway}} 2.3, including when `config.continue_on_detection` is `true`.

### AI PII Sanitizer logs

If you use the [AI PII Sanitizer Policy](/ai-gateway/policies/ai-sanitizer/), {{site.ai_gateway}} logs include additional fields that provide insight into the detection and redaction of personally identifiable information (PII). These fields track the number of entities identified and sanitized, the time taken to process the payload, and detailed metadata about each sanitized item, including the original value, redacted value, and detected entity type.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.sanitizer.pii_identified`"
    description: The number of PII entities detected in the input payload.
  - property: "`ai.sanitizer.pii_sanitized`"
    description: The number of PII entities that were anonymized or redacted.
  - property: "`ai.sanitizer.duration`"
    description: The time taken (in milliseconds) by the `ai-pii-service` container to process the payload.
  - property: "`ai.sanitizer.sanitized_items`"
    description: A list of sanitized PII entities, each including the original text, redacted text, and the entity type.
  - property: "`ai.sanitizer.input_block_source`"
    description: |
       The name of the Policy that blocked the request. Empty if the request was allowed.
  - property: "`ai.sanitizer.output_block_source`"
    description: |
       The name of the Policy that blocked the response. Empty if the response was allowed.
  - property: "`ai.sanitizer.input_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose request was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.sanitizer.output_block_consumer_id`"
    description: |
       The ID of the AI Consumer whose response was blocked, or `unknown` if no AI Consumer identity was resolved.
  - property: "`ai.sanitizer.guards_triggered_count`"
    description: |
       A counter that increments each time a block is triggered on either the input or output within a single request.
{% endtable %}

### AI Prompt Compressor logs 

When the [AI Prompt Compressor Policy](/ai-gateway/policies/ai-prompt-compressor/) is enabled, additional logs record token counts before and after compression, the number of compressed messages, the compression time, and metadata about the compression method and model used.

The following fields summarize the compression for the whole request:

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.compressor.provider`"
    description: The compression provider, `kong` or `headroom`.
  - property: "`ai.compressor.original_token_count`"
    description: The total number of tokens before compression.
  - property: "`ai.compressor.compress_token_count`"
    description: The total number of tokens after compression.
  - property: "`ai.compressor.save_token_count`"
    description: The total number of tokens saved by compression (original minus compressed).
  - property: "`ai.compressor.compressed_message_count`"
    description: The number of compressed messages.
  - property: "`ai.compressor.duration`"
    description: The time the compressor took, in milliseconds.
  - property: "`ai.compressor.compress_type`"
    description: The type or method of compression used. Not set when the provider is `headroom`.
{% endtable %}

The `ai.compressor.compress_items` array holds one entry for each compressed message. The `headroom` provider reports one entry for the whole request. For more information, see [Headroom compressor service](/ai-gateway/policies/ai-prompt-compressor/#headroom-compressor-service) and [Compress agent traffic with Headroom using {{site.operator_product_name}}](/operator/konnect/how-to/ai-gateway-headroom/).

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`original_token_count`"
    description: The number of tokens before compression.
  - property: "`compress_token_count`"
    description: The number of tokens after compression.
  - property: "`save_token_count`"
    description: The number of tokens saved by compression (original minus compressed).
  - property: "`compress_value`"
    description: The compression ratio applied.
  - property: "`compress_type`"
    description: The type or method of compression used.
  - property: "`compressor_model`"
    description: The model used to perform the compression.
  - property: "`msg_id`"
    description: The identifier of the message that was compressed.
  - property: "`information`"
    description: A summary of the compression result. For the `headroom` provider, it lists the transforms that Headroom applied and, when the request runs in a Headroom session, the Headroom session fields. For more information, see [Headroom session fields](/ai-gateway/policies/ai-prompt-compressor/#headroom-session-fields).
{% endtable %}

### AI RAG Injector logs

If you use the [AI RAG Injector Policy](/ai-gateway/policies/ai-rag-injector/), {{site.ai_gateway}} logs include additional fields that provide detailed information about the retrieval-augmented generation process. These fields track the vector database used, whether relevant context was injected into the prompt, the latency of data fetching, and embedding metadata such as tokens used and the embedding provider and model used.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.rag-inject.vector_db`"
    description: The vector database used (for example, `pgvector`).
  - property: "`ai.proxy.rag-inject.injected`"
    description: Boolean indicating if RAG injection occurred.
  - property: "`ai.proxy.rag-inject.fetch_latency`"
    description: The fetch latency in milliseconds.
  - property: "`ai.proxy.rag-inject.chunk_ids`"
    description: List of chunk IDs retrieved.
  - property: "`ai.proxy.rag-inject.embeddings_latency`"
    description: Time taken to generate embeddings, in milliseconds.
  - property: "`ai.proxy.rag-inject.embeddings_tokens`"
    description: Number of tokens used for embeddings.
  - property: "`ai.proxy.rag-inject.embeddings_provider`"
    description: Provider used to generate embeddings.
  - property: "`ai.proxy.rag-inject.embeddings_model`"
    description: Model used to generate embeddings.
{% endtable %}

### AI Semantic Cache logs
If you use the [AI Semantic Cache Policy](/ai-gateway/policies/ai-semantic-cache/), {{site.ai_gateway}} logs include additional fields under the cache object for each Policy entry. These fields provide insight into cache behavior, such as whether a response was served from cache, how long it took to fetch, and which embedding provider and model were used if applicable.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.cache.cache_status`"
    description: |
      The cache status. This can be `Hit`, `Miss`, `Bypass`, or `Refresh`.
  - property: "`ai.proxy.cache.fetch_latency`"
    description: The time, in milliseconds, it took to return a cached response.
  - property: "`ai.proxy.cache.embeddings_provider`"
    description: The provider used to generate the embeddings.
  - property: "`ai.proxy.cache.embeddings_model`"
    description: The model used to generate the embeddings.
  - property: "`ai.proxy.cache.embeddings_latency`"
    description: The time taken to generate the embeddings.
{% endtable %}

{:.info}
> **Note:** When returning a cached response, `time_per_token` and `llm_latency` are omitted.
> The cache response can be returned either as a semantic cache or an exact cache. If it's returned as a semantic cache, it will include additional details such as the embeddings provider, embeddings model, and embeddings latency.

### AI LLM as Judge logs

If you use the [AI LLM as Judge Policy](/ai-gateway/policies/ai-llm-as-judge/), {{site.ai_gateway}} logs include additional fields under the `ai-llm-as-judge` object. These fields provide insight into evaluation behavior, such as which models were scored, latency, and the numeric accuracy assigned by the judge.

{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.ai-llm-as-judge.meta.llm_latency`"
    description: The time, in milliseconds, that the judge model took to return a score.
  - property: "`ai.proxy.ai-llm-as-judge.meta.request_model`"
    description: The candidate model being evaluated by the judge.
  - property: "`ai.proxy.ai-llm-as-judge.meta.response_model`"
    description: "The model used as the judge (for example, `gpt-4o`)."
  - property: "`ai.proxy.ai-llm-as-judge.meta.provider_name`"
    description: "The provider of the judge model (for example, `openai`)."
  - property: "`ai.proxy.ai-llm-as-judge.meta.request_mode`"
    description: "The mode used for evaluation (for example, `oneshot`)."
  - property: "`ai.proxy.ai-llm-as-judge.usage.llm_accuracy`"
    description: The numeric accuracy score (1-100) returned by the judge model.
{% endtable %}


### AI MCP logs

If you create an [AI MCP Server](/ai-gateway/entities/ai-mcp-server/), {{site.ai_gateway}} logs include additional fields under the `ai.mcp` object. These fields provide insight into Model Context Protocol (MCP) traffic, including session IDs, JSON-RPC request/response payloads, latency, tool usage, and access control audit entries.

The MCP log structure groups traffic by **MCP session ID** for `2025-06-18` and `2025-11-25` traffic, with each session containing zero or more recorded JSON-RPC requests. 

{% new_in 2.1 %} `2026-07-28` traffic has no session concept, so each entry is a single stateless request with no `mcp_session_id` field. See [MCP version support](/ai-gateway/mcp-version-support/) for other differences between revisions.

<!-- vale off -->
{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.mcp.mcp_session_id`"
    description: |
      The ID of the MCP session. A session can contain multiple requests. Only present for `2025-06-18` and `2025-11-25` traffic. 
      
      {% new_in 2.1 %} `2026-07-28` removes the session concept, so this field is absent for that traffic.
  - property: '`ai.mcp.mcp_server_id` {% new_in 2.1 %}'
    description: The UUID of the AI MCP Server entity that handled the request.
  - property: '`ai.mcp.protocol_version` {% new_in 2.1 %}'
    description: "The negotiated MCP protocol revision for the request (for example, `2026-07-28`)."
  - property: "`ai.mcp.rpc`"
    description: |
      An array of recorded JSON-RPC requests. Only JSON-RPC traffic is logged.

      A call denied by an access control rule doesn't produce an `rpc` entry at all, since the runtime rejects it before dispatching the request as an RPC. Only the `ai.mcp.audit` entry records a denied call.
  - property: "`ai.mcp.rpc[].id`"
    description: The ID of the JSON-RPC request. Not all JSON-RPC requests have an ID.
  - property: "`ai.mcp.rpc[].latency`"
    description: The latency of the JSON-RPC request, in milliseconds.
  - property: "`ai.mcp.rpc[].payload.request`"
    description: The request payload of the JSON-RPC request, serialized as a JSON string.
  - property: "`ai.mcp.rpc[].payload.response`"
    description: The response payload of the JSON-RPC request, serialized as a JSON string.
  - property: "`ai.mcp.rpc[].method`"
    description: The JSON-RPC method name.
  - property: "`ai.mcp.rpc[].tool_name`"
    description: |
      If the method is a tool call, the name of the tool being invoked:
      - Parsed from the JSON-RPC body for `2025-06-18` and `2025-11-25` traffic
      - {% new_in 2.1 %} Populated from the `Mcp-Name` header for `2026-07-28` traffic, since that revision requires the header on every call.
  - property: "`ai.mcp.rpc[].error`"
    description: The error message if an error occurred during the request.
  - property: "`ai.mcp.rpc[].response_body_size`"
    description: The size of the JSON-RPC response body, in bytes.
  - property: "`ai.mcp.audit`"
    description: |
      An array of access control audit entries. Each entry records whether access was allowed or denied for a specific MCP primitive or globally.
  - property: "`ai.mcp.audit[].primitive_name`"
    description: |
      The name of the MCP primitive (for example, `list_users`).
  - property: "`ai.mcp.audit[].primitive`"
    description: |
      The type of MCP primitive (for example, `tool`, `resource`, or `prompt`).
  - property: "`ai.mcp.audit[].action`"
    description: |
      The access control decision: `allow` or `deny`.
  - property: "`ai.mcp.audit[].consumer.name`"
    description: |
      The name of the AI Consumer making the request.
  - property: "`ai.mcp.audit[].consumer.id`"
    description: |
      The UUID of the AI Consumer.
  - property: "`ai.mcp.audit[].consumer.identifier`"
    description: |
      The type of AI Consumer identifier (for example, `consumer_group`).
  - property: "`ai.mcp.audit[].scope`"
    description: |
      The scope of the access control check.
{% endtable %}
<!-- vale on -->

### AI MCP Sanitizer logs

If you use the [AI MCP Sanitizer Policy](/ai-gateway/policies/ai-mcp-sanitizer/), {{site.ai_gateway}} logs include sanitization details under the `ai.mcp` object.

{% include md/ai-gateway/v2/mcp-sanitizer-logs.md %}

The following example shows an `ai.mcp` log entry for a `tools/call` request in which the Policy sanitized an email address and a name in the tool arguments.
By default, `original_text` keeps only its first and last character:

```json
{
  "ai": {
    "mcp": {
      "rpc": [
        {
          "method": "tools/call",
          "latency": 96,
          "id": "31",
          "tool_name": "create-user",
          "sanitizer": {
            "identified": 2,
            "sanitized": 2,
            "duration": 29,
            "sanitized_items": [
              {
                "entity_type": "EMAIL_ADDRESS",
                "original_text": "j******************m",
                "redact_text": "PLACEHOLDER1",
                "count": 1
              },
              {
                "entity_type": "PERSON",
                "original_text": "J**e",
                "redact_text": "PLACEHOLDER2",
                "count": 1
              }
            ]
          },
          "response_body_size": 279
        }
      ]
    }
  }
}
```
{:.no-copy-code}

### AI A2A Proxy logs 

If you create an [AI Agent](/ai-gateway/entities/ai-agent/), {{site.ai_gateway}} logs include additional fields under the `ai.a2a` object when `log_statistics` is enabled. These fields provide observability into Agent-to-Agent (A2A) protocol traffic, including operation names, task lifecycle state, latency, streaming metrics, and optional request/response payloads.

{% include /md/ai-gateway/v2/log-output-fields.md %}

## Example log entries

### LLM traffic entry

The following example shows a structured {{site.ai_gateway}} log entry:

```json
{
  "ai": {
    "payload": {
      "request": "$OPTIONAL_PAYLOAD_REQUEST"
    },
    "proxy": {
      "payload": {
        "response": "$OPTIONAL_PAYLOAD_RESPONSE"
      },
      "usage": {
      "time_per_token": 30.142857142857,
      "time_to_first_token": 631,
      "completion_tokens": 21,
      "completion_tokens_details": {
        "rejected_prediction_tokens": 0,
        "reasoning_tokens": 0,
        "accepted_prediction_tokens": 0,
        "audio_tokens": 0
      },
      "prompt_tokens_details": {
        "cached_tokens": 0,
        "audio_tokens": 0
      },
      "prompt_tokens": 14,
      "total_tokens": 35,
      "cost": 0
    },
      "meta": {
        "request_model": "command",
        "provider_name": "cohere",
        "response_model": "command",
        "plugin_id": "546c3856-24b3-469a-bd6c-f6083babd2cd",
        "llm_latency": 2670
      },
      "cache": {
        "cache_status": "Hit",
        "fetch_latency": 12,
        "embeddings_provider": "openai",
        "embeddings_model": "text-embedding-ada-002",
        "embeddings_latency": 42
      },
      "aws-guardrails": {
        "guardrails_id": "gr-1234abcd",
        "guardrails_version": "DRAFT",
        "aws_region": "us-west-2",
        "mode": "BOTH",
        "input_processing_latency": 134,
        "output_processing_latency": 278,
        "input_block_reason": "",
        "output_block_reason": "",
        "input_block_source": "",
        "output_block_source": "",
        "input_block_consumer_id": "",
        "output_block_consumer_id": "",
        "guards_triggered_count": 0
      },
      "rag-inject": {
        "vector_db": "pgvector",
        "injected": true,
        "fetch_latency": 154,
        "chunk_ids": ["chunk-1", "chunk-2"],
        "embeddings_latency": 37,
        "embeddings_tokens": 62,
        "embeddings_provider": "openai",
        "embeddings_model": "text-embedding-ada-002"
      }
    },
    "compressor": {
      "provider": "kong",
      "original_token_count": 845,
      "compress_token_count": 485,
      "save_token_count": 360,
      "compressed_message_count": 1,
      "duration": 120,
      "compress_type": "rate",
      "compress_items": [
        {
          "original_token_count": 845,
          "compress_token_count": 485,
          "save_token_count": 360,
          "compress_value": 0.5,
          "compress_type": "rate",
          "compressor_model": "microsoft/llmlingua-2-bert-base-multilingual-cased-meetingbank",
          "msg_id": 1,
          "information": "Compression was performed and saved 360 tokens"
        }
      ]
    },
    "sanitizer": {
      "pii_identified": 3,
      "pii_sanitized": 3,
      "duration": 65,
      "sanitized_items": [
        {
          "entity_type": "EMAIL",
          "original": "jane.doe@example.com",
          "sanitized": "[REDACTED]"
        },
        {
          "entity_type": "PHONE_NUMBER",
          "original": "555-123-4567",
          "sanitized": "[REDACTED]"
        }
      ]
    },
    "audit": {
      "azure_content_safety": {
        "Hate": "High",
        "Violence": "Medium"
      }
    }
  }
}
```

### MCP traffic entry

The following example shows an MCP log entry for `2025-06-18` or `2025-11-25` traffic, which is session-based:

```json
{
  "ai": {
    "mcp": {
      "mcp_session_id": "abc123session",
      "rpc": [
        {
          "method": "tools/call",
          "latency": 6,
          "id": "2",
          "response_body_size": 5030,
          "tool_name": "list_orders"
        }
      ],
      "audit": [
        {
          "primitive_name": "list_orders",
          "consumer": {
            "id": "6c95a611-9991-407b-b1c3-bc608d3bccc3",
            "name": "admin",
            "identifier": "consumer_group"
          },
          "scope": "primitive",
          "primitive": "tool",
          "action": "allow"
        }
      ]
    }
  }
}
```



{% new_in 2.1 %} `2026-07-28` traffic has no session concept, so there's no `mcp_session_id` field, and `tool_name` comes from the `Mcp-Name` header instead of the JSON-RPC body. An allowed call produces both an `rpc` entry and an `audit` entry:

```json
{
  "ai": {
    "mcp": {
      "mcp_server_id": "1da5a575-20a4-402a-85b4-ffc19f4c3e4a",
      "protocol_version": "2026-07-28",
      "rpc": [
        {
          "method": "tools/call",
          "latency": 4,
          "id": "3",
          "response_body_size": 2210,
          "tool_name": "list_orders"
        }
      ],
      "audit": [
        {
          "primitive_name": "list_orders",
          "consumer": {
            "id": "6c95a611-9991-407b-b1c3-bc608d3bccc3",
            "name": "admin",
            "identifier": "consumer_group"
          },
          "scope": "primitive",
          "primitive": "tool",
          "action": "allow"
        }
      ]
    }
  }
}
```

A call denied by an access control rule has no `rpc` entry, only the `audit` entry recording the decision:

```json
{
  "ai": {
    "mcp": {
      "mcp_server_id": "1da5a575-20a4-402a-85b4-ffc19f4c3e4a",
      "protocol_version": "2026-07-28",
      "audit": [
        {
          "primitive_name": "list_users",
          "consumer": {
            "id": "b2f6a2b1-6a15-4e3f-9e0b-6a2f7a1c9d10",
            "name": "developer",
            "identifier": "consumer_group"
          },
          "scope": "primitive",
          "primitive": "tool",
          "action": "deny"
        }
      ]
    }
  }
}
```
