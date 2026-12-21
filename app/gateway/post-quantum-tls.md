---
title: "Post-quantum TLS in {{site.base_gateway}}"
description: "Post-quantum TLS protects traffic that {{site.base_gateway}} proxies against harvest now, decrypt later attacks."
content_type: reference
layout: reference
tier: enterprise

products:
  - gateway

breadcrumbs:
  - /gateway/
tags:
  - tls
  - security
  - encryption
  - certificates
search_aliases:
  - pqc
  - post-quantum cryptography
  - hybrid key exchange
  - CNSA 2.0

related_resources:
  - text: Enable post-quantum TLS
    url: /how-to/enable-post-quantum-tls/
  - text: "{{site.base_gateway}} configuration reference"
    url: /gateway/configuration/
  - text: SSL certificates in {{site.base_gateway}}
    url: /gateway/ssl-certificates/
  - text: Certificate entity
    url: /gateway/entities/certificate/
  - text: CA Certificate entity
    url: /gateway/entities/ca-certificate/

works_on:
  - on-prem
  - konnect

min_version:
  gateway: '3.17'

toc_depth: 3

faqs:
  - q: "Why does the post-quantum status report `available: false` in {{site.base_gateway}}?"
    a: |
      The `reason` field in the `/pqc-status` response names the cause.
      * A reason that names `OpenSSL 3.5.0 or newer` means the node runs a build with an older OpenSSL. Upgrade the build.
      * A reason that names `cannot perform ML-KEM` means the loaded OpenSSL providers don't offer ML-KEM. Check whether something overrides the `OPENSSL_CONF` environment variable.
  - q: Why does {{site.base_gateway}} refuse to start when I set both `ssl_curves` and `ssl_cipher_suite`?
    a: |
      When `ssl_cipher_suite` is `cnsa2`, the only allowed group is `MLKEM1024`, so {{site.base_gateway}} refuses an `ssl_curves` or `proxy_ssl_curves` value that names other groups.
      When `ssl_cipher_suite` is `cnsa2-transitional`, `ssl_curves` and `proxy_ssl_curves` replace the preset's group list.
      The preset keeps its other settings.
      When `ssl_cipher_suite` has any other value, `ssl_curves` sets the groups as usual.
  - q: Why do all of my clients negotiate a classical group when {{site.base_gateway}} offers a post-quantum group?
    a: |
      A client negotiates a post-quantum group only if the client offers one.
      Compare the TLS library version of each client with the [client support](#client-support) requirements.
      The `curve` log field shows the group that each session negotiated.
  - q: Why does the upstream TLS curve in {{site.base_gateway}} logs show a classical group when `proxy_ssl_curves` lists a post-quantum group?
    a: |
      The upstream doesn't support a post-quantum group of the list, so the handshake used a classical group of the list.
      {{site.base_gateway}} completes the request and doesn't report an error for this.
      To change the result, upgrade the upstream service, or remove the classical groups from `proxy_ssl_curves` to refuse such an upstream.
  - q: Why can some clients no longer connect after I removed the classical groups from `ssl_curves`?
    a: |
      A group list without a classical group accepts only clients that offer TLS 1.3 and a post-quantum group of the list.
      The rejection is expected for clients without post-quantum support.
      Read the `error.log` file for `notice` entries that start with `rejecting TLS handshake`, because a rejected handshake doesn't appear in the access log.
  - q: Why does a client report `unable to get local issuer certificate` against a post-quantum certificate?
    a: |
      A client reports `unable to get local issuer certificate` most often because it doesn't trust the CA that signed the post-quantum certificate.
      Compare the fingerprint of the CA that signed the certificate with the fingerprint of the CA in the client's trust store.
  - q: Why is `pqc_status` null for a data plane in {{site.base_gateway}}?
    a: |
      A `pqc_status` of `null` on `/clustering/data-planes` means the data plane didn't send a report, which happens when the data plane runs an older version.
      This differs from `available: false`, which means the data plane sent a report and can't do post-quantum TLS.
---

{{site.base_gateway}} can use post-quantum key exchange and post-quantum certificates in the TLS handshake.
Post-quantum TLS protects against "harvest now, decrypt later" attacks, where an attacker records encrypted traffic today and decrypts it when a quantum computer becomes available.

Post-quantum TLS adds post-quantum algorithms in the following places, which you can adopt independently:
* **Key exchange** protects recorded traffic by protecting the session keys. It's the higher priority, because an attacker can record traffic now and decrypt it later.
* **Certificate signatures** prove the identity of a server. An attacker can use a forged signature only while the certificate is valid, so they're the lower priority.

Key exchange applies to client connections and upstream connections.
Certificate signatures apply to the certificate that {{site.base_gateway}} serves to clients and the certificates that it verifies on upstream connections.

You control post-quantum TLS with the following settings:

<!--vale off-->
{% table %}
columns:
  - title: Setting
    key: setting
  - title: What it does
    key: does
rows:
  - setting: "`ssl_curves` and `proxy_ssl_curves`"
    does: |
      The key exchange groups for client connections and for upstream connections.
      If the list doesn't contain a classical group, a peer without post-quantum support can't connect in that direction.
  - setting: "`ssl_cipher_suite = cnsa2-transitional`"
    does: |
      CNSA 2.0 transition mode, in both directions.
      {{site.base_gateway}} uses a CNSA 2.0 algorithm when the peer supports it, and the settings of `intermediate` otherwise.
  - setting: "`ssl_cipher_suite = cnsa2`"
    does: |
      CNSA 2.0 strict mode, in both directions.
      {{site.base_gateway}} uses TLS 1.3, ML-KEM-1024, AES-256, and ML-DSA-87 only.
      Every peer that doesn't meet CNSA 2.0 fails the handshake.
{% endtable %}
<!--vale on-->

These settings apply to the proxy listeners and to upstream connections only.
The Admin API, Kong Manager, Dev Portal, Status API, Debug API, and cluster listeners keep their own TLS settings.

When enabling post-quantum cryptography (PQC), start with hybrid key exchange for client connections.
Most clients already support it, and a client without support still connects.
Remove the classical groups only after your logs show that every client negotiates a post-quantum group.

{:.success}
> **Want to get started?** See [Enable post-quantum TLS](/how-to/enable-post-quantum-tls/) to turn on hybrid key exchange, verify it, and require it.

## Requirements

To use post-quantum TLS in {{site.base_gateway}}, your Gateway node must meet the following requirements:
* {{site.base_gateway}} 3.17 or later.
* OpenSSL 3.5.0 or later.
  The {{site.base_gateway}} builds include a version that meets this requirement.
* TLS 1.3 on both sides of the connection.
  Post-quantum groups exist only in TLS 1.3, so a TLS 1.2 session always uses a classical key exchange.

{:.info}
> **Note**: If you configure a post-quantum setting and the OpenSSL that {{site.base_gateway}} uses can't generate an ML-KEM key, {{site.base_gateway}} refuses to start.
It doesn't fall back to classical cryptography.

To check whether a node meets these requirements, see [Check the state of a node](#check-the-state-of-a-node).

## Key exchange

Key exchange protects the session keys of a TLS connection, and you configure it separately for client connections and upstream connections.

### Key exchange groups

A key exchange group is the algorithm that two TLS peers use to agree on a session key.
The name of a group describes the algorithms that it runs, and only the groups that contain ML-KEM resist a quantum attack.

<!--vale off-->
{% table %}
columns:
  - title: Group
    key: group
  - title: Algorithm
    key: algorithm
  - title: Resists quantum attack
    key: resists
rows:
  - group: "`X25519`, `X448`"
    algorithm: Classical ECDH on Curve25519 or Curve448.
    resists: "No"
  - group: "`P-256`, `P-384`, `P-521`"
    algorithm: Classical ECDH on NIST curves.
    resists: "No"
  - group: "`ffdhe2048`, `ffdhe3072`, and other `ffdhe*` groups"
    algorithm: Classical finite-field Diffie-Hellman.
    resists: "No"
  - group: "`X25519MLKEM768`"
    algorithm: "Hybrid of X25519 and ML-KEM-768. Current browsers send this group."
    resists: "Yes"
  - group: "`SecP256r1MLKEM768`"
    algorithm: "Hybrid of P-256 and ML-KEM-768."
    resists: "Yes"
  - group: "`SecP384r1MLKEM1024`"
    algorithm: "Hybrid of P-384 and ML-KEM-1024."
    resists: "Yes"
  - group: "`MLKEM512`, `MLKEM768`, `MLKEM1024`"
    algorithm: "Post-quantum key encapsulation (ML-KEM, FIPS 203) alone. `MLKEM1024` is the only CNSA 2.0 group."
    resists: "Yes"
{% endtable %}
<!--vale on-->

A hybrid group runs a classical algorithm and a post-quantum algorithm together, and derives the session key from both results.
The connection stays secure as long as either algorithm holds:
* If a quantum computer breaks the classical algorithm, the post-quantum algorithm still protects the session.
* If someone finds a flaw in ML-KEM, the classical algorithm still protects the session against attackers without a quantum computer.
  ML-KEM has a shorter record of attack analysis than the classical algorithms.

We recommend hybrid groups over a pure ML-KEM group, because a pure group depends on ML-KEM alone.
Use a pure ML-KEM group only when a policy such as CNSA 2.0 requires it.

### Group list syntax

`ssl_curves`, `proxy_ssl_curves`, and the raw Nginx group settings accept the OpenSSL 3.5 group list syntax:

<!--vale off-->
{% table %}
columns:
  - title: Syntax
    key: syntax
  - title: Meaning
    key: meaning
  - title: Example
    key: example
rows:
  - syntax: "`:`"
    meaning: Separates groups.
    example: "`X25519MLKEM768:X25519`"
  - syntax: "`/`"
    meaning: Separates tuples. OpenSSL takes a group from the first tuple that has a group the client supports, even when the client sent a key share only for a later group. Don't put a space next to `/`.
    example: "`MLKEM1024/X25519MLKEM768:X25519`"
  - syntax: "`*` prefix"
    meaning: Send a key share for this group. This applies to upstream connections, where {{site.base_gateway}} is the client.
    example: "`*MLKEM1024:X25519`"
  - syntax: "`?` prefix"
    meaning: Ignore the group if OpenSSL doesn't know it.
    example: "`?MLKEM1024`"
  - syntax: "`-` prefix"
    meaning: Remove the group.
    example: "`-X25519`"
{% endtable %}
<!--vale on-->

{{site.base_gateway}} checks each group name at start and refuses to start on a name that OpenSSL doesn't know.
Write group names as `openssl list -tls-groups` prints them.

### Choose the key exchange groups for client connections

The following {{site.base_gateway}} parameters control key exchange.
Set them in `kong.conf` or as environment variables on each node.
In a hybrid deployment, set them on the data planes that terminate TLS.

<!--vale off-->
{% kong_config_table %}
config:
  - name: ssl_cipher_suite
  - name: ssl_curves
  - name: proxy_ssl_curves
{% endkong_config_table %}
<!--vale on-->

{:.info}
> **Note**: `ssl_curves` and the CNSA 2.0 presets apply to the proxy listeners only: the HTTP proxy listener and the stream TLS listener.
> The other listeners use the OpenSSL default groups, or `nginx_http_ssl_ecdh_curve` and per-listener settings such as `nginx_admin_ssl_ecdh_curve`.

Choose how {{site.base_gateway}} sets the key exchange groups for client connections:

<!--vale off-->
{% table %}
columns:
  - title: Approach
    key: approach
  - title: Settings
    key: settings
  - title: TLS versions on the proxy listeners
    key: versions
  - title: Use when
    key: use
rows:
  - approach: Hybrid groups with a classical fallback
    settings: |
      * `ssl_curves = X25519MLKEM768:SecP256r1MLKEM768:X25519:P-256`
    versions: From the suite. TLS 1.2 clients can still connect.
    use: You start a rollout. This is the recommended start for most deployments.
  - approach: Post-quantum only
    settings: |
      * `ssl_curves = X25519MLKEM768:SecP256r1MLKEM768:MLKEM1024`
    versions: TLS 1.3 only.
    use: Every client supports a post-quantum group, and you want to refuse the others.
  - approach: CNSA 2.0 transition mode
    settings: |
      * `ssl_cipher_suite = cnsa2-transitional`
    versions: TLS 1.2 and TLS 1.3.
    use: You prepare for CNSA 2.0 and must still serve peers without it.
  - approach: CNSA 2.0 strict mode
    settings: |
      * `ssl_cipher_suite = cnsa2`
    versions: TLS 1.3 only.
    use: Every client and upstream service meets CNSA 2.0.
  - approach: Standard suite without a group list
    settings: |
      * `ssl_cipher_suite = intermediate`
    versions: From the suite.
    use: You don't need to control the groups and accept the OpenSSL default list.
{% endtable %}
<!--vale on-->

OpenSSL selects the first group in the list that the client also supports, so the order of the list matters.
Put every post-quantum group that your clients send first.
A client whose first key share isn't in the list costs one more round trip (HelloRetryRequest).

When you leave `ssl_curves` unset, the proxy listeners use `nginx_http_ssl_ecdh_curve`, or the OpenSSL default list.
OpenSSL 3.5 puts `X25519MLKEM768` first in its default list.
An OpenSSL configuration file can change that default.
Set `ssl_curves` when you need a fixed list.

### Post-quantum mode

For each direction, the group list that reaches OpenSSL decides who can connect.
{{site.base_gateway}} reports the result as the direction's post-quantum mode:

<!--vale off-->
{% table %}
columns:
  - title: The group list holds
    key: list
  - title: Who can connect
    key: who
  - title: Mode
    key: mode
rows:
  - list: A classical group (the `ffdhe*` groups included), or nothing sets a list.
    who: Every peer. A peer without post-quantum support uses a classical group.
    mode: "`classical_allowed`"
  - list: "Post-quantum groups only, at least one of them hybrid. For example, `X25519MLKEM768` alone, or hybrid and pure ML-KEM groups."
    who: A peer that supports a post-quantum group of the list.
    mode: "`pq_only`"
  - list: Pure ML-KEM groups only.
    who: A peer that supports a pure ML-KEM group of the list.
    mode: "`pure_mlkem_only`"
{% endtable %}
<!--vale on-->

You can't set the mode directly. {{site.base_gateway}} reports it.
`/pqc-status` shows it as `client_pqc_mode` and `upstream_pqc_mode`.

If the effective group list holds a group that {{site.base_gateway}} doesn't recognize, {{site.base_gateway}} counts it as classical and logs a `warn` entry at start that names the group.

### Require post-quantum for client connections

By default, a client without post-quantum support falls back to a classical group.
To reject such a client, remove the classical groups from `ssl_curves`:

```
ssl_curves = X25519MLKEM768:SecP256r1MLKEM768:MLKEM1024
```

For a client connection in the `pq_only` or `pure_mlkem_only` mode, {{site.base_gateway}} does the following:
* It allows only TLS 1.3 on the proxy listeners. The other listeners keep `ssl_protocols`.
* It rejects the TLS handshake of a client that doesn't offer TLS 1.3 and a post-quantum group of the list. In the `pure_mlkem_only` mode, the client must offer a pure ML-KEM group of the list.
* It refuses to start when `nginx_proxy_ssl_protocols` or `nginx_sproxy_ssl_protocols` allows another TLS version.

{:.warning}
> **Rejecting clients stops their traffic.**
> Remove the classical groups only after you confirm that all of your clients support post-quantum TLS.
> Collect the [`curve` log field](#log-fields) over a representative period, and change the list only when every session negotiates a post-quantum group.

A rejected client sees a TLS-level error.
For example, `openssl s_client` reports `tlsv1 alert internal error`.
The reason appears only in the gateway log, as a `notice` entry that names the cause, the group list, and the client address.
For example:

```
rejecting TLS handshake: the client offers no post-quantum group, and the proxy group list (X25519MLKEM768:SecP256r1MLKEM768:MLKEM1024) allows post-quantum groups only
```
{:.no-copy-code}

{{site.base_gateway}} stops the handshake before a request exists, so a rejected connection doesn't appear in the access log.
To investigate a client that can't connect, read the `error.log` file.

### Choose the key exchange groups for upstream connections

The [`proxy_ssl_curves`](/gateway/configuration/#proxy-ssl-curves) parameter sets the groups that {{site.base_gateway}} offers to upstream services:

```
proxy_ssl_curves = X25519MLKEM768:SecP256r1MLKEM768:X25519:P-256
```

The parameter applies to connections from {{site.base_gateway}} to upstream services over HTTPS, gRPCS, and stream TLS.
It doesn't apply to plaintext upstreams, to stream `tls_passthrough` routes, or to other outbound connections, such as database, Redis, vault, or plugin connections.

The `ssl_curves` parameter doesn't affect upstream connections, and `proxy_ssl_curves` doesn't affect client connections.

If an upstream doesn't support a post-quantum group of the list, the handshake uses a classical group of the list and the request completes.
A `proxy_ssl_curves` list without a classical group allows only TLS 1.3 to upstream services, and an upstream without a group of the list fails the handshake.
The client then gets HTTP 502, or {{site.base_gateway}} closes a stream connection.

Clients adopt post-quantum TLS faster than backend services do, so most operators enable client connections first.
Enable upstream connections when your backends support it.

### Conflicting settings

Use only one setting to decide the key exchange groups for a connection on a proxy listener.
{{site.base_gateway}} refuses to start or reload when two settings set different groups for the same connection, instead of silently choosing one.

{{site.base_gateway}} rejects the following combinations:
* `ssl_curves` or `proxy_ssl_curves` and a raw Nginx setting that sets a different list for the same connection, such as `nginx_proxy_ssl_ecdh_curve` or a `Groups` command in `nginx_http_proxy_ssl_conf_command`.
* `ssl_curves` and a `Groups` or `Curves` command in `nginx_http_ssl_conf_command` or `nginx_stream_ssl_conf_command` that sets a different list.
  Under `cnsa2-transitional`, {{site.base_gateway}} doesn't refuse such a command. The command doesn't apply to the proxy listeners, and {{site.base_gateway}} logs a warning.
* Without `ssl_curves`, an `ssl_ecdh_curve` setting and a `Groups` or `Curves` conf command that both set the groups of the proxy listeners with different lists.
  For example, `nginx_proxy_ssl_ecdh_curve = X25519MLKEM768` and `nginx_http_ssl_conf_command = Groups X25519`.
  The conf command always takes precedence over `ssl_ecdh_curve`, so the other list would never apply.
  The error names both settings.
* A raw group setting with the value `auto` that overrides `ssl_curves`.
* `proxy_ssl_curves` and an upstream conf command on a nested Nginx block, such as `nginx_location_proxy_ssl_conf_command`, which would drop the group list.
* `ssl_cipher_suite = cnsa2-transitional` and any upstream conf command on a nested Nginx block, which would drop the upstream settings of the preset.
* A group list without a classical group and a raw protocol setting of the proxy listeners or the upstream that allows TLS 1.2.
* A post-quantum group in the client group list and protocols of the proxy listeners without `TLSv1.3`.
* `ssl_cipher_suite = cnsa2` and any setting that changes the preset. See [CNSA 2.0 strict mode](#cnsa-2-0-strict-mode).

{{site.base_gateway}} accepts a raw setting that repeats the same value, written the same way, as the Kong setting.
Two spellings of the same groups, such as `MLKEM1024` and `*MLKEM1024`, conflict.
`nginx_http_ssl_ecdh_curve` doesn't conflict with `ssl_curves`, because `ssl_curves` overrides it on the proxy listeners.

The `modern`, `intermediate`, `old`, and `fips` suites set the TLS protocols of every listener except Kong Manager and Dev Portal, which have their own `*_ssl_protocols` settings.
They override a raw `nginx_http_ssl_protocols` or `nginx_stream_ssl_protocols` setting, and {{site.base_gateway}} logs a warning.
To use the raw setting, set `ssl_cipher_suite = custom`.

## CNSA 2.0 presets

CNSA 2.0 is the NSA's Commercial National Security Algorithm Suite 2.0.
{{site.base_gateway}} provides two presets that follow the CNSA 2.0 TLS profile.
Both apply to client connections on the proxy listeners and to upstream connections.

### CNSA 2.0 transition mode

`ssl_cipher_suite = cnsa2-transitional` prefers the CNSA 2.0 algorithms.
A peer without them gets the settings of `intermediate`, so common clients and backends still connect.
Such a connection isn't CNSA 2.0 compliant.

<!--vale off-->
{% table %}
columns:
  - title: Setting
    key: setting
  - title: Client connections
    key: client
  - title: Upstream connections
    key: upstream
rows:
  - setting: TLS versions
    client: TLS 1.2 and TLS 1.3 on the proxy listeners.
    upstream: No change.
  - setting: Groups
    client: "`MLKEM1024` and `SecP384r1MLKEM1024` first, then a fixed list equal to the OpenSSL 3.5 default groups. An OpenSSL configuration file doesn't change this list."
    upstream: "The same groups. {{site.base_gateway}} sends key shares for `MLKEM1024`, `X25519MLKEM768`, and `X25519`."
  - setting: Cipher suites
    client: "The cipher suites of `intermediate`, with AES-256 first. {{site.base_gateway}} prefers its own order."
    upstream: The same list.
  - setting: Signature algorithms
    client: "The OpenSSL default list with `mldsa87` first, without the SHA-1 schemes."
    upstream: The same list.
  - setting: DH parameters
    client: "`ffdhe2048`, as with `intermediate`. This also applies to the other listeners."
    upstream: "-"
  - setting: Certificates
    client: Any key. The preset doesn't check the certificate key.
    upstream: Any key.
{% endtable %}
<!--vale on-->

When you use this preset:
* A client that supports `MLKEM1024` or `SecP384r1MLKEM1024` gets it. If the client didn't send a key share for it, {{site.base_gateway}} asks for one with a HelloRetryRequest.
* A current browser gets `X25519MLKEM768` without a HelloRetryRequest.
* A client that offers AES-256 gets AES-256.
* A client that supports ML-DSA-87 gets the ML-DSA-87 certificate, if you configure one.
* A TLS 1.2 client connects with a classical key exchange.

Both directions report the `classical_allowed` mode.

`ssl_curves` and `proxy_ssl_curves` replace only the preset's group list.
The preset keeps its other settings.
For example, to refuse every client without ML-KEM-1024:

```
ssl_cipher_suite = cnsa2-transitional
ssl_curves = MLKEM1024/SecP384r1MLKEM1024
```

A client group list without a classical group limits the proxy listeners to TLS 1.3, even with this preset.

Serve a classical certificate next to the ML-DSA-87 certificate for TLS 1.2 clients and for clients that can't verify ML-DSA-87.
See [Certificates for client connections](#certificates-for-client-connections).

### CNSA 2.0 strict mode

`ssl_cipher_suite = cnsa2` follows the strict mode of the CNSA 2.0 TLS profile.
Any part of the handshake that doesn't meet CNSA 2.0 makes the session fail, in both directions:

<!--vale off-->
{% table %}
columns:
  - title: Setting
    key: setting
  - title: Value
    key: value
rows:
  - setting: TLS versions
    value: TLS 1.3 only, on the proxy listeners and to upstream services.
  - setting: Groups
    value: "`MLKEM1024` only. Both directions report the `pure_mlkem_only` mode."
  - setting: Cipher suites
    value: "`TLS_AES_256_GCM_SHA384` only."
  - setting: Signature algorithms
    value: "`mldsa87` only, for the server certificate and for client certificates."
  - setting: Certificate chains
    value: OpenSSL security level 5, which rejects a chain with a key or signature below 256-bit strength, such as an ECDSA P-384 intermediate.
  - setting: Certificates
    value: ML-DSA-87 only. See [Certificate checks under CNSA 2.0 strict mode](#certificate-checks-under-cnsa-2-0-strict-mode).
  - setting: DH parameters
    value: "`ffdhe3072`. The proxy listeners allow only TLS 1.3, so this applies to the other listeners."
{% endtable %}
<!--vale on-->

When `ssl_cipher_suite` is `cnsa2`, {{site.base_gateway}} refuses to start in the following cases:
* `ssl_curves` or `proxy_ssl_curves` names other groups than `MLKEM1024`. A spelling with an OpenSSL prefix, such as `*MLKEM1024`, is accepted.
* A raw `nginx_proxy_*` or `nginx_sproxy_*` setting for `ssl_protocols`, `ssl_prefer_server_ciphers`, or `ssl_ecdh_curve` disagrees with the preset.
* A raw conf command of the proxy listeners or of the upstream sets `Ciphersuites`, `SignatureAlgorithms`, `ClientSignatureAlgorithms`, or `CipherString` to another value.
* An upstream conf command is set on a nested Nginx block, such as `nginx_location_proxy_ssl_conf_command`.
* `nginx_http_ssl_conf_command` or `nginx_stream_ssl_conf_command` is set. To set a conf command for another listener, use a per-listener setting such as `nginx_admin_ssl_conf_command`.
* `ssl_verify_client` of the proxy listeners is `optional` or `optional_no_ca`. See [Mutual TLS](#mutual-tls).
* `ssl_cert` isn't set while a TLS proxy or stream listener exists, or `ssl_cert` or `client_ssl_cert` isn't an ML-DSA-87 certificate.

`ssl_protocols` doesn't conflict with `cnsa2`, because it applies to the other listeners only.

For a CNSA 2.0 deployment, your PKI must issue ML-DSA-87 certificates only, for the root, the intermediates, and the leaves.
Security level 5 also accepts ECDSA P-521 and RSA-15360 intermediates, because both reach 256-bit strength.
{{site.base_gateway}} doesn't detect an ML-DSA-87 root that signs a P-521 intermediate, so your CA must not issue such a chain.

To also reject an upstream certificate from an untrusted root, set `tls_verify = true` and `ca_certificates` on the Gateway Service.

## Mutual TLS

To authenticate clients on the proxy listeners with a client certificate, add the following to `kong.conf`:

```
nginx_proxy_ssl_verify_client = on
nginx_proxy_ssl_client_certificate = /etc/kong/certs/ca.crt
```

For the stream listener, use `nginx_sproxy_ssl_verify_client` and `nginx_sproxy_ssl_client_certificate`.

Under `cnsa2`, a client certificate that fails the check aborts the handshake with a TLS alert, as the CNSA 2.0 profile requires:

<!--vale off-->
{% table %}
columns:
  - title: "`ssl_verify_client`"
    key: value
  - title: No certificate
    key: none
  - title: Failed check
    key: failed
  - title: Valid ML-DSA-87 certificate
    key: valid
rows:
  - value: "`on`"
    none: TLS alert
    failed: TLS alert
    valid: Connects
  - value: "`optional`, `optional_no_ca`"
    none: "{{site.base_gateway}} refuses to start."
    failed: "-"
    valid: "-"
{% endtable %}
<!--vale on-->

* Use `on` to require a client certificate, or `off` for no client authentication.
* The certificate request lists `mldsa87` only. A client certificate with another key, such as ECDSA P-521, gets a TLS alert, even if an ML-DSA-87 root signed it.
* The client sees a TLS alert, not an HTTP error. The reason appears in `error.log` only.

When `ssl_cipher_suite` isn't `cnsa2`, a client certificate that fails the check gets HTTP 400 after the handshake.
This includes `cnsa2-transitional`.

When a client certificate failure aborts the handshake, such as under `cnsa2`, {{site.base_gateway}} logs it at `notice` level with a reason such as `peer did not return a certificate` or `certificate verify failed`.

The [Mutual TLS Authentication plugin](/plugins/mtls-auth/) checks the client certificate after the handshake, so it doesn't meet CNSA 2.0 strictly.
A failed check gives HTTP 401, and the plugin's chain check doesn't apply security level 5.
Under `cnsa2`, use `nginx_proxy_ssl_verify_client` instead.
Don't use the plugin on an SNI that also uses `ssl_verify_client` under `cnsa2`.

## Post-quantum certificates

Certificates use ML-DSA (FIPS 204) signatures, which are independent of the key exchange group.

### Certificates for client connections

{{site.base_gateway}} can serve a classical certificate and an ML-DSA certificate on the same IP address and port.
OpenSSL selects one of them from the signature algorithms that the client announces:

<!--vale off-->
{% table %}
columns:
  - title: Client
    key: client
  - title: Certificate it receives
    key: cert
rows:
  - client: Announces ML-DSA support.
    cert: The ML-DSA certificate.
  - client: Supports classical signature algorithms only, or uses TLS 1.2.
    cert: The classical certificate.
{% endtable %}
<!--vale on-->

Both kinds of client verify the certificate they receive, so you don't have to change a client during the rollout.

To serve both certificates for the proxy listeners, list both in [`ssl_cert`](/gateway/configuration/#ssl-cert) and [`ssl_cert_key`](/gateway/configuration/#ssl-cert-key):

```ini
ssl_cert = /path/api-ec.crt, /path/api-mldsa.crt
ssl_cert_key = /path/api-ec.key, /path/api-mldsa.key
```

The [Certificate](/gateway/entities/certificate/) entity also accepts an ML-DSA key pair.
Set the ML-DSA certificate in `cert` and `key` and the classical one in `cert_alt` and `key_alt`, or the other way around.
The two certificates must use different key types.

An ML-DSA certificate needs TLS 1.3, and a client that can't verify ML-DSA can't use an ML-DSA-only certificate.
When this happens, {{site.base_gateway}} logs a `notice` entry with the host name, the certificate, the cause, and the fix.
To serve every client, add a classical certificate next to the ML-DSA certificate.

An ML-DSA certificate and key are much larger than classical ones, so the handshake sends more data.

### Certificates for upstream connections

The [CA Certificate](/gateway/entities/ca-certificate/) entity accepts an ML-DSA trust anchor, so {{site.base_gateway}} can verify an upstream service that presents an ML-DSA certificate.
Refer to it in the `ca_certificates` of the Gateway Service, and set `tls_verify = true`.

`client_ssl_cert` and the `client_certificate` of a Gateway Service can hold an ML-DSA certificate, so {{site.base_gateway}} can authenticate to an upstream service with ML-DSA.

### Certificate checks under CNSA 2.0 strict mode

When `ssl_cipher_suite` is `cnsa2`, {{site.base_gateway}} allows ML-DSA-87 certificates only.
It rejects any other certificate wherever it can tell that the preset applies, and the error names the key, such as `id-ecPublicKey (prime256v1)`:

<!--vale off-->
{% table %}
columns:
  - title: Where
    key: where
  - title: What {{site.base_gateway}} does
    key: does
rows:
  - where: "`ssl_cert` and `client_ssl_cert` at start"
    does: |
      Refuses to start.
      When a TLS proxy or stream listener exists, `ssl_cert` is required, because the default certificates that {{site.base_gateway}} generates aren't ML-DSA-87.
  - where: DB-less mode, declarative configuration file at start
    does: Refuses to start and names the entity.
  - where: DB-less mode, `POST /config`
    does: Rejects the configuration, names the entity, and returns HTTP 400.
  - where: Traditional mode, Admin API write of a Certificate (`cert` or `cert_alt`)
    does: Returns HTTP 400.
  - where: Traditional mode, a Gateway Service write that sets `client_certificate`
    does: Returns HTTP 400 if the referred Certificate isn't allowed.
  - where: Hybrid mode, control plane write
    does: Accepts the write, because one configuration can reach data planes with different settings.
  - where: Hybrid mode, data plane sync
    does: |
      Rejects the whole configuration, logs the certificate at `error` level, and keeps the current configuration.
      After you remove or replace the certificate on the control plane, the data plane applies the next configuration.
{% endtable %}
<!--vale on-->

The following aren't checked:
* CA Certificate entities. The PKI is responsible for trust anchors, and security level 5 applies to the chain at the handshake.
* A certificate behind a vault reference. It fails at the handshake if it isn't allowed. Store only ML-DSA-87 certificates behind a vault reference.
* The Certificate rows that a database already holds when a node changes to `cnsa2`. They're checked when they're written.

`cnsa2-transitional` doesn't check the certificate key.

When the certificate rules of a data plane change, the data plane drops its cached configuration at the next start and gets the full configuration from the control plane.
The data plane has no configuration until it connects to the control plane.
A DB-less node without a control plane drops a cached configuration that holds a certificate that the rules don't allow, and starts with an empty configuration.

## Observe post-quantum TLS

{{site.base_gateway}} reports post-quantum TLS through a status endpoint that shows what a node offers, and log fields that show what each session negotiated.

{:.info}
> **Note**: The `/pqc-status` endpoint shows what a node offers, and the log fields show what each session negotiated. The two sources can differ.
> For example, `/pqc-status` can report `upstream.key_exchange: post-quantum` while `upstream_tls.curve` is `X25519`, because the upstream doesn't support a post-quantum group.
> Base any compliance statements on the log records.

At start, {{site.base_gateway}} also logs the group list and the post-quantum mode of each direction at `notice` level.

### Check the state of a node

The `/pqc-status` endpoint of the [Admin API](/api/gateway/admin-ee/) reports the post-quantum state of a node.
A data plane in hybrid mode doesn't run an Admin API. To check data planes, see [Check all data planes in hybrid mode](#check-all-data-planes-in-hybrid-mode).
When RBAC is on, the caller needs a role with read access to `/pqc-status`.

```sh
curl -s http://localhost:8001/pqc-status | jq
```

The following response is from a node with `ssl_curves = X25519MLKEM768:SecP256r1MLKEM768:X25519:P-256` and no `proxy_ssl_curves`:

```json
{
  "available": true,
  "reason": null,
  "openssl_version": "OpenSSL 3.5.9 29 Sep 2026",
  "client_pqc_mode": "classical_allowed",
  "client_pqc_mode_source": "ssl_curves",
  "upstream_pqc_mode": "classical_allowed",
  "upstream_pqc_mode_source": "openssl-default",
  "ssl_cipher_suite": "intermediate",
  "ssl_ciphers": "ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384:DHE-RSA-CHACHA20-POLY1305",
  "http": {
    "protocols": "TLSv1.2 TLSv1.3",
    "protocols_source": "ssl_protocols",
    "client": {
      "curves": "X25519MLKEM768:SecP256r1MLKEM768:X25519:P-256",
      "source": "ssl_curves",
      "key_exchange": "post-quantum",
      "mode": "classical_allowed"
    },
    "upstream": {
      "curves": null,
      "source": "openssl-default",
      "key_exchange": "openssl-default",
      "mode": "classical_allowed"
    }
  },
  "stream": {
    "protocols": "TLSv1.2 TLSv1.3",
    "protocols_source": "ssl_protocols",
    "client": {
      "curves": "X25519MLKEM768:SecP256r1MLKEM768:X25519:P-256",
      "source": "ssl_curves",
      "key_exchange": "post-quantum",
      "mode": "classical_allowed"
    },
    "upstream": {
      "curves": null,
      "source": "openssl-default",
      "key_exchange": "openssl-default",
      "mode": "classical_allowed"
    }
  }
}
```
{:.no-copy-code}

The endpoint reports the HTTP and stream subsystems separately.
A field without a value is `null`.

<!--vale off-->
{% table %}
columns:
  - title: Field
    key: field
  - title: Meaning
    key: meaning
rows:
  - field: "`available`, `reason`"
    meaning: Whether the node can do post-quantum TLS, and the cause when it can't.
  - field: "`client_pqc_mode`, `upstream_pqc_mode`"
    meaning: The [post-quantum mode](#post-quantum-mode) of client connections and upstream connections in the HTTP subsystem. The `stream` object has its own `mode` fields.
  - field: "`client_pqc_mode_source`, `upstream_pqc_mode_source`"
    meaning: The setting that gives the group list, such as `ssl_curves`, `proxy_ssl_curves`, `ssl_cipher_suite cnsa2`, the name of a raw Nginx setting, or `openssl-default`.
  - field: "`ssl_cipher_suite`, `ssl_ciphers`"
    meaning: The suite, and the TLS 1.2 cipher list in effect. Under `cnsa2` and `cnsa2-transitional`, `ssl_ciphers` is `null`.
  - field: "`protocols`, `protocols_source`"
    meaning: The TLS versions of the proxy listeners, and the setting that they come from.
  - field: "`curves`"
    meaning: The group list that reaches OpenSSL. Without a {{site.base_gateway}} setting, it's the default group list of the OpenSSL configuration file. It's `null` when that file doesn't set a list.
  - field: "`source`"
    meaning: The setting that the list comes from.
  - field: "`key_exchange`"
    meaning: |
      Whether the direction can use a post-quantum group:
      * `post-quantum`: The list contains a post-quantum group, and the direction allows TLS 1.3.
      * `classical`: The list doesn't contain a post-quantum group, or the direction doesn't allow TLS 1.3.
      * `openssl-default`: No setting and no OpenSSL configuration file defines a list.
      * `unavailable`: The node can't do post-quantum TLS.
  - field: "`mode`"
    meaning: The direction's post-quantum mode.
{% endtable %}
<!--vale on-->

### Check all data planes in hybrid mode

Set the post-quantum settings on each data plane, in `kong.conf` or as environment variables.
To check every data plane, query the `/clustering/data-planes` endpoint on the control plane:

```sh
curl -s http://localhost:8001/clustering/data-planes | jq '.data[] | {hostname, version, pqc_status}'
```

The `pqc_status` of each data plane is a reduced copy of its report:
* It keeps `available`, `reason`, `openssl_version`, the two modes and their sources, `ssl_cipher_suite`, `ssl_ciphers`, and for each subsystem `protocols`, `protocols_source`, and the `curves`, `source`, and `key_exchange` of each direction.
* It doesn't keep the `mode` of each direction.

The data plane sends its report when it connects, so `pqc_status` is a snapshot from its last connection.

### Log fields

{{site.base_gateway}} adds the following fields to the log record of every logging plugin, such as [File Log](/plugins/file-log/), [HTTP Log](/plugins/http-log/), and [Kafka Log](/plugins/kafka-log/):

<!--vale off-->
{% table %}
columns:
  - title: Field
    key: field
  - title: Subsystem
    key: subsystem
  - title: Meaning
    key: meaning
rows:
  - field: "`request.tls.curve`"
    subsystem: HTTP
    meaning: The group that the client handshake negotiated.
  - field: "`request.tls.signature_algorithm`"
    subsystem: HTTP
    meaning: The type of the handshake signature of the client connection, such as `id-ml-dsa-65`. For an RSA certificate under TLS 1.3, it's `RSASSA-PSS`.
  - field: "`session.tls.curve`"
    subsystem: Stream
    meaning: The group that the client handshake negotiated.
  - field: "`session.tls.signature_algorithm`"
    subsystem: Stream
    meaning: The type of the handshake signature of the client connection.
  - field: "`upstream_tls.curve`"
    subsystem: HTTP
    meaning: The group that the upstream handshake negotiated.
{% endtable %}
<!--vale on-->

The following log record is from a client that negotiated a post-quantum group and received an ML-DSA certificate, while the upstream handshake used a classical group:

```json
{
  "request": {
    "tls": {
      "version": "TLSv1.3",
      "cipher": "TLS_AES_256_GCM_SHA384",
      "curve": "X25519MLKEM768",
      "signature_algorithm": "id-ml-dsa-65"
    }
  },
  "upstream_tls": { "curve": "X25519" }
}
```
{:.no-copy-code}

Keep the following points in mind when you filter logs:
* A field without a value is absent from the record. For example, `curve` is absent when the handshake didn't negotiate a group, such as a TLS 1.2 RSA key exchange.
* The `signature_algorithm` field holds the OID short name of the handshake signature type, such as `id-ml-dsa-65`, `id-ecPublicKey`, or `RSASSA-PSS`, without a digest algorithm.
  A filter for a TLS signature scheme name such as `mldsa65` matches nothing.

## FIPS mode

The {{site.base_gateway}} 3.17 FIPS build ships the OpenSSL FIPS provider 3.5.9, which includes ML-KEM, ML-DSA, and SLH-DSA.
FIPS mode ([`fips = on`](/gateway/configuration/#fips)) supports the same post-quantum TLS as a non-FIPS build.

In FIPS mode, the following rules apply:
* `ssl_cipher_suite = cnsa2` and `ssl_cipher_suite = cnsa2-transitional` stay as set. {{site.base_gateway}} replaces every other suite with `fips`.
* Unless `ssl_curves`, `proxy_ssl_curves`, or a raw group setting sets the groups, the `fips` suite offers `*X25519MLKEM768:SecP256r1MLKEM768:SecP384r1MLKEM1024/*P-256:P-384` on the proxy listeners and to upstream services.
  The other TLS listeners use the same list.
* `cnsa2-transitional` offers `MLKEM1024:SecP384r1MLKEM1024/*X25519MLKEM768:SecP256r1MLKEM768/*P-256:P-384` to clients and `*MLKEM1024:SecP384r1MLKEM1024:*X25519MLKEM768:SecP256r1MLKEM768/*P-256:P-384` to upstream services.
  It leaves out the ChaCha20 cipher suites and the DSA signature schemes, which FIPS mode can't use.
* `X25519` and `X448` aren't available. {{site.base_gateway}} reports either one as a group that OpenSSL doesn't know.
  For example, use `X25519MLKEM768:P-256` instead of `X25519MLKEM768:X25519:P-256`.
* FIPS mode adds no certificate checks of its own. ML-DSA certificates work as they do in a non-FIPS build.

A raw group setting, or a proxy block without TLS 1.3, replaces the default list of the `fips` suite in that subsystem.
A FIPS configuration from {{site.base_gateway}} 3.16 with such a setting starts as before, and a `notice` line in the startup log names the setting.

On a FIPS build with `fips = off`, {{site.base_gateway}} doesn't load the FIPS provider.
The TLS connections that don't have a group list of their own offer the post-quantum groups of the FIPS build's OpenSSL configuration first, instead of only P-256 and P-384.
This includes the other listeners, the connections that {{site.base_gateway}} opens from Lua, and upstreams without a group list.
A group list that you set yourself, for example in an `OPENSSL_CONF` file, stays as it is.

## Roll out post-quantum TLS

The following order lets you adopt post-quantum TLS without stopping the traffic of any client until the last step:

1. Observe first.
   Learn which clients connect to your gateway, and don't change the configuration.
1. Enable hybrid key exchange for client connections with `ssl_curves = X25519MLKEM768:SecP256r1MLKEM768:X25519:P-256`.
   Clients without support negotiate a classical group, so nothing breaks.
1. Measure.
   Count the share of post-quantum groups in `request.tls.curve` over time.
1. Add an ML-DSA certificate alongside the classical one.
   Each client selects the certificate that it can verify.
1. Enable hybrid key exchange for upstream connections with `proxy_ssl_curves`.
   An upstream without support uses a classical group, so nothing breaks.
1. Consider removing the classical groups from `ssl_curves` last, only when the `curve` log field shows that post-quantum groups account for all sessions.
   Prepare a rollback plan.

You can revert every step at any time.
Only the last step stops the traffic of a client that doesn't support post-quantum TLS.

### Client support

A client negotiates a post-quantum group only when its own TLS library supports one.
The following clients support `X25519MLKEM768`:

<!--vale off-->
{% table %}
columns:
  - title: Client
    key: client
  - title: Requirement
    key: requirement
rows:
  - client: OpenSSL and curl
    requirement: OpenSSL 3.5.0 or later. Run `curl --version` to check which OpenSSL version curl uses.
  - client: Go
    requirement: Go 1.24 or later. Go enables the group by default.
  - client: Chrome and Edge
    requirement: Version 131 or later. The browsers enable the group by default.
  - client: Firefox
    requirement: Version 132 or later. Firefox enables the group by default.
{% endtable %}
<!--vale on-->

To confirm that a client negotiates a post-quantum group, run `openssl s_client` against the gateway:

```sh
echo | openssl s_client -brief -connect api.example.com:8443 -tls1_3 \
  -groups X25519MLKEM768:X25519:P-256 2>&1 \
  | grep -E "Negotiated TLS1.3 group|Peer Temp Key|Signature type"
```

A session that negotiated a post-quantum group reports `Negotiated TLS1.3 group: X25519MLKEM768`.
A session that fell back to a classical group reports the group on a `Peer Temp Key` line instead.

gRPC and the stream subsystem use the same settings.
Whether a gRPC client negotiates a post-quantum group depends on its TLS library.

## Upgrade notes

A configuration that doesn't set a post-quantum group list behaves as before.
The following cases change from {{site.base_gateway}} 3.16:

* **`ssl_curves` applies to the proxy listeners only.**
  Before, it applied to every HTTP listener, including the Admin API.
  To set the groups of the other listeners, use `nginx_http_ssl_ecdh_curve` or a per-listener setting such as `nginx_admin_ssl_ecdh_curve`.
* **A raw group setting without a classical group is stricter.**
  For example, `nginx_proxy_ssl_ecdh_curve = X25519MLKEM768` or `nginx_http_proxy_ssl_conf_command = Groups X25519MLKEM768`.
  {{site.base_gateway}} now allows only TLS 1.3 for that direction and rejects a client without a post-quantum group.
  A TLS 1.2 peer that connected before now fails: a TLS 1.2 client is refused, and a TLS 1.2 backend gives HTTP 502.
  When a raw protocol setting of the proxy listeners or the upstream also allows TLS 1.2, {{site.base_gateway}} refuses to start.
  To keep TLS 1.2 peers, add classical groups to the same list. To keep post-quantum only, remove the raw protocol setting.
* **A post-quantum group without TLS 1.3 prevents startup.**
  A raw group setting that holds a post-quantum group, on a proxy listener whose protocols don't allow TLS 1.3, makes {{site.base_gateway}} refuse to start.
* **An `ssl_ecdh_curve` setting that a conf command hides prevents startup.**
  Without `ssl_curves`, an `ssl_ecdh_curve` setting and a `Groups` or `Curves` conf command that set the groups of the proxy listeners with different lists make {{site.base_gateway}} refuse to start.
  The conf command took precedence before too, so the `ssl_ecdh_curve` list never applied. Keep only one of the two settings.
* **Client certificate errors that abort the handshake are logged at `notice`.**
  When a client certificate failure (no certificate, or a failed check) aborts the handshake, such as under `cnsa2`, it's logged at `notice` instead of `crit`.
  An alert on `[crit]` entries no longer fires for these errors.

If you used a {{site.base_gateway}} 3.17 preview build, note the following changes:
* `ssl_cipher_suite = pqc` was renamed to `cnsa2-transitional`.
  {{site.base_gateway}} refuses to start with `ssl_cipher_suite pqc is now called cnsa2-transitional`.
  `cnsa2-transitional` also allows TLS 1.2 on the proxy listeners, and its group list doesn't include `SecP256r1MLKEM768`. Set `ssl_curves` if you need that group.
* `ssl_require_pqc` and `proxy_ssl_require_pqc` were removed, and {{site.base_gateway}} refuses to start when they're set.
  To refuse peers without post-quantum support, set a group list without a classical group in `ssl_curves` or `proxy_ssl_curves`.

## Limitations

Post-quantum TLS in {{site.base_gateway}} has the following limitations:
* The post-quantum settings don't apply to the Admin API, Kong Manager, Dev Portal, Status API, Debug API, and cluster listeners. Set these listeners with per-listener settings if necessary.
* Connections from {{site.base_gateway}} to the database, Redis, vaults, and plugin endpoints, and the connection between data planes and the control plane, use the OpenSSL default groups.
* Plaintext upstreams and stream `tls_passthrough` routes don't use TLS from {{site.base_gateway}}, so they don't use post-quantum key exchange.
* The `ai-mcp-proxy` plugin connects to an internal TLS listener that follows the proxy settings. With pure ML-KEM groups only, including `cnsa2`, it can't connect over TLS. On a FIPS build with `fips = off`, it can't connect to any list without a classical group.
* SLH-DSA certificates aren't supported for serving. Certificates support ML-DSA only.
* `upstream_tls.curve` is available for HTTP only.
* Under `cnsa2`, {{site.base_gateway}} compares a conf command only with the commands that the preset sets (`Ciphersuites`, `SignatureAlgorithms`, `ClientSignatureAlgorithms`, and `CipherString`). Another command, such as `VerifyMode` or `Options`, can change the TLS settings of the profile, and `/pqc-status` doesn't show it.
* A handshake that fails inside OpenSSL, such as when no common group exists, doesn't produce a structured {{site.base_gateway}} log field. The Nginx `error.log` file is the source for those failures.
