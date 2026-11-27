---
title: "Managed cache for Redis"
content_type: reference
layout: reference
description: "Learn how to configure and scale a Dedicated Cloud Gateway managed cache for Redis. See recommended sizing configurations based on use case."

products:
    - gateway
    - ai-gateway
breadcrumbs:
  - /dedicated-cloud-gateways/
works_on:
  - konnect
min_version:
  gateway: '3.13'

related_resources:
  - text: Dedicated Cloud Gateways reference
    url: /dedicated-cloud-gateways/reference/
  - text: Configure an AWS managed cache for a Dedicated Cloud Gateway control plane
    url: /dedicated-cloud-gateways/aws-managed-cache-control-plane/
  - text: Configure an Azure managed cache for a Dedicated Cloud Gateway control plane
    url: /dedicated-cloud-gateways/azure-managed-cache-control-plane/
  - text: Flush a Dedicated Cloud Gateway managed cache using Terraform
    url: /dedicated-cloud-gateways/flush-managed-cache/
next_steps:
  - text: Configure an AWS managed cache for a Dedicated Cloud Gateway control plane
    url: /dedicated-cloud-gateways/aws-managed-cache-control-plane/
  - text: Configure an Azure managed cache for a Dedicated Cloud Gateway control plane
    url: /dedicated-cloud-gateways/azure-managed-cache-control-plane/
  - text: Flush a Dedicated Cloud Gateway managed cache using Terraform
    url: /dedicated-cloud-gateways/flush-managed-cache/
  - text: Dedicated Cloud Gateways production readiness checklist
    url: /dedicated-cloud-gateways/production-readiness/
faqs:
  - q: Can I configure the memory reserve of a Dedicated Cloud Gateway managed cache?
    a: No, it isn't configurable.
tags:
  - dedicated-cloud-gateways
---

{:.success}
> **Getting started with managed cache?**<br><br>
> For complete tutorials, see the following:
> * [Configure an AWS managed cache for a Dedicated Cloud Gateway control plane](/dedicated-cloud-gateways/aws-managed-cache-control-plane/)
> * [Configure an AWS managed cache for a Dedicated Cloud Gateway control plane group](/dedicated-cloud-gateways/aws-managed-cache-control-plane-group/)
> * [Configure an Azure managed cache for a Dedicated Cloud Gateway control plane](/dedicated-cloud-gateways/azure-managed-cache-control-plane/)
> * [Configure an Azure managed cache for a Dedicated Cloud Gateway control plane group](/dedicated-cloud-gateways/azure-managed-cache-control-plane-group/)
> * [Flush a Dedicated Cloud Gateway managed cache using Terraform](/dedicated-cloud-gateways/flush-managed-cache/)

{% include_cached /sections/managed-cache-intro.md %}

Only AWS and Azure are supported as providers.

## Managed cache sizing recommendations

You can choose from the following cache sizes:
<!--vale off-->
* micro: ~0.5 GiB capacity
* small: ~1 GiB capacity
* medium: ~3 GiB capacity
* large: ~6 GiB capacity
* xlarge: ~12 GiB capacity
* 2xlarge: ~25 GiB capacity
* 4xlarge: ~52 GiB capacity
* 8xlarge: ~100 GiB capacity
* 12xlarge: ~150 GiB capacity
* 16xlarge: ~200 GiB capacity
* 24xlarge: ~300 GiB capacity
<!--vale on-->

{:.info}
> **Contact Kong to enable cache tiers**
> <br><br>
> Specific cache sizes must be enabled on your account.
> Contact your Kong support team to enable a specific cache size before you create or upgrade one.

When sizing workloads, plan for approximately 70–75% of total managed cache memory to be available for cache data.
The platform reserves around 25% of each managed cache instance for operational needs, such as replication, failover, and memory management, so the usable cache capacity will be less than the total provisioned size.

To choose the right cache size, you'll need to know your Redis key count, which determines your cache pressure.
This is driven by the following equation:

```
Key Count ≈ Unique Consumers × Unique Routes × Rate limit windows × Kong data plane pods
```
{:.no-copy-code}

For example, if you have 5,000 Consumers, 3,000 Routes, and 3 windows, this produces a theoretical key space of **45 million counters** per window cycle, each needing a periodic sync to Redis. 
The sync rate determines how aggressively these counters are pushed, and the cache instance must absorb both the read (fetch counters) and write (push diffs) load.

The following table describes which cache size you should use based on your entity count (Consumers and Routes), rate limit windows, and target number of requests per second (RPS):

<!--vale off-->
{% table %}
columns:
  - title: Deployment profile
    key: profile
  - title: Entities (Consumers × Routes × Windows)
    key: entities
  - title: Target RPS
    key: rps
  - title: Recommended minimum tier
    key: instance
  - title: Recommended sync rate
    key: sync
  - title: Notes
    key: notes
rows:
  - profile: Small/Dev/Test/Low Performance Env
    entities: "≤100 × ≤100 × 1 window"
    rps: "≤1,000"
    instance: "`micro` or `small`"
    sync: "0.5"
    notes: |
      Appropriate for development, testing, and other low-load or low-performance environments.
      These are burstable tiers, so performance may vary.
      `micro` fails at 10,000 RPS.
      <br>
      `small` handles a 1,000 RPS baseline cleanly.
      <br>
      Note: Vector search isn't supported on `micro` and `small` instances.
  - profile: Standard enterprise
    entities: "≤1,000 × ≤100 × 3 windows"
    rps: "≤10,000"
    instance: "`medium`"
    sync: "0.5"
    notes: "--"
  - profile: Large enterprise
    entities: "≤5,000 × ≤3,000 × 3 windows"
    rps: "≤10,000"
    instance: "`xlarge`"
    sync: "0.5–1.0"
    notes: Large tiers are overwhelmed at a 0.1 sync rate with this entity count. The `xlarge` tier provides headroom.
  - profile: High-scale enterprise
    entities: "≤5,000 × ≤3,000 × 3 windows"
    rps: "≤20,000"
    instance: "`2xlarge`"
    sync: "0.5–1.0"
    notes: "--"
  - profile: Ultra-high-scale
    entities: ">5,000 × >3,000 × 3 windows"
    rps: "≤65,000"
    instance: "`4xlarge`"
    sync: "0.5"
    notes: At this tier, it's critical that the base RPS you configured for the Dedicated Cloud Gateway is accurate to your production traffic.
{% endtable %}
<!--vale on-->

### Sync rate recommendations

The sync rate is the most impactful tuning lever and interacts directly with cache sizing:
<!--vale off-->
{% table %}
columns:
  - title: Sync rate
    key: sync_rate
  - title: Syncs per second
    key: syncs_per_sec
  - title: Notes
    key: notes
rows:
  - sync_rate: "0.1"
    syncs_per_sec: "10"
    notes: |
      Highest Redis command load. 
      Only viable on `xlarge` or larger when entity counts exceed 1,000 Consumers. 
      On smaller tiers, it causes cache CPU saturation, Redis timeout cascades, and data plane node restarts.
      <br><br>
      Only use this when sub-second rate limiting accuracy is business-critical.
      <br><br>
      If you must use sync rate 0.1 for accuracy, size up the cache by at least one tier beyond what the entity count alone would suggest. 
      If you can tolerate sync rate 0.5, you can use a smaller cache tier.
  - sync_rate: "0.5"
    syncs_per_sec: "2"
    notes: |
      **Recommended default for production.**
      Best balance of accuracy and resource efficiency. 
      Stable across all tiers for standard workloads. 
      For high-entity deployments, this works well on `large` and above.
  - sync_rate: "1.0"
    syncs_per_sec: "1"
    notes: |
      Lowest Redis load, but introduces rate limiting accuracy degradation.
      At high entity counts, the rate limited percentage drops to 57–60% (expected: ~99%), which allows requests through that should be blocked. 
      Only use for non-critical or approximate rate limiting at very low entity counts.
{% endtable %}
<!--vale on-->

## Configure a managed cache for {{site.base_gateway}}

Managed caches are either created at the control plane or control plane group-level. 

{% include /gateway/dcgw-cpg-note.md %}

{:.warning}
> **Data plane required to use a managed cache**: Before you create a managed cache, make sure you've created the following:
> - A [Dedicated Cloud Gateway network](/dedicated-cloud-gateways/network-architecture/#configure-a-dedicated-cloud-gateway-network)
> - A control plane
> - At least one data plane
> <br>If you create a managed cache before you've set up a data plane, the managed cache will display as `Ready` but you won't be able to use it until a data plane is created.  

To create a managed cache at the control plane level, do the following:    

{% navtabs "managed-cache" %}
{% navtab "API" %}
1. List your existing Dedicated Cloud Gateway control planes:
{% capture list_cp %}
<!--vale off-->
{% konnect_api_request %}
url: /v2/control-planes?filter%5Bcloud_gateway%5D=true
status_code: 200
method: GET
{% endkonnect_api_request %}
<!--vale on-->
{% endcapture %}
{{ list_cp | indent: 3}}

1. Copy and export the control plane you want to configure the managed cache for:

   ```sh
   export CONTROL_PLANE_ID='YOUR CONTROL PLANE ID'
   ```

1. Create a managed cache using the Cloud Gateways add-ons API:

   {% capture create_addon %}
   <!--vale off-->
   {% konnect_api_request %}
   url: /v2/cloud-gateways/add-ons
   status_code: 201
   method: POST
   region: global
   body:
       name: managed-cache
       owner:
           kind: control-plane
           control_plane_id: $CONTROL_PLANE_ID
           control_plane_geo: us
       config:
           kind: managed-cache.v0
           capacity_config:
               kind: tiered
               tier: micro
   {% endkonnect_api_request %}
   <!--vale on-->
   {% endcapture %}
   {{ create_addon | indent: 3}}

   All regions are supported and you can configure the managed cache for multiple regions.

1. Export the ID of your managed cache from the response:

   ```sh
   export MANAGED_CACHE_ID='YOUR MANAGED CACHE ID'
   ```

1. Check the status of the managed cache. After the `state` is marked as ready, the cache is ready to use:

   {% capture get_addon %}
   <!--vale off-->
   {% konnect_api_request %}
   url: /v2/cloud-gateways/add-ons/$MANAGED_CACHE_ID
   status_code: 200
   method: GET
   region: global
   {% endkonnect_api_request %}
   <!--vale on-->
   {% endcapture %}
   {{ get_addon | indent: 3}}

   This can take about 15 minutes. 

{% endnavtab %}
{% navtab "Terraform" %}
1. Export your {{site.konnect_short_name}} region as a Terraform variable:

   ```sh
   export TF_VAR_region="$KONNECT_REGION"
   ```

1. Add the [`konnect_cloud_gateway_addon` resource](https://registry.terraform.io/providers/Kong/konnect/latest/docs/resources/cloud_gateway_addon) to your Terraform configuration:

   ```hcl
   echo '
   variable "region" {
     type    = string
     default = "us"
   }
   resource "konnect_gateway_control_plane" "test_cp" {
     name          = "CGW Control Plane"
     cloud_gateway = true
   }
   resource "konnect_cloud_gateway_addon" "managed_cache" {
     name = "managed-cache"
     owner = {
       control_plane = {
         control_plane_id  = konnect_gateway_control_plane.test_cp.id
         control_plane_geo = var.region
       }
     }
     config = {
       managed_cache = {
         capacity_config = {
           tiered = {
             tier = "micro"
           }
         }
       }
     }
   }
   ' >> main.tf
   ```
   
   All regions are supported and you can configure the managed cache for multiple regions.

1. Apply the configuration:

   ```sh
   terraform apply
   ```

{% endnavtab %}
{% navtab "UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **API Gateway**.
1. In the API Gateway sidebar, click **Control planes**.
1. Select your Dedicated Cloud Gateway.
1. Click the **Redis** tab.
1. Click **New Redis**.
1. Click **Konnect-managed Redis**.
1. From the **Redis cache size** dropdown, select the cache size you need.
2. In the **Name** field, enter a name for your managed cache.
1. Click **Save**.
{% endnavtab %}
{% endnavtabs %}

For {{site.base_gateway}} control plane managed caches, you don't need to manually configure a Redis partial. 
After the managed cache is ready, {{site.konnect_short_name}} automatically creates a [Redis partial](/gateway/entities/partial/) configuration for you. 
[Use the Redis configuration](/gateway/entities/partial/#add-a-partial-to-a-plugin) to set up Redis-supported plugins by selecting the automatically created {{site.konnect_short_name}}-managed Redis configuration. 

{:.info}
> You can’t use the Redis partial configuration in [custom plugins](#use-a-dedicated-cloud-gateway-managed-cache-in-a-custom-plugin). Instead, use [env referenceable fields](/gateway/entities/vault/#store-secrets-as-environment-variables) directly.

## Configure a managed cache for {{site.ai_gateway}}

You can create a managed cache for an {{site.ai_gateway}} 2.0 control plane that runs on a Dedicated Cloud Gateway.
You can use it with the following {{site.ai_gateway}} Policies:

* [AI Rate Limiting Advanced](/ai-gateway/policies/ai-rate-limiting-advanced/)
* [Rate Limiting Advanced](/ai-gateway/policies/rate-limiting-advanced/)
* [Proxy Caching Advanced](/ai-gateway/policies/proxy-cache-advanced/)
* [GraphQL Proxy Caching Advanced](/ai-gateway/policies/graphql-proxy-cache-advanced/)
* [GraphQL Rate Limiting Advanced](/ai-gateway/policies/graphql-rate-limiting-advanced/)
* [Service Protection](/ai-gateway/policies/service-protection/)
* [Datakit](/ai-gateway/policies/datakit/)
* [AI Semantic Cache](/ai-gateway/policies/ai-semantic-cache/)
* [AI Semantic Prompt Guard](/ai-gateway/policies/ai-semantic-prompt-guard/)
* [AI Semantic Response Guard](/ai-gateway/policies/ai-semantic-response-guard/)
* [AI RAG Injector](/ai-gateway/policies/ai-rag-injector/)

{:.warning}
> **Data plane required to use a managed cache**: Before you create a managed cache, make sure you've created the following:
> - A [Dedicated Cloud Gateway network](/dedicated-cloud-gateways/network-architecture/#configure-a-dedicated-cloud-gateway-network)
> - An {{site.ai_gateway}} control plane with a Dedicated Cloud Gateway configuration. See [{{site.ai_gateway}} 2.0 on Dedicated Cloud Gateways](/dedicated-cloud-gateways/reference/#ai-gateway-2-0-on-dedicated-cloud-gateways).

To create a managed cache, use the following steps:

{% navtabs "managed-cache-ai-gateway" %}
{% navtab "API" %}
1. Export the ID of your {{site.ai_gateway}} control plane:

   ```sh
   export AI_GATEWAY_ID='YOUR AI GATEWAY ID'
   ```

1. Create a managed cache by sending a POST request to the [`/cloud-gateways/add-ons` endpoint](/api/konnect/cloud-gateways/v2/#/operations/create-add-on):

   {% capture create_ai_addon %}
   <!--vale off-->
   {% konnect_api_request %}
   url: /v2/cloud-gateways/add-ons
   status_code: 201
   method: POST
   region: global
   body:
       name: managed-cache
       owner:
           kind: control-plane
           type: ai
           control_plane_id: $AI_GATEWAY_ID
           control_plane_geo: us
       config:
           kind: managed-cache.v0
           capacity_config:
               kind: tiered
               tier: micro
   {% endkonnect_api_request %}
   <!--vale on-->
   {% endcapture %}
   {{ create_ai_addon | indent: 3}}

   In this example, we're using a `micro` sized cache. 
   Use the cache size that [meets the requirements](#managed-cache-sizing-recommendations) of your environment and the AI policies you plan to use.

1. Export the ID of your managed cache from the response:

   ```sh
   export MANAGED_CACHE_ID='YOUR MANAGED CACHE ID'
   ```

1. Check the status of the managed cache. After the `state` is marked as ready, the cache is ready to use. This can take about 15 minutes:

   {% capture get_ai_addon %}
   <!--vale off-->
   {% konnect_api_request %}
   url: /v2/cloud-gateways/add-ons/$MANAGED_CACHE_ID
   status_code: 200
   method: GET
   region: global
   {% endkonnect_api_request %}
   <!--vale on-->
   {% endcapture %}
   {{ get_ai_addon | indent: 3}}

1. After the managed cache is ready, {{site.konnect_short_name}} automatically creates a Redis data store for it, so you don't need to create one yourself.
   List the data stores in your {{site.ai_gateway}} control plane and export the `name` of the data store where `konnect_managed` is `true`:

   {% capture list_datastores %}
   <!--vale off-->
   {% konnect_api_request %}
   url: /v1/ai-gateways/$AI_GATEWAY_ID/datastores
   status_code: 200
   method: GET
   region: us
   capture:
     - variable: DATASTORE_NAME
       jq: ".data[] | select(.konnect_managed) | .name"
   {% endkonnect_api_request %}
   <!--vale on-->
   {% endcapture %}
   {{ list_datastores | indent: 3}}

1. Reference the data store in the `datastores` array of a [Policy that supports it](#configure-a-managed-cache-for-ai-gateway).
   The following example creates a Rate Limiting Advanced Policy that uses the managed cache:

   {% capture create_policy %}
   <!--vale off-->
   {% konnect_api_request %}
   url: /v1/ai-gateways/$AI_GATEWAY_ID/policies
   status_code: 201
   method: POST
   region: us
   body:
     name: rate-limiting-managed-cache
     display_name: Rate limiting with managed cache
     type: rate-limiting-advanced
     config:
       limit:
         - 5
       window_size:
         - 30
       strategy: redis
       sync_rate: 0
     datastores:
       - name: $DATASTORE_NAME
   {% endkonnect_api_request %}
   <!--vale on-->
   {% endcapture %}
   {{ create_policy | indent: 3}}

{% endnavtab %}
{% navtab "UI" %}
1. In the {{site.konnect_short_name}} sidebar, click **{{site.ai_gateway}}**.
1. Click the name of your {{site.ai_gateway}} control plane.
1. Click **Data stores**.
1. Click **New data store**.
1. Select **Konnect managed**.
1. Click **Next**.
1. From the **Redis cache size** dropdown menu, select a size.
1. Click **Create**.
1. Click **Refresh** until the **Status** of the `managed-cache` data store is **Ready**.
   This can take about 15 minutes.

   {{site.konnect_short_name}} creates the data store for you, so you don't need to configure Redis connection details.
   You can now use the managed cache in any Policy that supports Redis by selecting Redis as your strategy, clicking **Use shared configuration**, and selecting your managed cache.
{% endnavtab %}
{% endnavtabs %}

## Managed cache health

You can use metrics to determine the health of your managed cache.
{{site.konnect_short_name}} exposes the following metrics for each managed cache:

<!--vale off-->
{% table %}
columns:
  - title: Metric
    key: metric
  - title: Description
    key: description
  - title: What to watch for
    key: watch
rows:
  - metric: "Cache eviction rate (`cache_eviction_rate`)"
    description: "The rate at which keys are removed from the cache because it's running out of memory capacity."
    watch: "A sustained high eviction rate combined with high memory utilization (`cache_memory_utilization_max`) means your cache no longer has enough headroom."
  - metric: "Cache expiration rate (`cache_expiration_rate`)"
    description: "The rate at which keys are removed from the cache because their TTL (time to live) elapsed."
    watch: "Expirations are expected, ordinary cache turnover.
      A high expiration rate on its own isn't a problem."
  - metric: "Cache memory utilization (`cache_memory_utilization_max`)"
    description: "The highest percentage of provisioned cache memory in use during the selected time window."
    watch: "High utilization with zero evictions is healthy.
      High utilization combined with a rising eviction rate (`cache_eviction_rate`) means you should resize."
  - metric: "Cache items count (`cache_items_average`)"
    description: "The average number of items stored in the cache during the selected time window."
    watch: "Confirms the cache is actually being used.
      A count that keeps growing without a corresponding resize can point to a configuration issue."
{% endtable %}
<!--vale on-->

{:.info}
> Managed cache metrics are retained for seven days.

These metrics are most useful read together, rather than in isolation:
* If rate limits are being enforced inconsistently, check whether `cache_eviction_rate` is non-zero.
  Rate limiting counters are cache keys, and if they're evicted due to memory pressure before their window ends, the counters reset.
  This can let requests through that should have been blocked.
* If `cache_memory_utilization_max` is high but `cache_eviction_rate` stays at zero, your cache is healthy and doesn't need action.
* If `cache_memory_utilization_max` is high and `cache_eviction_rate` is rising, it's time to [resize your cache](#resize-a-managed-cache).
* If `cache_items_average` keeps growing without a corresponding resize, check whether TTLs are configured on the keys your plugins are creating.
  Growth without a matching `cache_expiration_rate` can mean data is being added but never expiring.

You can view these metrics in the following ways:

{% navtabs "managed-cache-health" %}
{% navtab "UI" %}
In the {{site.konnect_short_name}} UI, go to [Observability > Explorer](https://cloud.konghq.com/analytics/explorer). 
Select "Managed cache usage" from the dropdown menu.

You can also view managed cache metrics from the **Analytics** tab in the Redis settings for your Dedicated Cloud Gateway control plane.
{% endnavtab %}
{% navtab "API" %}
Retrieve metrics programmatically by sending a `POST` request to the [`/metrics` endpoint](/api/konnect/analytics-metrics/v2/#/operations/metrics):

<!--vale off-->
{% konnect_api_request %}
url: /v2/metrics
status_code: 200
method: POST
region: global
body:
    datasource: managed_cache
    time_range:
        type: relative
        time_range: 24h
    dimensions:
        - time
        - managed_cache
    filters:
        - operator: in
          field: managed_cache
          value:
              - $MANAGED_CACHE_ID
    granularity: hourly
    metrics:
        - cache_eviction_rate
        - cache_expiration_rate
        - cache_memory_utilization_max
        - cache_items_average
{% endkonnect_api_request %}
<!--vale on-->
{% endnavtab %}
{% endnavtabs %}

## Resize a managed cache

{:.danger}
> **Managed caches cannot be downsized**
>
> You can only upgrade the size of a managed cache, you can't downsize one. 
> If you want to downsize a cache, you must delete and recreate it.

Use your [managed cache metrics](#managed-cache-health) to determine when to resize.
A sustained high `cache_eviction_rate` alongside a high `cache_memory_utilization_max` means your current tier no longer has enough headroom and you should move to a larger tier.

Before you resize a managed cache, consider the following:
* Resizes happen immediately.
* Schedule cache resizes during low traffic hours.
* Caches remain online during a resize, but you may experience brief interruptions of a few seconds.
* If you increase the size of your cache, data will be retained. If you downsize your cache, data will be deleted because you must delete and recreate the cache.

You can resize a managed cache by sending a PATCH request to the [`/cloud-gateways/add-ons/{addOnId}` endpoint](/api/konnect/cloud-gateways/v2/#/operations/update-add-on):

<!--vale off-->
{% konnect_api_request %}
url: /v2/cloud-gateways/add-ons/$MANAGED_CACHE_ID
status_code: 200
method: PATCH
region: global
body:
  config:
    kind: managed-cache.v0
    capacity_config:
      kind: tiered
      tier: small
{% endkonnect_api_request %}
<!--vale on-->

## Flush a managed cache

A managed cache doesn't expose a built-in way to clear its contents on demand.
To flush a managed cache, see [Flush a Dedicated Cloud Gateway managed cache using Terraform](/dedicated-cloud-gateways/flush-managed-cache/), which deploys a custom plugin that exposes a flush endpoint on your gateway.

## Use a Dedicated Cloud Gateway managed cache in a custom plugin

Managed cache relies on the native IAM authentication flow for different cloud service providers to connect and authenticate with provider-specific managed Redis (ElastiCache for AWS and Azure Managed Redis for Azure).
If you want to use the Redis managed cache in a [custom plugin](/custom-plugins/), you'll need to implement the logic there as well.

Custom plugins in {{site.konnect_short_name}} **do not** support Redis partials.

Because of this, all the required fields like host and port need to be added in the [`schema.lua`](/custom-plugins/schema.lua/) itself:


```lua
local typedefs = require "kong.db.schema.typedefs"

return {
  name = "testplugin",
  fields = {
    { protocols = typedefs.protocols_http },
    {
      config = {
        type = "record",
        fields = {
        { host = typedefs.host({ default = "127.0.0.1", referenceable = true }) },
        { port = typedefs.port({ default = 6379, referenceable = true }) },
        { username = { type = "string", referenceable = true } },
        { ssl = { type = "boolean", default = false } },
        { server_name = { type = "string", referenceable = true } },
        { cloud_authentication = {
            type = "record",
            fields = {
              { auth_provider = { type = "string", referenceable = true } },
              { aws_region = { type = "string", referenceable = true } },
              { aws_assume_role_arn = { type = "string", referenceable = true } },
              { aws_cache_name = { type = "string", referenceable = true } },
            }
        }},
        -- your specified fields here --
      }
      },
    },
  },
```

`referenceable = true` is important since {{site.base_gateway}} dereferences these fields from [environment vaults](/gateway/entities/vault/).

The [`handler.lua`](/custom-plugins/handler.lua/) file is where the logic to connect and authenticate resides. 
For example, if you're using an AWS managed cache, you'd configure the `handler.lua` file like the following:

```lua
local AWS = require "resty.aws"
local redis = require "resty.redis"
local aws_config = require "resty.aws.config"

-- Constants
local AWS_DEFAULT_ROLE_SESSION_NAME = "KongElasticacheSession"

-- Initialize AWS global config state
local AWS_global_config = aws_config.global
local aws = AWS({ region = AWS_global_config.region })

local function get_aws_auth_token(conf, cloud_auth)
    local cachename = cloud_auth.aws_cache_name
    local name = conf.username
    local region = cloud_auth.aws_region
    local assume_role_arn = cloud_auth.aws_assume_role_arn

    local credentials = aws.config.credentials

    -- Construct the request to the regional STS endpoint
    local sts, err = aws:STS({
      region = region,
      credentials = credentials,
      stsRegionalEndpoints = AWS_global_config.sts_regional_endpoints,
    })

    if not sts then
      kong.log.err("error initializing sts: ", err)
      return nil, err
    end

    -- Assume the role provided using the role present by default
    local creds = aws:ChainableTemporaryCredentials {
        params = {
            RoleArn = assume_role_arn,
            RoleSessionName = AWS_DEFAULT_ROLE_SESSION_NAME,
        },
        sts = sts,
    }

    local cache = aws:ElastiCache({
        region = region,
    })

    local signer = cache:Signer {
        cachename = cachename,
        username = name,
        is_serverless = false,
        region = region,
        credentials = creds,
    }

    -- Get Access Token
    local auth_token, err = signer:getAuthToken()

    if err then
        kong.log.err("Failed to build auth token: ", err)
        return nil, err
    end

    return auth_token
end

function get_auth_token(conf)
    local cloud_auth = conf.cloud_authentication

    -- Switch statement for cloud provider
    local cloud_handlers = {
        aws = function()
            return get_aws_auth_token(conf, cloud_auth)
        end,
    }

    local provider = cloud_auth.auth_provider
    local handler = cloud_handlers[provider]

    if handler then
        return handler()
    else
        local err_msg = "Cloud provider '" .. provider .. "' not implemented"
        kong.log.err(err_msg)
        return nil, err_msg
    end
end

function testplugin:access(conf)
    local red = redis:new()

    -- Establish a connection with the redis instance
    local ok, err = red:connect(conf.host, conf.port, { ssl = conf.ssl })
    if not ok then
        kong.log.err("failed to connect: ", err)
        return
    end

    local auth_token, _ = get_auth_token(conf)
    if not auth_token then
        return
    end

    local res, err = red:auth(conf.username, auth_token)
    if not res then
        kong.log.err("failed to authenticate: ", err)
        return
    end
end
```

This configuration is an example and isn't directly executable. Adjust it as needed for your custom plugin.
