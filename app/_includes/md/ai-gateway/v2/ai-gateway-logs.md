{{site.ai_gateway}} collects logs for [AI Policies](/ai-gateway/policies/). This allows you to aggregate AI usage analytics across various providers.

Each log entry includes the following details:

<!--vale off-->
{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.proxy.payload.request`"
    description: The request payload.
  - property: "`ai.proxy.payload.response`"
    description: The response payload.
  - property: "`ai.proxy.usage.input_tokens`"
    description: The number of input tokens.
  - property: "`ai.proxy.usage.output_tokens`"
    description: The number of output tokens.
  - property: "`ai.proxy.usage.prompt_tokens`"
    description: |
      Deprecated. Use `input_tokens` instead. Written for text generation and embeddings requests only.
  - property: "`ai.proxy.usage.completion_tokens`"
    description: |
      Deprecated. Use `output_tokens` instead. Written for text generation and embeddings requests only.
  - property: "`ai.proxy.usage.total_tokens`"
    description: The total number of tokens used.
  - property: "`ai.proxy.usage.cost`"
    description: The total cost of the request (input and output cost).
  - property: "`ai.proxy.usage.input_token_cost`"
    description: The cost of the input tokens.
  - property: "`ai.proxy.usage.output_token_cost`"
    description: The cost of the output tokens.
  - property: "`ai.proxy.usage.time_per_token`"
    description: The average time to generate an output token, in milliseconds.
  - property: "`ai.proxy.usage.time_to_first_token`"
    description: The time, in milliseconds, until the first token of the response.
  - property: "`ai.proxy.meta.request_model`"
    description:  The model used for the AI request.
  - property: "`ai.proxy.meta.provider_name`"
    description:  The name of the AI service provider.
  - property: "`ai.proxy.meta.response_model`"
    description:  The model used for the AI response.
  - property: "`ai.proxy.meta.model_id`"
    description: The ID of the [AI Model](/ai-gateway/entities/ai-model/) that handled the request.
  - property: "`ai.proxy.meta.plugin_id`"
    description:  The unique identifier of the plugin.
  - property: "`ai.proxy.meta.request_mode`"
    description: How the request was processed. This can be `oneshot`, `stream`, or `realtime`.
  - property: "`ai.proxy.meta.operation_name`"
    description: The type of operation. This can be `chat`, `embeddings`, or `generate_content`.
  - property: "`ai.proxy.meta.llm_latency`"
    description: The time, in milliseconds, it took the LLM provider to generate the full response.
  - property: "`ai.proxy.cache.cache_status`"
    description: The cache status. This can be `hit`, `miss`, `bypass`, `refresh`, or `failed`.
  - property: "`ai.proxy.cache.fetch_latency`"
    description: The time, in milliseconds, it took to return a cache response.
  - property: "`ai.proxy.cache.vector_db`"
    description: For semantic caching, the vector database used for the cache.
  - property: "`ai.proxy.cache.embeddings_provider`"
    description: For semantic caching, the provider used to generate the embeddings.
  - property: "`ai.proxy.cache.embeddings_model`"
    description: For semantic caching, the model used to generate the embeddings.
  - property: "`ai.proxy.cache.embeddings_latency`"
    description: For semantic caching, the time taken to generate the embeddings.
  - property: "`ai.proxy.cache.embeddings_tokens`"
    description: For semantic caching, the number of tokens used to generate the embeddings.
  - property: "`ai.proxy.cache.cost_savings`"
    description: For semantic caching, the cost of the LLM request that a cache hit avoided. Only present on a cache hit.
{% endtable %}
<!--vale on-->
