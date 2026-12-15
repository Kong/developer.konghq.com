---
title: Enable post-quantum TLS in {{site.base_gateway}}
permalink: /how-to/enable-post-quantum-tls/
content_type: how_to

related_resources:
  - text: Post-quantum TLS in {{site.base_gateway}}
    url: /gateway/post-quantum-tls/
  - text: "{{site.base_gateway}} configuration reference"
    url: /gateway/configuration/
  - text: File Log plugin
    url: /plugins/file-log/
  - text: "{{site.base_gateway}} logs"
    url: /gateway/logs/

plugins:
  - file-log

entities:
  - route
  - service
  - plugin

products:
  - gateway

works_on:
  - on-prem

min_version:
  gateway: '3.17'

tools:
  - deck

prereqs:
  gateway:
    - name: KONG_SSL_CIPHER_SUITE
      value: cnsa2-transitional
  inline:
    - title: CNSA 2.0 transition mode
      position: before
      content: |
        Set the `cnsa2-transitional` value of the [`ssl_cipher_suite`](/gateway/configuration/#ssl-cipher-suite) parameter before you start the data plane:

        ```sh
        export KONG_SSL_CIPHER_SUITE=cnsa2-transitional
        ```

        The [`cnsa2-transitional` suite](/gateway/post-quantum-tls/#cnsa-2-0-transition-mode) offers the CNSA 2.0 groups `MLKEM1024` and `SecP384r1MLKEM1024` first, then the OpenSSL default groups, which start with the [hybrid group](/gateway/post-quantum-tls/#key-exchange-groups) `X25519MLKEM768`.
        A client uses the first of these groups that it supports.

        The list keeps classical groups, so a client without post-quantum support can still connect.
        The suite doesn't check the key type of the certificate, so the default certificate of the node works.
      icon_url: /assets/icons/gateway.svg
    - title: OpenSSL 3.5 or later
      content: |
        This tutorial uses `openssl s_client` as a test client, because the client must support post-quantum key exchange.

        Check your version:

        ```sh
        openssl version
        ```

        OpenSSL 3.5 or later supports the hybrid `X25519MLKEM768` group.
        The `curl` that ships with macOS uses LibreSSL and doesn't support post-quantum groups, so don't use it for this tutorial.
      icon_url: /assets/icons/lock.svg
  entities:
    services:
        - example-service
    routes:
        - example-secure-route
tags:
  - tls
  - security
  - encryption

search_aliases:
  - pqc
  - post-quantum cryptography

description: Enable hybrid post-quantum key exchange in {{site.base_gateway}}, check which group each session negotiates, and reject clients without post-quantum support.

tldr:
  q: How do I enable post-quantum TLS in {{site.base_gateway}}?
  a: |
    1. Set `KONG_SSL_CIPHER_SUITE=cnsa2-transitional` when starting {{site.base_gateway}} to offer post-quantum groups, then check the `/pqc-status` endpoint.
    1. Confirm that a client negotiates the group by running `openssl s_client -groups X25519MLKEM768`, and read `request.tls.curve` in the logs.
    1. To reject clients without post-quantum support, set an `ssl_curves` list without classical groups and reload {{site.base_gateway}}.

cleanup:
  inline:
    - title: Destroy the {{site.base_gateway}} container
      include_content: cleanup/products/gateway
      icon_url: /assets/icons/gateway.svg
---

## Enable the File Log plugin

To see which group each session negotiates, enable the [File Log plugin](/plugins/file-log/), which writes each request to the container's standard output, including the TLS fields:

{% entity_examples %}
entities:
  plugins:
    - name: file-log
      config:
        path: /dev/stdout
{% endentity_examples %}

## Check the post-quantum status

Query the [`/pqc-status` endpoint](/gateway/post-quantum-tls/#check-the-state-of-a-node) of the Admin API to confirm that the node can do post-quantum TLS and see which groups it offers to clients:

{% control_plane_request %}
url: /pqc-status
method: GET
headers:
  - 'Accept: application/json'
status_code: 200
capture:
  - variable: PQC_MODE
    jq: '.client_pqc_mode'
  - variable: PQC_KEY_EXCHANGE
    jq: '.http.client.key_exchange'
{% endcontrol_plane_request %}

If the {{site.base_gateway}} node was launched with `KONG_SSL_CIPHER_SUITE=cnsa2-transitional`, the response confirms that the node offers post-quantum groups to clients and to upstream services:

```json
{
  "available": true,
  "reason": null,
  "openssl_version": "OpenSSL 3.5.9 29 Sep 2026",
  "client_pqc_mode": "classical_allowed",
  "client_pqc_mode_source": "ssl_cipher_suite cnsa2-transitional",
  "upstream_pqc_mode": "classical_allowed",
  "upstream_pqc_mode_source": "ssl_cipher_suite cnsa2-transitional",
  "ssl_cipher_suite": "cnsa2-transitional",
  "ssl_ciphers": null,
  "skipped_certificates": null,
  "http": {
    "protocols": "TLSv1.2 TLSv1.3",
    "protocols_source": "ssl_cipher_suite",
    "client": {
      "curves": "MLKEM1024:SecP384r1MLKEM1024/?*X25519MLKEM768/?*X25519:?secp256r1/?X448:?secp384r1:?secp521r1/?ffdhe2048:?ffdhe3072",
      "source": "ssl_cipher_suite cnsa2-transitional",
      "key_exchange": "post-quantum",
      "mode": "classical_allowed"
    },
    "upstream": {
      "curves": "*MLKEM1024:SecP384r1MLKEM1024:?*X25519MLKEM768/?*X25519:?secp256r1/?X448:?secp384r1:?secp521r1/?ffdhe2048:?ffdhe3072",
      "source": "ssl_cipher_suite cnsa2-transitional",
      "key_exchange": "post-quantum",
      "mode": "classical_allowed"
    }
  },
  "stream": {
    "protocols": "TLSv1.2 TLSv1.3",
    "protocols_source": "ssl_cipher_suite",
    "client": {
      "curves": "MLKEM1024:SecP384r1MLKEM1024/?*X25519MLKEM768/?*X25519:?secp256r1/?X448:?secp384r1:?secp521r1/?ffdhe2048:?ffdhe3072",
      "source": "ssl_cipher_suite cnsa2-transitional",
      "key_exchange": "post-quantum",
      "mode": "classical_allowed"
    },
    "upstream": {
      "curves": "*MLKEM1024:SecP384r1MLKEM1024:?*X25519MLKEM768/?*X25519:?secp256r1/?X448:?secp384r1:?secp521r1/?ffdhe2048:?ffdhe3072",
      "source": "ssl_cipher_suite cnsa2-transitional",
      "key_exchange": "post-quantum",
      "mode": "classical_allowed"
    }
  }
}
```
{:.no-copy-code}

* The `http.client.key_exchange` value `post-quantum` means that the group list contains a post-quantum group.
* The `http.client.source` value `ssl_cipher_suite cnsa2-transitional` shows that the `cnsa2-transitional` suite set the list.
* The `client_pqc_mode` value `classical_allowed` means that the list also contains classical groups, so a client without post-quantum support still connects.
* The `upstream` objects show the list that the suite offers to upstream services.

The `/pqc-status` endpoint shows only what the node offers, not what each session negotiates.

The request also exports `PQC_MODE` and `PQC_KEY_EXCHANGE`, so you can check the two fields in the shell:

<!--vale off-->
{% validation custom-command %}
command: |
  [[ "$PQC_MODE" == "classical_allowed" && "$PQC_KEY_EXCHANGE" == "post-quantum" ]] \
    && echo "mode=$PQC_MODE key_exchange=$PQC_KEY_EXCHANGE"
expected:
  return_code: 0
  message: 'mode=classical_allowed key_exchange=post-quantum'
render_output: false
{% endvalidation %}
<!--vale on-->

## Validate hybrid key exchange

Test the handshake with two clients: one that offers a post-quantum group, and one that offers only a classical group.

1. Connect with a client that offers the `X25519MLKEM768` group:

   ```sh
   openssl s_client -brief -connect localhost:8443 -tls1_3 \
     -groups X25519MLKEM768:X25519 </dev/null 2>&1 \
     | grep -E "Negotiated TLS1.3 group|Peer Temp Key"
   ```
   {:data-test-step="block"}

   The client and {{site.base_gateway}} negotiate the post-quantum group:

   ```
   Negotiated TLS1.3 group: X25519MLKEM768
   ```
   {:.no-copy-code}

1. Connect with a client that offers only the classical `X25519` group:

   ```sh
   openssl s_client -brief -connect localhost:8443 -tls1_3 \
     -groups X25519 </dev/null 2>&1 \
     | grep -E "Negotiated TLS1.3 group|Peer Temp Key"
   ```
   {:data-test-step="block"}

   The handshake still succeeds, because the group list keeps the classical groups.
   The session falls back to a classical group, which `openssl s_client` reports as the peer temporary key:

   ```
   Peer Temp Key: X25519, 253 bits
   ```
   {:.no-copy-code}

1. Send a request over each kind of connection, so the File Log plugin records the negotiated groups:

   ```sh
   for groups in X25519MLKEM768:X25519 X25519; do
     printf 'GET /anything HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n' \
       | openssl s_client -quiet -connect localhost:8443 -tls1_3 -groups $groups >/dev/null 2>&1
   done
   ```
   {:data-test-step="block"}

1. Read the TLS fields from the {{site.base_gateway}} log:

   <!--vale off-->
{% validation custom-command %}
command: |
  docker logs --tail 20 kong-quickstart-gateway 2>&1 | grep -o '"tls":{[^}]*}'
expected:
  return_code: 0
  message: '"curve":"X25519MLKEM768"'
render_output: false
indent: 3
{% endvalidation %}
   <!--vale on-->

   The `curve` field shows the group that each session negotiated:

   ```json
   "tls":{"signature_algorithm":"id-ecPublicKey","version":"TLSv1.3","curve":"X25519MLKEM768","cipher":"TLS_AES_256_GCM_SHA384","client_verify":"NONE"}
   "tls":{"signature_algorithm":"id-ecPublicKey","version":"TLSv1.3","curve":"X25519","cipher":"TLS_AES_256_GCM_SHA384","client_verify":"NONE"}
   ```
   {:.no-copy-code}

   The `signature_algorithm` field names the key type of the certificate that {{site.base_gateway}} served.
   This is the self-signed default certificate, which uses an ECDSA key.

## Require post-quantum clients

By default, a client without post-quantum support falls back to a classical group.
To reject that client instead, set an [`ssl_curves`](/gateway/configuration/#ssl-curves) list without classical groups.
The list replaces only the group list of the `cnsa2-transitional` suite, and the other settings of the suite stay.
{{site.base_gateway}} then allows only TLS 1.3 on the proxy listeners, and rejects a client that doesn't offer a post-quantum group of the list.

{:.warning}
> **Rejecting clients stops their traffic.**
> In production, remove the classical groups only after the `curve` log field shows that every client negotiates a post-quantum group.
> The [`cnsa2` suite](/gateway/post-quantum-tls/#cnsa-2-0-strict-mode) is stricter still: it rejects every client and upstream service that doesn't meet CNSA 2.0, and it accepts ML-DSA-87 certificates only.
> Confirm that all of your clients and upstream services support CNSA 2.0 before you use it.

1. Reload {{site.base_gateway}} with a group list that holds post-quantum groups only:

   ```sh
   docker exec -e KONG_SSL_CURVES='MLKEM1024/SecP384r1MLKEM1024:X25519MLKEM768' kong-quickstart-gateway kong reload
   ```
   {:data-test-step="block"}

1. Confirm that the node reports the new mode:

{% capture require-pqc %}
{% control_plane_request %}
url: /pqc-status
method: GET
headers:
  - 'Accept: application/json'
status_code: 200
{% endcontrol_plane_request %}
{% endcapture %}

{{ require-pqc | indent: 3 }}

   The response shows the new list, the `pq_only` mode, and TLS 1.3 on the proxy listeners:

   ```json
   {
     "available": true,
     "reason": null,
     "openssl_version": "OpenSSL 3.5.9 29 Sep 2026",
     "client_pqc_mode": "pq_only",
     "client_pqc_mode_source": "ssl_curves",
     "upstream_pqc_mode": "classical_allowed",
     "upstream_pqc_mode_source": "ssl_cipher_suite cnsa2-transitional",
     "ssl_cipher_suite": "cnsa2-transitional",
     "ssl_ciphers": null,
     "skipped_certificates": null,
     "http": {
       "protocols": "TLSv1.3",
       "protocols_source": "post-quantum group list",
       "client": {
         "curves": "MLKEM1024/SecP384r1MLKEM1024:X25519MLKEM768",
         "source": "ssl_curves",
         "key_exchange": "post-quantum",
         "mode": "pq_only"
       },
       "upstream": {
         "curves": "*MLKEM1024:SecP384r1MLKEM1024:?*X25519MLKEM768/?*X25519:?secp256r1/?X448:?secp384r1:?secp521r1/?ffdhe2048:?ffdhe3072",
         "source": "ssl_cipher_suite cnsa2-transitional",
         "key_exchange": "post-quantum",
         "mode": "classical_allowed"
       }
     },
     "stream": {
       "protocols": "TLSv1.3",
       "protocols_source": "post-quantum group list",
       "client": {
         "curves": "MLKEM1024/SecP384r1MLKEM1024:X25519MLKEM768",
         "source": "ssl_curves",
         "key_exchange": "post-quantum",
         "mode": "pq_only"
       },
       "upstream": {
         "curves": "*MLKEM1024:SecP384r1MLKEM1024:?*X25519MLKEM768/?*X25519:?secp256r1/?X448:?secp384r1:?secp521r1/?ffdhe2048:?ffdhe3072",
         "source": "ssl_cipher_suite cnsa2-transitional",
         "key_exchange": "post-quantum",
         "mode": "classical_allowed"
       }
     }
   }
   ```
   {:.no-copy-code}

   * `client_pqc_mode` is `pq_only`, because the list holds post-quantum groups only.
   * `http.client.source` is `ssl_curves`, because the `ssl_curves` list replaced the group list of the suite.
   * `http.protocols` is `TLSv1.3`, and `protocols_source` names the group list that set it.
   * The upstream list doesn't change.

## Validate the requirement

1. Connect with the client that offers a post-quantum group:

   ```sh
   openssl s_client -brief -connect localhost:8443 -tls1_3 \
     -groups X25519MLKEM768:X25519 </dev/null 2>&1 \
     | grep -E "Negotiated TLS1.3 group|alert"
   ```
   {:data-test-step="block"}

   The handshake succeeds:

   ```
   Negotiated TLS1.3 group: X25519MLKEM768
   ```
   {:.no-copy-code}

1. Connect with the client that offers only a classical group:

   <!--vale off-->
{% validation custom-command %}
command: |
  openssl s_client -brief -connect localhost:8443 -tls1_3 \
    -groups X25519 </dev/null 2>&1 \
    | grep -E "Negotiated TLS1.3 group|alert"
expected:
  return_code: 0
  message: 'error:0A000438:SSL routines:ssl3_read_bytes:tlsv1 alert internal error'
render_output: false
indent: 3
{% endvalidation %}
   <!--vale on-->

   This time, {{site.base_gateway}} rejects the handshake, and the client reports a TLS alert:

   ```
   error:0A000438:SSL routines:ssl3_read_bytes:tlsv1 alert internal error
   ```
   {:.no-copy-code}

1. Read the reason from the {{site.base_gateway}} log:

   <!--vale off-->
{% validation custom-command %}
command: |
  docker logs --tail 20 kong-quickstart-gateway 2>&1 | grep "rejecting TLS handshake"
expected:
  return_code: 0
  message: 'rejecting TLS handshake'
render_output: false
indent: 3
{% endvalidation %}
   <!--vale on-->

   The `notice` entry names the cause, the group list, and the client address.
   The message reads as follows:

   ```
   rejecting TLS handshake: the client offers no post-quantum group, and the proxy group list (MLKEM1024/SecP384r1MLKEM1024:X25519MLKEM768) allows post-quantum groups only
   ```
   {:.no-copy-code}

   The rejected connection doesn't appear in the access log, because the handshake stops before a request exists.
