<!-- vale off-->
{% table %}
columns:
  - title: OS
    key: os
  - title: Version
    key: version
  - title: Package
    key: package
  - title: Docker image
    key: docker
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
    package: {{ d.package }}
    docker: {{ d.docker }}
    arm: {{ d.arm }}
    fips: {{ d.fips }}
{% if include.release.stable %}
    eol: "{{ d.eol | default: include.release.eol }}"
{% endif %}
{% endfor %}
{% endtable %}
<!-- vale on-->
