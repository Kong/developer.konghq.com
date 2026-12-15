<!--vale off-->
{%- comment -%}
Renders one combined table of upstream paths and supported capabilities for a
provider in app/_data/ai-gateway/v2/providers.yaml, with no headings, so a page
can place it under its own section. Use providers.md for the standard layout.

Parameters:
  providers: site.data.ai-gateway.v2.providers
  provider_name: the provider's `name` in providers.yaml
{%- endcomment -%}
{%- assign provider = include.providers.providers | where: "name", include.provider_name | first -%}
{% if provider %}
{%- assign default_generate_paths = "/chat/completions|/completions" | split: "|" -%}
{%- assign generate_paths = provider.capabilities.generate.paths -%}
{%- if generate_paths == nil or generate_paths == empty -%}
  {%- assign generate_paths = default_generate_paths -%}
{%- endif -%}
{%- assign generate_paths_display = "" -%}
{%- for p in generate_paths -%}
  {%- if forloop.first -%}
    {%- assign generate_paths_display = "`" | append: p | append: "`" -%}
  {%- else -%}
    {%- assign generate_paths_display = generate_paths_display | append: " or `" | append: p | append: "`" -%}
  {%- endif -%}
{%- endfor -%}
{%- assign all_capability_keys = "generate,agentic,realtime,embeddings,image,audio_speech,audio_transcription,audio_translation,video,rerank,batches,files,decisions,skills" | split: "," -%}
{%- assign note_num = 0 -%}
{%- assign notes = "" | split: "" -%}
{% table %}
vertical_align: middle
columns:
  - title: Capability
    key: capability
  - title: Path template
    key: path_template
  - title: Upstream path
    key: upstream_path
  - title: Streaming
    key: streaming
  - title: Model example
    key: model_example
  - title: Min version
    key: min_version
rows:
{%- for cap in all_capability_keys -%}
{%- assign capability = provider.capabilities[cap] -%}
{%- if capability.supported -%}
{%- case cap -%}
{%- when 'generate' -%}{%- assign cap_label = "Generate" -%}{%- assign cap_path_template = generate_paths_display -%}
{%- when 'agentic' -%}{%- assign cap_label = "Agentic" -%}{%- assign cap_path_template = "`/assistants` or `/responses`" -%}
{%- when 'realtime' -%}{%- assign cap_label = "Realtime" -%}{%- assign cap_path_template = "`/realtime`" -%}
{%- when 'embeddings' -%}{%- assign cap_label = "Embeddings" -%}{%- assign cap_path_template = "`/embeddings`" -%}
{%- when 'image' -%}{%- assign cap_label = "Image" -%}{%- assign cap_path_template = "`/images/generations` or `/images/edits`" -%}
{%- when 'audio_speech' -%}{%- assign cap_label = "Audio speech" -%}{%- assign cap_path_template = "`/audio/speech`" -%}
{%- when 'audio_transcription' -%}{%- assign cap_label = "Audio transcription" -%}{%- assign cap_path_template = "`/audio/transcriptions`" -%}
{%- when 'audio_translation' -%}{%- assign cap_label = "Audio translation" -%}{%- assign cap_path_template = "`/audio/translations`" -%}
{%- when 'video' -%}{%- assign cap_label = "Video" -%}{%- assign cap_path_template = "`/videos`" -%}
{%- when 'rerank' -%}{%- assign cap_label = "Rerank" -%}{%- assign cap_path_template = "`/rerank`" -%}
{%- when 'batches' -%}{%- assign cap_label = "Batches" -%}{%- assign cap_path_template = "`/batches`" -%}
{%- when 'files' -%}{%- assign cap_label = "Files" -%}{%- assign cap_path_template = "`/files`" -%}
{%- when 'skills' -%}{%- assign cap_label = "Skills" -%}{%- assign cap_path_template = "`/skills`" -%}
{%- when 'decisions' -%}{%- assign cap_label = "Decisions" -%}{%- assign cap_path_template = "`/v1/systemone`" -%}
{%- endcase -%}
{%- if cap != 'generate' and capability.paths and capability.paths != empty -%}
{%- assign cap_path_template = "" -%}
{%- for p in capability.paths -%}
{%- if forloop.first -%}{%- assign cap_path_template = "`" | append: p | append: "`" -%}{%- else -%}{%- assign cap_path_template = cap_path_template | append: " or `" | append: p | append: "`" -%}{%- endif -%}
{%- endfor -%}
{%- endif -%}
{%- assign cap_sup = "" -%}
{%- if capability.note.content -%}
{%- assign note_num = note_num | plus: 1 -%}
{%- assign cap_sup = "<sup>" | append: note_num | append: "</sup>" -%}
{%- assign notes = notes | push: capability.note.content -%}
{%- endif %}
  - capability: "{{ cap_label }}{{ cap_sup }}"
    path_template: "{{ cap_path_template }}"
    upstream_path: "{{ capability.upstream_path }}"
    streaming: {{ capability.streaming }}
    model_example: "{{ capability.model_example }}"
    min_version: "{{ capability.min_version }}"
{%- endif -%}
{%- endfor %}
{% endtable %}
{% for note in notes %}
<sup>{{ forloop.index }}</sup> {{ note }}<br>
{%- endfor %}
{% if provider.limitations.statistics_logging.size > 0 %}

Statistics logging limitations:
{% for limitation in provider.limitations.statistics_logging %}
* {{ limitation }}
{%- endfor %}
{% endif %}
{% endif %}
<!--vale on-->
