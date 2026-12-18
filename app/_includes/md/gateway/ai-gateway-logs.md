{{site.base_gateway}} collects logs for the [{{site.ai_gateway}} plugins](/plugins/?category=ai). This allows you to aggregate AI usage analytics across various providers.

Each log entry includes the following details:

{:.info}
> Starting in {{site.base_gateway}} 3.9, the AI Proxy, AI Proxy Advanced, and AI Semantic Cache plugins write these fields under `ai.proxy` instead of `ai.$PLUGIN_NAME`.

<!--vale off-->
{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.$PLUGIN_NAME.payload.request`"
    description: The request payload.
  - property: "`ai.$PLUGIN_NAME.payload.response`"
    description: The response payload.
  - property: "`ai.$PLUGIN_NAME.usage.prompt_tokens`"
    description: The number of tokens used for prompting.
  - property: "`ai.$PLUGIN_NAME.usage.completion_tokens`"
    description: The number of tokens used for completion.
  - property: "`ai.$PLUGIN_NAME.usage.total_tokens`"
    description: The total number of tokens used.
  - property: "`ai.$PLUGIN_NAME.usage.cost`"
    description: The total cost of the request (input and output cost).
  - property: "`ai.$PLUGIN_NAME.usage.time_per_token`"
    description: |
      {% new_in 3.8 %} The average time to generate an output token, in milliseconds.
  - property: "`ai.$PLUGIN_NAME.meta.request_model`"
    description:  The model used for the AI request.
  - property: "`ai.$PLUGIN_NAME.meta.provider_name`"
    description:  The name of the AI service provider.
  - property: "`ai.$PLUGIN_NAME.meta.response_model`"
    description:  The model used for the AI response.
  - property: "`ai.$PLUGIN_NAME.meta.plugin_id`"
    description:  The unique identifier of the plugin.
  - property: "`ai.$PLUGIN_NAME.meta.llm_latency`"
    description: |
      {% new_in 3.8 %} The time, in milliseconds, it took the LLM provider to generate the full response.
  - property: "`ai.$PLUGIN_NAME.cache.cache_status`"
    description: |
      {% new_in 3.8 %} The cache status. This can be `hit`, `miss`, `bypass`, `refresh`, or `failed`. In {{site.base_gateway}} 3.8, the values are capitalized.
  - property: "`ai.$PLUGIN_NAME.cache.fetch_latency`"
    description: |
      {% new_in 3.8 %} The time, in milliseconds, it took to return a cache response.
  - property: "`ai.$PLUGIN_NAME.cache.embeddings_provider`"
    description: |
      {% new_in 3.8 %} For semantic caching, the provider used to generate the embeddings.
  - property: "`ai.$PLUGIN_NAME.cache.embeddings_model`"
    description: |
      {% new_in 3.8 %} For semantic caching, the model used to generate the embeddings.
  - property: "`ai.$PLUGIN_NAME.cache.embeddings_latency`"
    description: |
      {% new_in 3.8 %} For semantic caching, the time taken to generate the embeddings.{% endtable %}
<!--vale on-->
