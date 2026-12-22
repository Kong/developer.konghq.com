---
title: 'AI PII Sanitizer'
name: 'AI PII Sanitizer'

content_type: plugin

tier: ai_gateway_enterprise
publisher: kong-inc
description: Protect sensitive information in client request or response bodies before they reach upstream services or clients

show_in_api: true

products:
    - gateway
    - ai-gateway

works_on:
    - on-prem
    - konnect

min_version:
    gateway: '3.10'

ai_gateway_url: "/ai-gateway/policies/ai-sanitizer/"

topologies:
  on_prem:
    - hybrid
    - db-less
    - traditional
  konnect_deployments:
    - hybrid
    - cloud-gateways
    - serverless

icon: ai-sanitizer.png

categories:
  - ai

tags:
  - ai
  - safety
  - security
  - dlp

faqs:
  - q: Can I use a custom PII anonymization service instead of Kong's AI PII Anonymizer?
    a: |
      To use a custom PII service, configure the [Request Callout](/plugins/request-callout/) or [Datakit](/plugins/datakit/) plugin to:
      1. Send the request payload to your PII service.
      2. Receive the sanitized response.
      3. Forward the transformed payload to the upstream service.

      Your custom service must implement Kong's PII service interface if you want to use the AI PII Sanitizer plugin with it.

related_resources:
  - text: Use AI PII Sanitizer plugin to protect sensitive information in requests
    url: /how-to/protect-sensitive-information-with-ai/
  - text: Use AI PII Sanitizer plugin to protect sensitive information in responses
    url: /how-to/protect-sensitive-information-output-with-ai/
---

The AI PII Sanitizer plugin for {{site.base_gateway}} helps protect sensitive information in client request bodies before they reach upstream services, or in LLM response bodies before they reach the client.

By integrating with an external PII service, the plugin ensures compliance with data privacy regulations while preserving the usability of request data.
It supports multiple sanitization modes, including replacing sensitive information with fixed placeholders or generating synthetic replacements that retain category-specific characteristics.

Additionally, AI PII Sanitizer offers an optional restoration feature, allowing the original request data to be reinstated in responses when needed.

{% include plugins/ai-plugins-note.md %}

The AI PII Sanitizer plugin uses the AI PII Anonymizer Service, which can run in a Docker container, to detect and sanitize sensitive data. See the [tutorial on configuring the AI PII Sanitizer plugin](/how-to/protect-sensitive-information-with-ai/) for more information on how to configure the plugin with the AI PII Anonymizer Service.

## How it works

The AI PII Sanitizer plugin can be applied to:
* Input data (requests)
* Output data (responses) {% new_in 3.12 %}
* Both input and output data {% new_in 3.12 %}

Here's how it works if you apply it to both requests and responses:

1. The plugin intercepts the request body and sends it to the external PII service.
   1. The PII service detects sensitive data and applies the chosen sanitization method (placeholders or synthetic replacements).
1. The sanitized request is forwarded upstream with the AI Proxy or AI Proxy Advanced plugin.
1. On the way back, the plugin intercepts the response body and sends it to the external PII service. {% new_in 3.12 %}
   1. The PII service detects sensitive data and applies the chosen sanitization method (placeholders or synthetic replacements).
1. (_Only applies to input data sanitization_) If restoration is enabled, the plugin restores the original request data in responses before returning them to the client.

<!--vale off-->
{% mermaid %}
sequenceDiagram
    autonumber
    participant Client
    participant Plugin as AI PII Sanitizer
    participant PII as PII Service
    participant Proxy as AI Proxy/Advanced
    participant AI as Upstream AI Service

    Client->>Plugin: Send request
    Plugin->>PII: Intercept & send request body
    PII->>PII: Detect sensitive data in request
    PII->>Plugin: Return sanitized request<br/>(placeholders/synthetic data)
    Plugin->>Proxy: Forward sanitized request
    Proxy->>AI: Process sanitized request
    AI->>Proxy: Return AI response
    Proxy->>Plugin: Forward response
    Plugin->>PII: Intercept & send response body
    PII->>PII: Detect sensitive data in response
    PII->>Plugin: Return sanitized response<br/>(placeholders/synthetic data)
    Plugin->>Client: Return sanitized response
{% endmermaid %}
<!--vale on-->

> _Figure 1: Diagram showing the request and response flow with the AI PII Sanitizer plugin._

{:.info}
> The plugin disables streaming when [`config.sanitization_mode`](./reference/#schema--config-sanitization-mode) is `OUTPUT` or `BOTH`, or when [`config.recover_redacted`](./reference/#schema--config-recover-redacted) is enabled, which is the default. It needs the full response before it can sanitize or restore it. To keep streaming, use `INPUT` mode and set `recover_redacted` to `false`.

## AI PII Anonymizer service

Kong distributes these images publicly on Docker Hub, under the `kong/ai-pii-service` repository. No authentication is required to pull them. Each image includes a built-in NLP model and is tagged using the `version-lang_code` format. For example:

* `ai-pii-service:v0.3.1-en`: English model, version 0.3.1
* `ai-pii-service:v0.3.1-it`: Italian model, version 0.3.1
* `ai-pii-service:v0.3.1-fr`: French model, version 0.3.1

{:.info}
> All models are bundled into a single image per version, tagged using the format `v<version>`. For example: `v0.3.1`
> If you need to add or modify models, edit the configuration file at `ai_pii_service/nlp_engine_conf.yml`.

### Access the Docker images

#### Pull the AI PII service image

To pull an image:

```bash
docker pull kong/ai-pii-service:TAG
```

Replace `TAG` with the appropriate version and language code, such as:

```bash
docker pull kong/ai-pii-service:v0.3.1-en
```

#### AI PII service Dockerfile usage

To use an image in a `Dockerfile`, reference it as follows:

```dockerfile
FROM kong/ai-pii-service:v0.3.1-en
```

### Available language tags

The following language-specific images are available:

* `-en` (English)
* `-es` (Spanish)
* `-fr` (French)
* `-de` (German)
* `-it` (Italian)
* `-ja` (Japanese)
* `-ko` (Korean)
* `-pt` (Portuguese)
* `-tr` (Turkish)

{% include /md/ai-gateway/v2/policies/spacy-pii-note.md %}

### Image configuration options

This service takes the following optional environment variables at startup:
* `GUNICORN_WORKERS`: Specifies the number of Gunicorn processes to run
* `PII_SERVICE_ENGINE_CONF`: Specifies the natural language processing (NLP) engine configuration file
* `GUNICORN_LOG_LEVEL`: Specifies log level
* `GUNICORN_CERTFILE` and `GUNICORN_KEYFILE`: Specifies TLS certificates for HTTPS access. 

### Serve AI PII service securely

To serve the AI PII service over https requires additional configuration:

1. Ensure you have trusted TLS certificates for your environment.
2. Set the `GUNICORN_CERTFILE` and `GUNICORN_KEYFILE` environment variables when starting the AI PII service. The service will switch to serving HTTPS on port `8443`.
3. Set `scheme: https` and `port: 8443` when configuring the AI PII Sanitizer Plugin. The plugin will connect with HTTPS.

{:.info}
> This plugin does not verify SSL/TLS connections directly, it follows the global [`tls_certificate_verify`](/ai-gateway/configuration/#tls-certificate-verify) setting.

### Sanitization endpoints

* `POST /llm/v1/sanitize`: Sanitize specified types of PII information, including credentials, and custom patterns
* `POST /llm/v1/sanitize_credentials`: Only for sanitizing credentials

See the [AI PII Sanitizer OpenAPI specification](/plugins/ai-sanitizer/api/) for complete details.

### Available anonymization modes

You can anonymize data in requests using the following redact modes:

* `placeholder`: Replaces sensitive data with a fixed placeholder pattern, `PLACEHOLDER{i}`, where `i` is a sequence number. Identical original values receive the same placeholder.

   For example, the location `New York City` might be replaced with `LOCATION`.

* `synthetic`: Redact the sensitive data with a word in the same type.

   For example, the name `John` might be replaced with `Amir`.

  * Custom patterns are replaced with `CUSTOM{i}`.
  * Credentials are replaced with a string of `#` characters matching the original length.

### Custom patterns

You can define an array of custom patterns on a per-request basis.
Only regex patterns are supported, and all fields are required: `name`, `regex`, and `score`.

The `name` must be unique for each pattern.

#### How the score works

The `score` is the confidence value that a custom pattern assigns to its matches.
The score only matters when a custom pattern and a built-in entity type, such as `email` or `nrp`, match the same text.
In that case, the higher score is used, and the custom pattern takes precedence when scores are equal.
Without an overlapping match, a custom pattern is redacted at any score above `0`.

If the built-in type has the higher score and isn't in `anonymize`, the text isn't sanitized.
To prevent this, set `score` to `1` or add the built-in type to `anonymize`.

For example, the pattern `TCK-[0-9]{5}` with `anonymize: [custom]` matches `My ticket is TCK-12345 please help`, and the built-in `nrp` type also matches `TCK-12345`:

* With `score: 0.5`, `TCK-12345` isn't redacted, because `nrp` has the higher score.
* With `score: 1`, `TCK-12345` is redacted as a custom pattern.

### Fields that can be anonymized

You can use the following fields in the `anonymize` array:

* `general`: Anonymizes general PII entities such as person names, locations, and organizations.
* `phone`: Anonymizes phone numbers (for example, `mobile`, `landline`).
* `email`: Anonymizes email addresses.
* `creditcard`: Anonymizes credit card numbers.
* `crypto`: Anonymizes cryptocurrency addresses.
* `date`: Anonymizes dates and timestamps.
* `ip`: Anonymizes IP addresses (both IPv4 and IPv6).
* `nrp`: Anonymizes a person’s nationality, religious, or political group.
* `ssn`: Anonymizes Social Security Numbers (SSN) and other related identifiers like ITIN, NIF, ABN, and more.
* `domain`: Anonymizes domain names. It was deprecated, use `url` instead.
* `url`: Anonymizes web URLs.
* `medical`: Anonymizes medical identifiers (for example, medical license numbers, NHS numbers, medicare numbers).
* `driverlicense`: Anonymizes driver's license numbers.
* `passport`: Anonymizes passport numbers.
* `bank`: Anonymizes bank account numbers and related banking identifiers (for example, VAT codes, IBAN).
* `nationalid`: Anonymizes various national identification numbers (for example, Aadhaar, PESEL, NRIC, social security, or voter IDs).
* `custom`: Anonymizes user-defined custom PII patterns using regular expressions only when custom patterns are provided.
* `credentials`: Anonymizes the credentials, similar to `/sanitize_credentials`.
* `all`: Includes all the fields above, including custom ones.
