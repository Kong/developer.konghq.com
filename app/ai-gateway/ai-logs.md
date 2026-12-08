---
title: "{{site.ai_gateway}} logs"
content_type: reference
layout: reference
breadcrumbs:
  - /ai-gateway/
products:
  - ai-gateway

tags:
  - logging
  - monitoring
min_version:
  ai-gateway: '2.0'
description: See where {{site.ai_gateway}} logs are located, the different log levels, and how to configure logs and log levels.
search_aliases:
  - logging
related_resources:
  - text: "{{site.konnect_short_name}} logs"
    url: /dedicated-cloud-gateways/konnect-logs/
  - text: "{{site.konnect_short_name}} platform audit logs"
    url: /konnect-platform/audit-logs/
  - text: Logging Policies
    url: /ai-gateway/policies/?category=logging
  - text: Add Correlation IDs to {{site.ai_gateway}} logs
    url: /how-to/add-correlation-ids-to-gateway-logs/
  - text: "{{site.ai_gateway}} audit log reference"
    url: /ai-gateway/ai-audit-log-reference/
  - text: Monitor AI LLM metrics (Prometheus)
    url: /ai-gateway/monitor-ai-llm-metrics/
  - text: "Gen AI OpenTelemetry metrics reference"
    url: /ai-gateway/ai-otel-metrics/

works_on:
  - on-prem
  - konnect
---

Logging in {{site.ai_gateway}} allows you to see information, warnings, and errors about requests that are proxied by {{site.ai_gateway}}.

The information in this reference doc helps you understand and modify {{site.ai_gateway}} logs. You can also set [logging Policies](/ai-gateway/policies/?category=logging) to extend these capabilities by logging additional information or sending logs to another application.

## Where are {{site.ai_gateway}} logs located?

By default, you can view {{site.ai_gateway}} logs at `/usr/local/kong/logs/error.log`. If you're running an {{site.ai_gateway}} data plane in Docker, you can also view them from your Docker container.

## Log levels

By default, logs are set to the recommended `notice` level. If logs are too busy, you can increase the level to something like `warn`.

<!--vale off-->
{% table %}
columns:
  - title: Level
    key: level
  - title: Description
    key: description
rows:
  - level: "`debug`"
    description: "Provides debug information about the Policy’s run loop and each individual Policy or other components. This should only be used during debugging. If this is enabled for extended periods of time, it can result in excess disk space consumption."
  - level: "`info` and `notice`"
    description: "Provides information about normal behavior, most of which can be ignored."
  - level: "`warn`"
    description: "Logs any abnormal behavior that doesn't result in dropped transactions but requires further investigation."
  - level: "`error`"
    description: "Used for logging errors that result in a request being dropped. For example, getting a `500` error. The rate of these logs must be monitored."
  - level: "`crit`"
    description: "Used when {{site.ai_gateway}} is working under critical conditions, affecting several clients. `crit` is the highest severity log level."
{% endtable %}
<!--vale on-->

## Configure log levels

You can change log levels dynamically, without restarting {{site.ai_gateway}}, using the Admin API. Alternatively, you can configure log levels using the `log_level` parameter in the [`kong.conf` file](/gateway/configuration/), but this requires you to [restart {{site.ai_gateway}}](/how-to/restart-kong-gateway-container/).

<!--vale off-->
{% table %}
columns:
  - title: Use case
    key: usecase
  - title: How to configure
    key: config
rows:
  - usecase: "View current log level<sup>1</sup>"
    config: "[`/debug/node/log-level/`](/api/gateway/admin-ee/#/operations/get-debug-node-log-level/)"
  - usecase: "Modify the log level for an individual {{site.ai_gateway}} node"
    config: "[`/debug/node/log-level/{logLevel}`](/api/gateway/admin-ee/#/operations/get-debug-node-log-level-log_level/)"
  - usecase: "Change the log level of the {{site.ai_gateway}} cluster"
    config: "[`/debug/cluster/log-level/{loglevel}`](/api/gateway/admin-ee/#/operations/update-debug-cluster-log-level/)"
  - usecase: "Keep the log level of new nodes added to the cluster in sync with other nodes in the cluster"
    config: |
      Change the [`log_level`](/gateway/configuration/#log-level) entry in `kong.conf` to `KONG_LOG_LEVEL`, and start every new node with the `KONG_LOG_LEVEL` env variable set.
  - usecase: "Change the log level of all control plane {{site.ai_gateway}} nodes"
    config: "[`/debug/cluster/control-planes-nodes/log-level/{loglevel}`](/api/gateway/admin-ee/#/operations/create-debug-cluster-control-planes-nodes-log-level)"
{% endtable %}
<!--vale on-->

{:.info}
> <sup>1</sup>: You can't change the log level of the data plane or DB-less nodes.


## Find specific client requests in logs

The `X-Kong-Request-Id` header contains a unique identifier for each client request. You can use this header to match specific requests to their corresponding error logs.

If {{site.ai_gateway}} returns an error by calling the PDK `kong.response.error`, the request ID will also be included in the response body generated by {{site.ai_gateway}}. In addition, any generated {{site.ai_gateway}} error log contains the same request ID with the format `request_id: xxx`. This can help with debugging because you can search for the header when the debug output is too long to fit in the response header.

This feature can be customized for upstreams and downstreams using the `headers` and `headers_upstream` configuration options in [`kong.conf`](/gateway/configuration/):

<!--vale off-->
{% kong_config_table %}
config:
  - name: headers
  - name: headers_upstream
{% endkong_config_table %}
<!--vale on-->

## Customize what {{site.ai_gateway}} logs

You may need to customize what {{site.ai_gateway}} logs. For instance, you may want to:
* Protect private information
* Comply with GDPR or other data protection regulations
* Remove instances of a specific piece of data from your logs, such as an email address

These changes can be made to {{site.ai_gateway}}'s Nginx template and only affect the output of the Nginx access logs. This doesn't have any effect on {{site.ai_gateway}}'s [logging Policies](/ai-gateway/policies/?category=logging).

To capture the prompts and responses that pass through {{site.ai_gateway}} instead, see [Sessions](/ai-management/conversation-capture/).

Let's look at an example where you want to remove any instances of an email address from your {{site.ai_gateway}} logs. The email addresses may come through in different formats, for example `/servicename/v2/verify/alice@example.com` or `/v3/verify?alice@example.com`. To keep all of these formats from being added to the logs, you need to use a custom Nginx template.

Make a copy of {{site.ai_gateway}}'s Nginx template, then edit it to add or remove the data you need. The following template shows an example configuration for removing email addresses from logs:

```nginx
# ---------------------
# custom_nginx.template
# ---------------------

worker_processes ${{NGINX_WORKER_PROCESSES}}; # can be set by kong.conf
daemon ${{NGINX_DAEMON}};                     # can be set by kong.conf

pid pids/nginx.pid;                      # this setting is mandatory
error_log stderr ${{LOG_LEVEL}}; # can be set by kong.conf



events {
    use epoll; # custom setting
    multi_accept on;
}

http {


    map $request_uri $keeplog {
        ~.+\@.+\..+ 0;
        ~/v1/invitation/ 0;
        ~/reset/v1/customer/password/token 0;
        ~/v2/verify 0;

        default 1;
    }
    log_format show_everything '$remote_addr - $remote_user [$time_local] '
        '$request_uri $status $body_bytes_sent '
        '"$http_referer" "$http_user_agent"';

    include 'nginx-kong.conf';
}
```

For this example, we're using the following:

* `map $request_uri $keeplog`: Maps a new variable called `keeplog`, which is dependent on values appearing in the `$request_uri`. Each line in the example starts with a `~` because this is what tells Nginx to use a regex when evaluating the line. This example looks for the following:
  - The first line uses a regex to look for any email address in the `x@y.z` format
  - The second line looks for any part of the URI that contains `/servicename/v2/verify`
  - The third line looks at any part of the URI that contains `/v3/verify`

    Because all of these patterns have a value of something other than `0`, if a request has any of those elements, it will not be added to the log.
* `log_format`: Sets the log format for what {{site.ai_gateway}} keeps in the logs. The contents of the log can be customized for your needs. For the purpose of this example, you can assign the new logs with the name `show_everything` and set everything to the {{site.ai_gateway}} default standards. To see the full list of options, refer to the [Nginx core module variables reference](https://nginx.org/en/docs/http/ngx_http_core_module.html#variables).

After you've adjusted the Nginx template for your environment, you need to tell {{site.ai_gateway}} to use the newly created log, `show_everything`.

To do this, alter the {{site.ai_gateway}} variable `proxy_access_log` by either editing `etc/kong/kong.conf` or using the environmental variable `KONG_PROXY_ACCESS_LOG` and adjust the default location:

```sh
proxy_access_log=logs/access.log show_everything if=$keeplog
```

Restart {{site.ai_gateway}} to apply changes with the `kong restart` command.

Now, any request made with an email address in it will no longer be logged.

## {{site.ai_gateway}} Policy logs

{{site.ai_gateway}} collects logs for the [{{site.ai_gateway}} Policies](/ai-gateway/policies/). This allows you to aggregate AI usage analytics across various providers.

Each log entry includes the following details:

<!--vale off-->
{% table %}
columns:
  - title: Property
    key: property
  - title: Description
    key: description
rows:
  - property: "`ai.$POLICY_NAME.payload.request`"
    description: The request payload.
  - property: "`ai.$POLICY_NAME.payload.response`"
    description: The response payload.
  - property: "`ai.$POLICY_NAME.usage.input_tokens`"
    description: |
      The number of input tokens.
      The gateway reports this field for every request category.
  - property: "`ai.$POLICY_NAME.usage.output_tokens`"
    description: |
      The number of output tokens.
      The gateway reports this field for every request category.
  - property: "`ai.$POLICY_NAME.usage.prompt_tokens`"
    description: |
      The number of tokens used for prompting.
      The gateway reports this field only for text-based requests (chat, completions, embeddings).
      This field is deprecated.
      Use `input_tokens` instead.
  - property: "`ai.$POLICY_NAME.usage.completion_tokens`"
    description: |
      The number of tokens used for completion.
      The gateway reports this field only for text-based responses (chat, completions).
      This field is deprecated.
      Use `output_tokens` instead.
  - property: "`ai.$POLICY_NAME.usage.total_tokens`"
    description: The total number of tokens used.
  - property: "`ai.$POLICY_NAME.usage.cost`"
    description: The total cost of the request (input and output cost).
  - property: "`ai.$POLICY_NAME.usage.input_token_cost`"
    description: The cost of the input side of the request, including cache-read, cache-write, and other input tokens.
  - property: "`ai.$POLICY_NAME.usage.output_token_cost`"
    description: The cost of the output side of the request.
  - property: "`ai.$POLICY_NAME.usage.service_tier`"
    description: |
      The service tier the provider reported for the request.
      The gateway logs this field only when the provider returns a service tier.
  - property: "`ai.$POLICY_NAME.usage.billing_region`"
    description: |
      The billing region of the request that selects the [regional price](/ai-cost-management/price-catalog/#regional-pricing) of the model.
      The gateway logs this field only when it can determine the request's region.
  - property: "`ai.$POLICY_NAME.usage.time_per_token`"
    description: |
      The average time to generate an output token, in milliseconds.
  - property: "`ai.$POLICY_NAME.meta.request_model`"
    description:  The model used for the AI request.
  - property: "`ai.$POLICY_NAME.meta.provider_name`"
    description:  The name of the AI service provider.
  - property: "`ai.$POLICY_NAME.meta.response_model`"
    description:  The model used for the AI response.
  - property: "`ai.$POLICY_NAME.meta.plugin_id`"
    description:  The unique identifier of the Policy.
  - property: "`ai.$POLICY_NAME.meta.model_id`"
    description:  The ID of the [AI Model](/ai-gateway/entities/ai-model/) entity that handled the request.
  - property: "`ai.$POLICY_NAME.meta.batch_id`"
    description: |
      The ID of the batch for a request to an OpenAI-compatible batch API that returns a batch object.
  - property: "`ai.$POLICY_NAME.meta.output_file_id`"
    description: |
      The ID of the batch's output file, when the provider returns one.
      Downloads of a batch output file also log this field, so you can identify repeat downloads of the same file.
  - property: "`ai.$POLICY_NAME.meta.llm_latency`"
    description: |
      The time, in milliseconds, it took the LLM provider to generate the full response.
  - property: "`ai.$POLICY_NAME.cache.cache_status`"
    description: |
      The cache status. This can be `Hit`, `Miss`, `Bypass` or `Refresh`.
  - property: "`ai.$POLICY_NAME.cache.fetch_latency`"
    description: |
      The time, in milliseconds, it took to return a cache response.
  - property: "`ai.$POLICY_NAME.cache.embeddings_provider`"
    description: |
      For semantic caching, the provider used to generate the embeddings.
  - property: "`ai.$POLICY_NAME.cache.embeddings_model`"
    description: |
      For semantic caching, the model used to generate the embeddings.
  - property: "`ai.$POLICY_NAME.cache.embeddings_latency`"
    description: |
      For semantic caching, the time taken to generate the embeddings.
{% endtable %}
<!--vale on-->

<!--
## Next steps
* [Debug {{site.ai_gateway}} with logs](/gateway/debug/)
-->
