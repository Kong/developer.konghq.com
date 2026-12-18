{% assign rejection_url = include.rejection_url | default: "#rejection-modes" %}
{% assign detect_url = include.detect_url | default: "#detect-without-blocking" %}
The {{include.name}} Policy inspects batch input files when a client uploads them.
Attach the Policy to an [AI Model](/ai-gateway/entities/ai-model/) with the `files` capability.
The Policy then reads the uploaded JSON Lines file one record at a time and checks the request body of each record.
{% if include.no_modes %}If one record is blocked, the Policy refuses the whole upload, and {{site.ai_gateway}} doesn't send the file to the provider.{% else %}If one record is blocked, the Policy refuses the whole upload according to its [rejection mode]({{rejection_url}}), and {{site.ai_gateway}} doesn't send the file to the provider.{% endif %}

{:.warning}
> The Policy does not inspect the batch job itself.
> A request that creates a batch job refers to the uploaded file by `input_file_id` and does not contain the prompts, so it passes through.
> {{site.ai_gateway}} writes a warning to the logs for each job that it accepts without an inspection.
> To inspect batch content, attach the Policy to the AI Model that handles uploads.

The Policy has the following limits on batch files:

* It doesn't inspect files that were uploaded through an AI Model without the Policy, or before you attached the Policy.
* It can't rewrite an uploaded file, so it blocks or allows the whole file and never masks individual records.
{% unless include.no_modes %}* In [detection-only mode]({{detect_url}}), the upload goes through and the detection is logged.
{% endunless %}{% if include.guarding_mode %}* It doesn't inspect uploads when `config.guarding_mode` is `OUTPUT`, because the Policy then checks only responses.
{% endif %}{% if include.external %}* It calls the external service once for each record, so a large file makes many calls.
{% endif %}
For step-by-step instructions, see [Block content in batch files](/ai-gateway/block-content-in-batch-files/) and [Guard the input file of a batch job](/ai-gateway/guard-batch-jobs/).
