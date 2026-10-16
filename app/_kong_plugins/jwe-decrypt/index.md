---
title: 'JWE Decrypt'
name: 'JWE Decrypt'

content_type: plugin
tier: enterprise
publisher: kong-inc
description: 'Decrypt a JWE token in a request'


products:
    - gateway

works_on:
    - on-prem
    - konnect

min_version:
    gateway: '3.1'

topologies:
  on_prem:
    - hybrid
    - db-less
    - traditional
  konnect_deployments:
    - hybrid
    - cloud-gateways
    - serverless
icon: jwe-decrypt.png

categories:
  - authentication

tags:
  - authentication

search_aliases:
  - jwe-decrypt

faqs:
  - q: Can I use the JWE Decrypt policy in {{site.ai_gateway}} 2.x?
    a: |
      The JWE Decrypt policy displays in the {{site.konnect_short_name}} UI and API for {{site.ai_gateway}} 2.x, and the control plane accepts a configuration for it. 
      However, {{site.ai_gateway}} 2.x doesn't have Key Sets, which the policy requires through `config.key_sets`, so the policy can't decrypt tokens. 
---

The JWE Decrypt plugin makes it possible to decrypt an inbound token (JWE) in a request.

## Supported algorithms
This plugin supports the following algorithms:

* RSA-OAEP
* {% new_in 3.17 %} RSA-OAEP-256
* {% new_in 3.17 %} RSA-OAEP-384
* {% new_in 3.17 %} RSA-OAEP-512
* ECDH-ES
* {% new_in 3.11 %} A128KW
* {% new_in 3.11 %} A192KW
* {% new_in 3.11 %} A256KW
* {% new_in 3.11 %} ECDH-ES+A128KW
* {% new_in 3.11 %} ECDH-ES+A192KW
* {% new_in 3.11 %} ECDH-ES+A256KW
* {% new_in 3.11 %} A128GCMKW
* {% new_in 3.11 %} A192GCMKW
* {% new_in 3.11 %} A256GCMKW

## Supported content encryption algorithms
This plugin supports the following encryption algorithms:

* {% new_in 3.10 %} A128GCM
* {% new_in 3.10 %} A192GCM
* A256GCM
* {% new_in 3.10 %} A128CBC-HS256
* {% new_in 3.10 %} A192CBC-HS384
* {% new_in 3.10 %} A256CBC-HS512
* {% new_in 3.17 %} RSA-OAEP-256

## Failure modes

The following tables outlines how the JWE plugin behaves when encountering errors: 

{% table %}
columns:
  - title: Condition
    key: condition
  - title: "Proxied to upstream service?"
    key: proxy
  - title: Response code
    key: response
rows:
  - condition: "Has no JWE with `strict=true`"
    proxy: No
    response: 403
  - condition: Has no JWE with `strict=false`
    proxy: Yes
    response: x
  - condition: "Failed to decode JWE"
    proxy: No
    response: 400
  - condition: "Missing mandatory header values"
    proxy: No
    response: 400
  - condition: "References key-set not found"
    proxy: No
    response: 403
  - condition: "Failed to decrypt"
    proxy: No
    response: 403
{% endtable %}
