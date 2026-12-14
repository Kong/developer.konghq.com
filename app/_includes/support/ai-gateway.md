<!-- vale off-->
{% table %}
columns:
  - title: OS
    key: os
  - title: Version
    key: version
  - title: ARM support
    key: arm
  - title: FIPS 140-3
    key: fips
{% if include.release.stable %}
  - title: EOL
    key: eol
{% endif %}
rows:
{% for d in include.release.distributions %}
  - os: {{ d.os }}
    version: "{{ d.version }}"
    arm: {{ d.arm }}
    fips: {{ d.fips }}
{% if include.release.stable %}
    eol: "{{ d.eol | default: include.release.eol }}"
{% endif %}
{% endfor %}
{% endtable %}
<!-- vale on-->
