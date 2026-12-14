When you link an API to a Gateway, you have two options:
* Link to a single Gateway Service with the {{site.konnect_short_name}} Application Auth (KAA) plugin
* Link to a control plane with the [Access Control Enforcement plugin](/plugins/ace/)

These plugins are responsible for applying authentication and authorization on the Gateway Service or control plane.
The [authentication strategy](/dev-portal/auth-strategies/) that you select for the API defines how clients authenticate.

In {{site.base_gateway}} 3.15 or later, both plugins also look up {{site.identity}} principals to resolve any [plugins applied to a {{site.dev_portal}} application](/dev-portal/self-service/#map-an-application-to-a-consumer), so that Consumer or principal-scoped plugins apply to the application's traffic. 
{{site.konnect_short_name}} caches principal lookups, so additional lookups aren't required until it evicts the cache. 
Cache eviction is controlled by {{site.identity}} directory TTLs and by {{site.base_gateway}} cache configuration.

The following table can help you decide which option to pick:
<!--vale off-->
{% table %}
columns:
  - title: Option
    key: option
  - title: KAA plugin
    key: kaa
  - title: ACE plugin
    key: ace
rows:
  - option: Scope
    kaa: Linked to a single Gateway Service
    ace: Linked to an entire control plane
  - option: Plugin applied...
    kaa: "Automatically on the [Gateway Service linked to the API](/catalog/apis/#gateway-service-link)"
    ace: "Manually"
  - option: "Managed by..."
    kaa: "{{site.konnect_short_name}}. You can only modify it by configuring JSON in the advanced configuration for your [application auth strategy](/dev-portal/auth-strategies/)."
    ace: "You, by manually configuring the plugin."
  - option: "{{site.base_gateway}} version"
    kaa: "3.6 or later"
    ace: "3.13 or later"
  - option: "Can be used with declarative configuration"
    kaa: "No, because the plugin is applied automatically"
    ace: "Yes, because you must configure the plugin"
  - option: "Can be used with API packages"
    kaa: "No"
    ace: "Yes"
{% endtable %}
<!--vale on-->

{:.danger}
> **Do not** configure the KAA and ACE plugins on the same control plane because their overlapping interactions can be unpredictable.

{:.warning}
> Application registration is only supported in the `default` [Workspace](/gateway/entities/workspace/):
> * **KAA**: When you link an API to a Gateway Service, the Service and its Routes must be in the `default` Workspace.
> * **ACE**: When you link an API to a control plane, the ACE plugin must be configured globally in the `default` Workspace, and only Routes in the `default` Workspace are covered. 