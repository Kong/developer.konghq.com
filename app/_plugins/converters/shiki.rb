# frozen_string_literal: true

require 'nodo'

class CodeHighlighter < Nodo::Core # rubocop:disable Style/Documentation,Metrics/ClassLength
  require :shiki

  script do
    <<~JS
      const highlighter = await shiki.createHighlighter({
        themes: ["catppuccin-latte", "catppuccin-mocha"],
        langs: [
          "yaml",
          "fish",
          "json",
          "powershell",
          "lua",
          "http",
          "python",
          "hcl",
          "javascript",
          "liquid",
          "sql",
          "dockerfile",
          "liquid",
          "go",
          "terraform",
          "nginx",
          "html",
          "ruby",
          "ansi",
          "ini",
          "markdown",
          "toml",
          "rust"
        ],
      });
    JS
  end

  function :highlight, <<~JS
    async (code, lang, id, mark = true) => {
      const languageMap = {
          bash: "fish",
          sh: "fish",
          console: "fish",
          cef: "text",
          conf: "yaml",
          rego: "text",
          cedar: "rust"
      };
      const language = languageMap[lang] || lang;
      const regionRule = /(?<![\\w.-])(us)\\.api\\.konghq\\.com(?![\\w.-])/g;
      const geoRule = /(?<![\\w.-])["']?control_plane_geo["']?\\s*:\\s*["']?(us)(?:["'](?=\\s*(?:[,\\]}]|$))|\\s*(?=[,\\]}]\\s*$|$))/g;
      const html = highlighter.codeToHtml(code, {
        lang: language,
        themes: {
          light: "catppuccin-latte",
          dark: "catppuccin-mocha",
        },
        transformers: [
          {
            preprocess(snippet) {
              if (snippet.endsWith("\\n")) {
                snippet = snippet.slice(0, -1);
              }
              return snippet;
            },
            code(node) {
              node.properties.id = id;
            },
          },
          {
            span(node) {
              if (!mark || !node.children || node.children.length !== 1) return;
              const child = node.children[0];
              if (!child || child.type !== "text") return;
              const text = child.value;
              const hits = [];
              for (const rule of [regionRule, geoRule]) {
                rule.lastIndex = 0;
                let match;
                while ((match = rule.exec(text)) !== null) {
                  const label = match[1];
                  const start = match.index + match[0].indexOf(label);
                  hits.push({ start, end: start + label.length });
                }
              }
              if (hits.length === 0) return;
              hits.sort((a, b) => a.start - b.start);
              const children = [];
              let cursor = 0;
              for (const hit of hits) {
                if (hit.start < cursor) continue;
                if (hit.start > cursor) children.push({ type: "text", value: text.slice(cursor, hit.start) });
                children.push({
                  type: "element",
                  tagName: "span",
                  properties: { class: "api-region" },
                  children: [{ type: "text", value: text.slice(hit.start, hit.end) }],
                });
                cursor = hit.end;
              }
              if (cursor < text.length) children.push({ type: "text", value: text.slice(cursor) });
              node.children = children;
            },
          },
          {
            line(node) {
              if (!mark || !node.children) return;
              const flatten = (children) =>
                children
                  .map((child) => (child.type === "text" ? child.value : flatten(child.children || [])))
                  .join("");
              if (flatten(node.children) !== "export KONNECT_REGION='us'") return;
              const markIn = (children) => {
                for (let i = 0; i < children.length; i++) {
                  const child = children[i];
                  if (child.type === "element") {
                    markIn(child.children || []);
                  } else if (child.type === "text" && child.value.includes("us")) {
                    const index = child.value.indexOf("us");
                    const replacement = [];
                    if (index > 0) replacement.push({ type: "text", value: child.value.slice(0, index) });
                    replacement.push({
                      type: "element",
                      tagName: "span",
                      properties: { class: "api-region" },
                      children: [{ type: "text", value: "us" }],
                    });
                    const rest = child.value.slice(index + 2);
                    if (rest) replacement.push({ type: "text", value: rest });
                    children.splice(i, 1, ...replacement);
                    i += replacement.length - 1;
                  }
                }
              };
              markIn(node.children);
            },
          },
        ],
      });
      return html;
    }
  JS
end
