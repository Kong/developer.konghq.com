<!--vale off-->
{% assign summary='{{site.ai_gateway}} running' %}
{% assign env_variables = include.prereqs['konnect'] %}
{% capture details_content %}
{% capture vanilla_snippet %}
```bash
curl -Ls https://get.konghq.com/ai | bash -s -- -k $KONNECT_TOKEN {% if env_variables %}\{% endif %}{% for variable in env_variables %}
   -e {{variable.name}}{% if variable.value %}={{variable.value}}{% endif %}{% unless forloop.last %} \{% endunless %}{% endfor %}
```
{% endcapture %}
{% capture run_snippet %}
{% if page.output_format == 'markdown' %}
{{vanilla_snippet | liquify}}
{% else %}
<div data-test-setup='{ "ai-gateway": "{{page.min_version.ai-gateway}}"{% for variable in include.env_variables %}{% if variable.value %}, "{{variable.name}}": "{{variable.value}}"{% else %}{% assign parts = variable.name | split: "=" %}, "{{parts[0]}}": "{{parts[1]}}"{% endif %}{% endfor %} }' markdown="1">
{{vanilla_snippet}}
</div>
{% endif %}
{% endcapture %}
{% assign run_step = 'Run the {{site.ai_gateway}} [quickstart script](https://get.konghq.com/ai) to automatically provision a control plane and data plane in {{site.konnect_product_name}}, and configure your environment:' | liquify %}
{% if include.prereqs['skip_konnect_token'] %}
{{ run_step }}

{{ run_snippet }}
{% else %}
<!--vale on-->

This is a {{site.konnect_short_name}} tutorial and requires a {{site.konnect_short_name}} personal access token.

1. Create a new personal access token by opening the [{{site.konnect_short_name}} PAT page](https://cloud.konghq.com/global/account/tokens) and selecting **Generate Token**.

2. Export your token and region to environment variables:

   ```bash
   export KONNECT_TOKEN='YOUR_KONNECT_PAT'
   export KONNECT_REGION='us'
   ```

   <!--vale off-->
3. {{ run_step }}

{{ run_snippet | indent: 3 }}
{% endif %}
<!--vale on-->
This sets up a {{site.ai_gateway}} control plane named `ai-quickstart`, provisions a local data plane, and prints out the following environment variables export:

```bash
export AI_GATEWAY_ID=your-gateway-id
export KONNECT_TOKEN=$KONNECT_TOKEN
export KONNECT_CONTROL_PLANE_NAME=ai-quickstart
export KONNECT_CONTROL_PLANE_URL=https://us.api.konghq.com
export KONNECT_PROXY_URL='http://localhost:8000'
```

Copy and paste these into your terminal to configure your session.

{% include md/ai-gateway/v2/fully-hosted-note.md %}

{% endcapture %}

{% include how-tos/prereq_cleanup_item.html summary=summary details_content=details_content icon_url='/assets/icons/ai-gateway.svg' %}
