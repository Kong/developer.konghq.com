{% if include.presenter.entity_type == "plugin" %}
{% assign plugin_name = include.presenter.data.name | replace: "-","_" %}
```hcl
resource "{{ include.presenter.resource_name }}_{{ plugin_name }}" "my_{{ plugin_name }}" {
  enabled = true

  {{ include.presenter }}
  control_plane_id = konnect_gateway_control_plane.my_konnect_cp.id{% if include.presenter.target %}
  {{ include.presenter.target }} = {
    id = konnect_gateway_{{ include.presenter.target }}.my_{{ include.presenter.target }}.id
  }
{%- endif %}
}
```
{% elsif include.presenter.entity_type == "target" %}
```hcl
resource "{{ include.presenter.resource_name }}" "my_{{ include.presenter.entity_type }}" {
  {{ include.presenter }}
  upstream_id = konnect_gateway_upstream.my_upstream.id
  control_plane_id = konnect_gateway_control_plane.my_konnect_cp.id
}
```
{% else %}
{% case include.presenter.product %}
{% when 'gateway' %}
```hcl
resource "{{ include.presenter.resource_name }}" "my_{{ include.presenter.entity_type }}" {
  {{ include.presenter }}
  control_plane_id = konnect_gateway_control_plane.my_konnect_cp.id
}
```
{% when 'event-gateway' %}
```hcl
resource "{{ include.presenter.terraform_resource_name }}" "my_{{ include.presenter.entity_type | replace: "-", "_" }}" {
  provider = konnect-beta
  {{ include.presenter }}

  {%- case include.presenter.policy_target -%}
  {% when 'listener' %}
  event_gateway_listener_id = konnect_event_gateway_listener.my_listener.id
  {%- when 'virtual_cluster' %}
  virtual_cluster_id = konnect_event_gateway_virtual_cluster.my_virtual_cluster.id
  {%- endcase %}

  gateway_id = konnect_event_gateway.my_event_gateway.id
}
```
{% when 'ai-gateway' %}
```hcl
resource "{{ include.presenter.terraform_resource_name }}" "my_{{ include.presenter.entity_type }}" {
  {{ include.presenter }}

  gateway_id = konnect_ai_gateway.my_ai_gateway.id
}
```
{% else %}
Unsupported product {{include.presenter.product}}
{% endcase %}
{% endif %}

{% if include.presenter.variable_declarations.size > 0 %}

This example requires the following variables to be added to your manifest. You can specify values at runtime by setting `TF_VAR_name=value`.

```
{% for declaration in include.presenter.variable_declarations -%}
variable "{{ declaration.name }}" {
  type = {{ declaration.type }}
}
{% endfor -%}
```
{% endif %}