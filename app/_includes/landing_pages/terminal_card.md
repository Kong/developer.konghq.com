{% assign terminal_id = include.config.id | default: include.config.title | slugify | prepend: "terminal-card-" %}
{% if page.output_format == 'markdown' %}
{% for i in (1..include.heading_level) %}#{% endfor %} {{ include.config.title | liquify }}

{{ include.config.description | liquify }}

{% if include.config.label %}{{ include.config.label }}{% if include.config.label_link %} ([{{ include.config.label_link.text }}]({{ include.config.label_link.url }})){% endif %}:

{% endif %}```bash
{% for command in include.config.commands %}{{ command }}
{% endfor %}```
{% for cta in include.config.ctas %}
* [{{ cta.text | liquify }}]({{ cta.url }})
{% endfor %}
{%- else -%}
<div class="card flex-col gap-0 overflow-hidden">
    <div class="flex items-center gap-2 px-4 py-2.5 bg-code-block-header border-b border-primary">
        <div class="flex gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-semantic-red-primary opacity-70"></span>
            <span class="w-2.5 h-2.5 rounded-full bg-semantic-yellow-primary opacity-70"></span>
            <span class="w-2.5 h-2.5 rounded-full bg-semantic-green-primary opacity-70"></span>
        </div>
        <h4 class="ml-1 text-sm">{{ include.config.title | liquify }}</h4>
        <div class="ml-auto flex items-center gap-1 relative">
            <div class="absolute right-8 flex text-xs text-button bg-brand p-1 rounded invisible opacity-0">Copied!</div>
            <clipboard-copy for="{{ terminal_id }}" aria-label="Copy" data-copy-feedback="Copied!" class="copy-action group">
                <svg width="14" height="14" viewBox="0 0 24 24" class="flex group-[.success]:hidden" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M5 22C4.45 22 3.97917 21.8042 3.5875 21.4125C3.19583 21.0208 3 20.55 3 20V6H5V20H16V22H5ZM9 18C8.45 18 7.97917 17.8042 7.5875 17.4125C7.19583 17.0208 7 16.55 7 16V4C7 3.45 7.19583 2.97917 7.5875 2.5875C7.97917 2.19583 8.45 2 9 2H18C18.55 2 19.0208 2.19583 19.4125 2.5875C19.8042 2.97917 20 3.45 20 4V16C20 16.55 19.8042 17.0208 19.4125 17.4125C19.0208 17.8042 18.55 18 18 18H9ZM9 16H18V4H9V16Z" fill="currentColor"/>
                </svg>
                <svg width="14" height="14" viewBox="0 0 24 24" class="hidden group-[.success]:flex" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="rgb(var(--color-semantic-green-primary))" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5"></path>
                </svg>
            </clipboard-copy>
        </div>
    </div>
    {% if include.config.label %}
    <div class="flex items-center gap-2 px-4 py-2 bg-code-block border-b border-primary">
        {% if include.config.label_icon %}{% include_svg include.config.label_icon class="w-4 h-4 shrink-0" aria-hidden="true" %}{% endif %}
        <span class="text-xs font-mono font-bold text-primary dark:text-brand uppercase tracking-widest">{{ include.config.label }}</span>
        {% if include.config.label_link %}
        <a href="{{ include.config.label_link.url }}" class="text-xs italic text-terciary ml-auto no-icon hover:text-secondary">{{ include.config.label_link.text }} &rarr;</a>
        {% endif %}
    </div>
    {% endif %}
    <pre class="bg-code-block m-0 px-4 py-4 whitespace-pre-wrap break-word border-0 rounded-none flex-1"><code class="bg-transparent border-0 p-0 text-xs"><span class="text-terciary"># {{ include.config.description | liquify }}</span>
{% for command in include.config.commands %}
<span class="text-links font-bold" aria-hidden="true">$</span> {{ command | xml_escape }}{% endfor %}<span id="{{ terminal_id }}" class="sr-only" aria-hidden="true">{{ include.config.commands | join: "
" | xml_escape }}</span></code></pre>
    <div class="flex flex-col w-full text-sm border-t border-primary">
        {% for cta in include.config.ctas %}
        <a href="{{ cta.url }}" class="flex justify-between px-5 py-3 text-primary hover:bg-hover-component/30 hover:no-underline no-icon {% unless forloop.last %}border-b border-primary{% endunless %}">{{ cta.text | liquify }}<span class="card__arrow">&rarr;</span></a>
        {% endfor %}
    </div>
</div>
{%- endif -%}
