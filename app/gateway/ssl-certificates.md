---
title: "Using SSL certificates in {{site.base_gateway}}"
description: How to define SSL Certificates and where you can use them.
content_type: reference
layout: reference
products:
   - gateway
breadcrumbs:
  - /gateway/
tags:
  - certificates

works_on:
   - on-prem
   - konnect

related_resources:
  - text: Certificate entity
    url: /gateway/entities/certificate/
  - text: CA Certificate entity
    url: /gateway/entities/certificate/
  - text: SNI entity
    url: /gateway/entities/sni/
  - text: Gateway Service entity
    url: /gateway/entities/service/
  - text: Configuration reference
    url: /gateway/configuration/

plugins:
  - mtls-auth
  - header-cert-auth

---

{{site.base_gateway}} uses three types of certificates:
* Client certificates: Used to verify a client as a Consumer of a Service
* Server certificates: Used to verify that a server is the hostname it claims to be
* CA Root certificates: Used to verify that client and server certificates are authentic

## Client certificates

The following table shows how to configure client certificates in {{site.base_gateway}}:

<!--vale off-->
{% table %}
columns:
  - title: Use Case
    key: use_case
  - title: Description
    key: description
  - title: Method
    key: method
rows:
  - use_case: Global client certificate
    description: Send a single cert globally with all upstream proxy requests.
    method: |
      Set `client_ssl_cert` and `client_ssl_cert_key` in `kong.conf` or as environment variables.
  - use_case: Service-level client certificate
    description: Configure Gateway Services to send individual client certificates to their upstream applications.
    method: |
      Upload the certificate and private key to a Certificate entity, then pass the entity's ID to a Gateway Service.
{% endtable %}
<!--vale on-->

## CA certificates

The following table shows how to configure CA certificates in {{site.base_gateway}}:

<!--vale off-->
{% table %}
columns:
  - title: Use Case
    key: use_case
  - title: Description
    key: description
  - title: Method
    key: method
rows:
  - use_case: Global CA certificate
    description: |
      Import a CA root certificate to cover verification of all upstream server certificates.
    method: |
      Set the `nginx_proxy_proxy_ssl_trusted_certificate` parameter in `kong.conf`, or as an environment variable. 
      <br><br> 
      If you want to disable or enable verification of upstream server certificates globally, you can also set the `nginx_proxy_proxy_tls_verify` option.
  - use_case: Service-level CA certificate
    description: |
      Define individual CA root certificates for each Gateway Service.
    method: |
      Upload the certificate and private key to a CA Certificate entity, then pass the entity's ID to a Gateway Service. 
  - use_case: Verify client certificates
    description: |
      Verify client certificates by passing CA certificates to the [mTLS Auth](/plugins/mtls-auth/) plugin.
    method: |
      Upload the certificate and private key to a [CA Certificate entity](/gateway/entities/ca-certificate/), then pass the entity's ID to the plugin via its `ca_certificates` parameter.
  - use_case: Verify client certificates sent in headers
    description: |
      Verify client certificates sent in headers by passing CA certificates to the [Header Cert Auth](/plugins/header-cert-auth/) plugin.
    method: |
      Upload the certificate and private key to a [CA Certificate entity](/gateway/entities/ca-certificate/), then pass the entity's ID to the plugin via its `ca_certificates` parameter.
{% endtable %}
<!--vale on-->
 
## Server certificates

The following table shows how to configure server certificates in {{site.base_gateway}}:

<!--vale off-->
{% table %}
columns:
  - title: Use Case
    key: use_case
  - title: Description
    key: description
  - title: Method
    key: method
rows:
  - use_case: Server certificates for SNIs
    description: |
      Standard certificates that {{site.base_gateway}} presents if a specific domain is requested when a TLS handshake is attempted at the proxy.
    method: |
      Upload certificates for SNIs using the [Certificates](/gateway/entities/certificate/) entity, then create an [SNI](/gateway/entities/sni/) using the ID of the Certificate.
{% endtable %}
<!--vale on-->

## Post-quantum certificates {% new_in 3.17 %}

{{site.base_gateway}} can serve an ML-DSA certificate and a classical certificate on the same port. 
For each client, it presents the certificate that the client supports.

To serve both, list both certificates in `ssl_cert` and `ssl_cert_key`, or add the ML-DSA key pair to a [Certificate entity](/gateway/entities/certificate/).
See [post-quantum TLS](/gateway/post-quantum-tls/#post-quantum-certificates) for details.

When `ssl_cipher_suite` is `cnsa2`, {{site.base_gateway}} serves and presents ML-DSA-87 certificates only.
See [CNSA 2.0 strict mode](/gateway/post-quantum-tls/#cnsa-2-0-strict-mode).

## Configuring SSL connections through kong.conf

You can directly upload certificates and keys to {{site.base_gateway}} through [configuration in `kong.conf`](/gateway/configuration/).

All of the following parameters can also be set via [environment variables](/gateway/manage-kong-conf/).

<!--vale off-->
{% kong_config_table %}
config:
  - name: ssl_cert
  - name: ssl_cert_key
  - name: admin_gui_ssl_cert
  - name: admin_gui_ssl_cert_key
  - name: admin_ssl_cert
  - name: admin_ssl_cert_key
  - name: client_ssl_cert
  - name: client_ssl_cert_key
  - name: status_ssl_cert
  - name: status_ssl_cert_key
  - name: lua_ssl_trusted_certificate
  - name: tls_certificate_verify
directives:
  - name: nginx_proxy_proxy_ssl_trusted_certificate
    description: |
      Path to a PEM file that can hold multiple CA Root certificates for verifying all upstream server certificates.
{% endkong_config_table %}
<!--vale on-->

{{site.base_gateway}} also provides many customization settings for SSL connections. See the [Kong Configuration Reference](/gateway/configuration/) for all available options.

### Enforcing TLS verification globally {% new_in 3.14 %}

[`tls_certificate_verify`](/gateway/configuration/#tls-certificate-verify) toggles enforcement of TLS server certificate verification. When it's enabled, Gateway Services and plugins can't override or disable certificate verification for upstream connections. It defaults to `on`.

This feature is designed primarily for **highly federated environments**, where platform operators need to guarantee that all teams and users deploying configuration through {{site.base_gateway}} adhere to certificate-verification requirements.

The following table shows where each verification setting is configured:

<!--vale off-->
{% table %}
columns:
  - title: Setting
    key: setting
  - title: Where it's set
    key: where
  - title: What it controls
    key: controls
rows:
  - setting: "`tls_certificate_verify`"
    where: |
      `kong.conf`, or the `KONG_TLS_CERTIFICATE_VERIFY` environment variable
    controls: |
      Enforces certificate verification across {{site.base_gateway}}. While it's `on`, the Service and plugin fields in this table can't be set to `false`.
  - setting: "`tls_verify`"
    where: |
      [Gateway Service](/gateway/entities/service/)
    controls: |
      Verifies the upstream server's certificate for Services that use `https`, `tls`, `grpcs`, or `wss`.
  - setting: |
      A field in each plugin's configuration, for example `config.ssl_verify` in [OpenID Connect](/plugins/openid-connect/)
    where: Plugin
    controls: |
      Verifies the certificate of the server the plugin connects to, such as an identity provider or Redis. Most plugins name this field `ssl_verify`, but some use `https_verify`, `verify_ldap_host`, or `ssl_validate_certificate`.
{% endtable %}
<!--vale on-->

For every plugin field that `tls_certificate_verify` enforces, see [TLS certificate changes](/gateway/upgrade/lts-upgrade-310-314/#tls-certificate-changes) in the 3.10 to 3.14 upgrade guide.

If a Service or plugin has verification turned off while `tls_certificate_verify` is on, {{site.base_gateway}} rejects it with an error like `global config option tls_certificate_verify is enabled, service-level TLS certificate verification cannot be disabled`. To fix it, set that Service's or plugin's verification field to `true`.

{:.info}
> In 3.13, `tls_certificate_verify` was `off` by default. If you're upgrading to 3.14, see the [breakdown of each affected entity](/gateway/breaking-changes/#tls-certificate-verify-by-default).

When certificate verification is enforced, a configuration with verification turned off has the following effects:

* In traditional mode, existing Services and plugins still load, but the Admin API rejects updates to them until verification is turned on. {{site.base_gateway}} can fail to start if verification is turned off for a connection configured in `kong.conf`, for example `pg_ssl_verify = off`.
* In DB-less mode, {{site.base_gateway}} fails to start if the declarative configuration contains a Service or plugin with verification turned off.
* In hybrid mode, the data plane checks each configuration it receives against its own `tls_certificate_verify` setting. If the configuration has a Service or plugin with verification turned off, the data plane rejects it and logs an error.

In hybrid mode, `tls_certificate_verify` doesn't affect the connection between the data plane and the control plane. The data plane always verifies the control plane's certificate. If a data plane needs to accept a configuration while you fix the affected Services and plugins, you can set `tls_certificate_verify = off` on that data plane. We recommend turning verification back on in each Service and plugin instead, so the data plane can keep enforcing it.

Keep in mind that enabling certificate verification does not change how {{site.base_gateway}} validates certificates themselves. If you configure Services or system components (for example, PostgreSQL or Redis) with certificates that are invalid or self-signed without an appropriate trusted CA, {{site.base_gateway}} will be unable to establish those connections. This behavior is not new. However, enabling global enforcement may surface misconfigurations that were previously unnoticed.

## When certificates are loaded and reloaded

{{site.base_gateway}} loads certificates through two independent paths. Which one you use determines whether a rotated certificate is picked up automatically:

<!--vale off-->
{% table %}
columns:
  - title: Path
    key: path
  - title: When it's read
    key: read
  - title: Behavior on rotation
    key: behavior
rows:
  - path: |
      Entities:
      [Certificate](/gateway/entities/certificate/), [CA Certificate](/gateway/entities/ca-certificate/), and [SNI](/gateway/entities/sni/)
    read: |
      On every configuration update, from the configuration cache.
    behavior: |
      The new certificate is served as soon as the updated configuration reaches the node. No reload, no dropped connections.
  - path: |
      `kong.conf` parameters
    read: |
      Once, at startup. The values are rendered into the NGINX configuration when the node boots.
    behavior: |
      A rotated file on disk is ignored. The node serves the old certificate until it's reloaded or replaced.
{% endtable %}
<!--vale on-->

This applies to every deployment topology:
* In hybrid mode, entity updates reach data planes over the clustering connection
* In traditional mode, they come from the database
* In DB-less mode, they come with the declarative configuration

Because `kong.conf` values are read at startup, {{site.base_gateway}} doesn't detect a change to the file a parameter points to. If an external process rotates it, such as cert-manager updating a mounted Kubernetes Secret, the node keeps serving the old certificate until you reload or replace it.

On Kubernetes, a Secret referenced from a `Gateway` listener is translated into Certificate and SNI entities by {{site.kic_product_name}} or {{site.operator_product_name}} and pushed to the proxy over the Admin API, which is why no reload is needed.

To configure either path, see:

* [Automate TLS certificate provisioning and rotation with cert-manager](/operator/dataplanes/how-to/cert-manager/), for {{site.operator_product_name}}
* [Rotate TLS certificates without restarting {{site.base_gateway}}](/kubernetes-ingress-controller/routing/rotate-tls-certificates/), for {{site.kic_product_name}}
* [Restart {{site.base_gateway}} when a mounted certificate changes](/how-to/rotate-kong-conf-certificates-with-reloader/), for parameters with no entity equivalent
* [How to restart {{site.base_gateway}} in a Docker container](/how-to/restart-kong-gateway-container/) and [on Kubernetes](/how-to/restart-kong-gateway-kubernetes/)
