{%- for rule in config.rules %}
{% unless forloop.first %}

{% endunless %}## {{ rule.title }}

**Issue**: {{ rule.message | strip }}

**Added in**: {{ rule.added_in }}

**Description**:

{{ rule.description | strip }}

**Remediation**:

{{ rule.remediation | strip }}{% if rule.fields != empty %}

**Fields**:

```{% for field in rule.fields %}
{{ field.name }}  {{ field.cel_type }}{% endfor %}
```{% endif %}
{%- endfor %}
