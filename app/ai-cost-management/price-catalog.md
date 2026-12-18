---
title: "Price catalog and overrides"
content_type: reference
layout: reference

products:
  - ai-cost-management
  - ai-gateway

min_version:
  ai-gateway: '2.3'

works_on:
  - konnect
  - on-prem

breadcrumbs:
  - /ai-management/
  - /ai-cost-management/

tags:
  - ai
  - governance
  - cost-management

description: "The price catalog holds the model prices that {{site.ai_gateway}} uses to calculate the cost of each request, and rate overrides let you adjust those prices to the terms you negotiated with a provider."

related_resources:
  - text: Analytics and debugging in {{site.ai_cost_management}}
    url: /ai-cost-management/analytics-and-debugging/
  - text: Model cost management
    url: /ai-gateway/model-cost-management/
  - text: AI Model entity
    url: /ai-gateway/entities/ai-model/

faqs:
  - q: Why isn't my rate override applied?
    a: |
      If your override isn't being applied, check the following:

      * **Target cost management settings:** If the target has any cost management setting defined, for example `input_cost`, {{site.ai_gateway}} prices that target from its own settings and ignores the price catalog.
        Remove the setting from the target to use the override.
      * **Dynamic pricing:** If `dynamic_pricing` is `off`, {{site.ai_gateway}} doesn't use the price catalog or its overrides.
        Set dynamic pricing to `on` to use the override.
      * **Effective from time:** The override is scheduled for a future time, which you can see as a `Scheduled` badge on the **Provider overrides** tab.
        You can wait for that time, or delete the override and create a new one with an earlier time.

  - q: Why is a request's cost `0`?
    a: |
      {{site.ai_gateway}} records a cost of `0` for a request priced from the price catalog in the following cases:

      * The model has no entry in the price catalog: The data plane logs a warning that names the provider and model.
      * The data plane restarted recently: The data plane stores the catalog in memory and reads it again after a restart.
        Requests priced before that first read completes are recorded with a cost of `0`.

  - q: Can a provider have both a percentage off override and a custom rate?
    a: |
      Yes. A provider can have a percentage off override and custom rates for individual models at the same time.
      A model with a custom rate uses the custom rate, and the percentage off override applies to the provider's other models.

  - q: Do rate overrides apply to every {{site.ai_gateway}} in my organization?
    a: |
      Yes. A rate override applies to every {{site.ai_gateway}} in your organization.

  - q: Can I apply an override in my on-prem {{site.ai_gateway}} price catalog?
    a: |
      You can't use the {{site.konnect_short_name}} UI to apply overrides on-prem. 
      
      However, if you're using the `dynamic_pricing_uri` setting to provide a catalog instead of using {{site.konnect_short_name}}'s price catalog, you can set any prices you like in that file.
---

{{site.ai_cost_management}} reports the cost of each AI request that passes through {{site.ai_gateway}}. 
Cost depends on the price of the model that {{site.ai_gateway}} routed the request to, whichever version the provider reports. 
Usage queries, forecasts, and budgets all need to calculate their totals from accurate model prices.

The price catalog holds provider list prices and shows the price history of each model, including when each change took effect.
{{site.ai_gateway}} models can pull prices from the price catalog dynamically.

List prices don't always match what you pay.
If you negotiated a discount or a fixed rate with a provider, you can add a [rate override](#overrides).

## How a request is priced

The price catalog allows {{site.ai_gateway}} models to use dynamic pricing, which adjusts automatically based on public market prices and your own overrides.
A target on an [AI Model](/ai-gateway/entities/ai-model/) can also have its own [cost management settings](/ai-gateway/model-cost-management/).

Dynamic pricing is on by default.
When dynamic pricing is on, {{site.ai_gateway}} prices each request in the following order of precedence:

1. The cost management settings on the target, if it has any.
1. The model's [custom rate override](#custom-rate-overrides), if it has one.
1. The provider's [percentage off override](#percentage-off-overrides), if it has one.
1. The model's list price from the [price catalog](#price-catalog).

Since per-target cost fields take precedence over catalog overrides, this makes them useful when different targets using the same model need different prices.

For example, you have a premium route at `/gold-tier-requests` and a standard route at `/silver-tier-requests`.
In this case, both routes use the same model, but only the premium route's target has cost fields set:

* The standard route uses the catalog price or your negotiated override.
* The premium route uses its target's fixed price.

Catalog overrides apply across every {{site.ai_gateway}} in your organization for a given model or provider, so they are a better fit for a negotiated discount that covers all usage.

You can turn dynamic pricing off to prevent {{site.ai_gateway}} from using the price catalog or overrides.
See [Dynamic pricing settings](#dynamic-pricing-settings).

### Dynamic pricing settings

You can configure dynamic pricing using the following settings, which are set in the data plane's `kong.conf` file or as environment variables:

* `dynamic_pricing` (`KONG_DYNAMIC_PRICING`): Turns dynamic pricing on or off. The default is `on`.
  When it's `off`, the data plane prices requests only from target cost management settings.
* `dynamic_pricing_uri` (`KONG_DYNAMIC_PRICING_URI`): The location of the catalog that the data plane uses, as a URL (starting with `http://` or `https://`) or a file path (starting with `file://`).
  The data plane re-reads the catalog every 60 seconds.
  If a read fails, the data plane keeps pricing requests from the last catalog it read.
  When it's unset, a {{site.konnect_short_name}} data plane gets the catalog from its control plane, and an on-prem data plane gets Kong's public price catalog.
  If an on-prem data plane can't reach Kong's public price catalog, it logs a warning.

     On-prem deployments can use this setting to point the data plane at a local copy of the price catalog, for example `KONG_DYNAMIC_PRICING_URI=file:///path/to/catalog.json`.
     To create a local copy, download Kong's public price catalog from `https://us.cp0.konghq.com/v0/llmpricing/public-catalog`.
     The catalog file uses the same format as the Konnect-managed catalog, and you can configure price overrides directly in the file.
     
     {:.info}
     > **Note**: The dynamic pricing URI can't contain credentials.

To alert on a stale catalog, configure the [Prometheus Policy](/ai-gateway/policies/prometheus/) and monitor the `kong_ai_pricing_catalog_age_seconds` metric.
It reports the age of the catalog in use, in seconds, and keeps growing while catalog reads fail.

### Regional pricing

Some providers charge a different price depending on the region that serves a request.
For providers that charge by region, Kong's price catalog sets an input factor and an output factor for each region.
{{site.ai_gateway}} multiplies the input side of the request's cost by the input factor of the request's billing region, and the output side by the output factor.

{{site.ai_gateway}} gets the billing region of each request from the provider:

<!--vale off-->
{% table %}
columns:
  - title: Provider
    key: provider
  - title: Billing region
    key: region
rows:
  - provider: Anthropic
    region: |
      The geography that Anthropic reports for the request, such as `us`, `eu`, or `global`.
      Anthropic reports a geography for Claude 4.6 and later models.
  - provider: Amazon Bedrock
    region: |
      The geography prefix of the inference profile ID, such as `us`, `eu`, `apac`, or `global`.
      For a model ID with no geography prefix, the AWS region of the target:
      * `us-gov-*` regions bill as `us-gov`.
      * Other `us-*` regions bill as `us`.
      * `eu-*` regions bill as `eu`.
      * Other regions bill under their full name, such as `ap-northeast-1`.
  - provider: Gemini on Vertex AI
    region: |
      The location that served the request:
      * `us-*` locations bill as `us`.
      * `europe-*` locations bill as `eu`.
      * `australia-southeast*` locations bill as `au`.
      * Other locations bill under their full name, such as `asia-northeast1`.
  - provider: OpenAI, Mistral, and xAI
    region: |
      The region in the provider's regional host, for example `eu` for `eu.api.openai.com`.
      Requests to the provider's default host or to a custom host have no billing region.
  - provider: All other providers
    region: No billing region.
{% endtable %}
<!--vale on-->

To find the factors for a request, {{site.ai_gateway}} looks up the request's billing region in the model's catalog entry:

* If the entry lists the billing region, {{site.ai_gateway}} applies that region's factors.
* If the entry doesn't list the billing region but has a `*` region, {{site.ai_gateway}} applies the `*` region's factors.
* If the entry has neither, {{site.ai_gateway}} bills the request at the model's price with no regional adjustment.

A request without a billing region always bills at the model's price with no regional adjustment, even if the entry has a `*` region.

Region factors apply only to requests priced from the price catalog.
You can't set region factors with an override.
To use your own, provide a [local catalog](#regional-and-batch-factors-in-a-local-catalog).
{{site.ai_gateway}} reports the billing region of each request in the `usage.billing_region` field of the [{{site.ai_gateway}} logs](/ai-gateway/ai-logs/#ai-gateway-policy-logs).

### Batch API pricing

Providers usually charge less for requests sent through their batch API.
{{site.ai_gateway}} records the cost of a batch when a client downloads the batch's output file through {{site.ai_gateway}}.
It prices each line of the output file separately, from that line's model and tokens:

* For a model priced from the price catalog, the entry's batch factor multiplies the cost of each line, in place of the service tier factor.
  If the entry has no batch factor, the line bills at the standard rate.
* For a target with its own [cost management settings](/ai-gateway/model-cost-management/), each line applies `context_window_factor` to its own tokens, and skips `service_tier_factor`.

With {{site.ai_gateway}} 2.4 or later, {{site.ai_cost_management}} counts the cost of an output file once, however many times clients download it.
It counts the file again if more than 45 days pass between two downloads.
With earlier versions, each download counts again.

The [{{site.ai_gateway}} logs](/ai-gateway/ai-logs/#ai-gateway-policy-logs) record the cost of every download.
To identify repeat downloads there, use the `meta.output_file_id` field.

### Regional and batch factors in a local catalog

If you use `dynamic_pricing_uri` to provide your own catalog file, set regional and batch factors in the `pricing` object of a model's entry:

* `region_factor`: A list of regions, each with a `region` key, an `input_factor`, and an `output_factor`. Use `*` as the `region` to price every billing region the list doesn't name.
* `batch_factor`: A number greater than `0`.

If an entry in a catalog file is invalid, the data plane drops that entry, logs a warning, and uses the rest of the catalog.
Prices in a catalog file are per token, not per million tokens.
For example, the following `pricing` object bills requests served in `eu` at 10% more than the list price, and batch output lines at half the list price:

```json
{
  "pricing": {
    "input_per_token": 0.000003,
    "output_per_token": 0.000015,
    "region_factor": [
      { "region": "eu", "input_factor": 1.1, "output_factor": 1.1 }
    ],
    "batch_factor": 0.5
  }
}
```

## Price catalog

The price catalog lists the model prices that {{site.ai_gateway}} uses to calculate the cost of each request. 
To open it, in the {{site.konnect_short_name}} sidebar, switch to the AI view and click **Cost Management** > **Price Catalog**.
Org Admins, Team Managers, and Individual Users all see the **Price Catalog**, overrides included.
Team Managers and Individual Users can't add or delete overrides.

The price catalog shows effective rates, which include your overrides.
All prices in the price catalog are in USD per million tokens.
You can search by part of a model's name or ID with **Search models**, filter by provider, and open a model to see its price history.

* Models without an override show `List price` in the **Override** column.
* Models with an override show `Custom rate` or `Provider discount`.

You can click **Refresh** to load the latest list of effective rates.

### Model details

Each model in the price catalog has details with its current price and price history (up to the 50 most recent versions).
For a model with a percentage off override, the current price only shows the discounted price.
If a [rate card](#rate-cards) is applied to a model, each row shows the base input, cache write, cache read, and output rates of one card.

## Overrides

An override adjusts the list price so the catalog shows the price your organization actually pays.

An override changes the price of requests that {{site.ai_gateway}} prices after the override takes effect.
{{site.ai_cost_management}} stores the cost of each request when it runs, so adding, scheduling, or deleting an override doesn't change spend that's already recorded.

You can create a rate override with the **Add override** button on the [**Price Catalog**](https://cloud.konghq.com/us/ai-manager/cost-management/price-catalog) page.

Rate overrides come in the following types:

* A [percentage off override](#percentage-off-overrides): A discount on every model of a provider.
* A [custom rate override](#custom-rate-overrides): A fixed price for one model.

### Percentage off overrides

A percentage off override takes a percentage off every list price of a provider.
The percentage applies on top of the current catalog price, so the resulting price changes when the vendor changes its list price.
This type fits a negotiated discount that covers every model of the provider.

Models that have a custom rate use the custom rate instead.

Use the **Percent off (%)** field to set the percentage to take off the list price of every model of the provider.

### Custom rate overrides

A custom rate override replaces the list price of one specific model entirely.
The rate stays fixed when the vendor changes its list price, so this type fits a contract that fixes a price regardless of what the vendor publishes.

You configure a custom rate with the following parameters.
All prices are in USD per million tokens.

<!--vale off-->
{% table %}
columns:
  - title: Parameter
    key: parameter
  - title: Required
    key: required
  - title: Description
    key: description
rows:
  - parameter: "**Model**"
    required: "Yes"
    description: "The model that the rate applies to. You can choose a model from the provider's list, or enter the ID of a custom model and select “Use” to confirm it."
  - parameter: "**Base input**"
    required: "Yes"
    description: "The price per million input tokens."
  - parameter: "**Output**"
    required: "Yes"
    description: "The price per million output tokens."
  - parameter: "**Cache reads**"
    required: "No"
    description: "The price per million tokens served from the provider's prompt cache."
  - parameter: "**Cache writes**"
    required: "No"
    description: "The price per million tokens written to the provider's prompt cache."
  - parameter: "**1-hour cache writes**"
    required: "No"
    description: "The price per million tokens written to the prompt cache with a one-hour lifetime."
  - parameter: "**Reasoning**"
    required: "No"
    description: "The price per million reasoning tokens."
  - parameter: "**Rate cards**"
    required: "No"
    description: "Prices for requests that are served differently from the standard rates. See [Rate cards](#rate-cards)."
{% endtable %}
<!--vale on-->

### Rate cards

A rate card sets different prices for more granular categories.
You can add multiple rate cards to a custom rate override by selecting **Add rate card**, and each card has its own prices.

A custom rate includes only the rate cards you add to it, so the model's list-price rate cards don't apply.

The following rate card types are available:

<!--vale off-->
{% table %}
columns:
  - title: Rate card
    key: card
  - title: Applies to
    key: applies_to
rows:
  - card: "**Batch**"
    applies_to: "Requests sent through the provider's batch API."
  - card: "**Flex tier**"
    applies_to: "Requests on the flex service tier."
  - card: "**Priority tier**"
    applies_to: "Requests on the priority service tier."
  - card: "**Long context**"
    applies_to: "Requests with inputs above a token threshold."
  - card: "**Region**"
    applies_to: "Requests served in one inference region."
{% endtable %}
<!--vale on-->

A rate card has the following parameters.
Prices are in USD per million tokens, and a rate card needs at least one price.

<!--vale off-->
{% table %}
columns:
  - title: Parameter
    key: parameter
  - title: Rate card
    key: card
  - title: Description
    key: description
rows:
  - parameter: "**Base input**"
    card: "All"
    description: "The price per million input tokens."
  - parameter: "**Output**"
    card: "All"
    description: "The price per million output tokens."
  - parameter: "**Cache reads**"
    card: "All"
    description: "The price per million tokens served from the provider's prompt cache."
  - parameter: "**Cache writes**"
    card: "All"
    description: "The price per million tokens written to the provider's prompt cache."
  - parameter: "**Input over (tokens)**"
    card: "Long context"
    description: "The input size above which the card applies, as a whole number of tokens."
  - parameter: "**Applies to**"
    card: "Long context"
    description: "The requests that the card prices, such as standard or batch requests. See the [rate card types](#rate-cards)."
  - parameter: "**Region code**"
    card: "Region"
    description: "The inference region that the card prices, such as `us` or `eu`."
{% endtable %}
<!--vale on-->

For example, a custom rate can include a flex tier card and a long context card, so flex requests and long-input requests can each have their own prices.

### Override limitations

The following limitations apply to rate overrides:

* A percentage must be greater than 0 and at most 100.
* A provider can have only one active percentage off override.
* A new custom rate for a model ends the model's earlier custom rate at the time the new one takes effect.
* A custom rate can have at most one Batch, one Flex tier, and one Priority tier card, and at most one card for each region.
* A custom rate can't have two long-context rate cards with the same threshold and **Applies to** value.
* You can't edit an override. To change a custom rate, add a new one for the model.
  To change a percentage off override, or a custom rate that hasn't taken effect yet, delete it and create a new one.

### Set up an override

To create a rate override in the {{site.konnect_short_name}} UI:

1. In the {{site.konnect_short_name}} sidebar, switch to the AI view and click **Cost Management** > **Price Catalog**.
1. Click **Add override**.
1. In the **Add rate override** drawer, from the **Provider** dropdown menu, select your provider.
1. Select **Percentage off list** or **Custom rate**.
1. Enter the values for your override type:
   * For **Percentage off list**, in the **Percent off (%)** field, enter a percentage, for example `10`.
   * For **Custom rate**, in the **Model** field, choose a model.
   * For **Custom rate**, in the **Base input** and **Output** fields, enter your contracted prices in USD per million tokens. 
   Fill out the remaining fields as needed.
1. *(Optional)* For a **Custom rate**, add a rate card. See [Rate cards](#rate-cards) for the parameters of each type:
   1. Click **Add rate card**.
   1. Select the rate card type.
   1. Enter the prices and any other parameters for the card.
1. *(Optional)* To schedule the override, in the **Effective from** field, pick a later date and time in UTC.
   The field starts at the current minute. If you clear it, the override applies as soon as you add it.
1. *(Optional)* In the **Note** field, enter a note about the override, for example `2026 enterprise agreement`.
1. Click **Add override**.

The new override appears on the **Provider overrides** tab.
To check the resulting price, click the **Effective rates** tab and find the model.

You can remove an override by opening it from the **Provider overrides** tab and deleting it, or by using **Revert to list price** on a model's details page.
Removing a percentage off override returns every model of the provider to its list price, and removing a custom rate returns the model to its catalog price, which includes the provider's percentage off override, if one exists.
You can't undo a deletion.
