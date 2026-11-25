# frozen_string_literal: true

require 'nodo'

class CodeHighlighter < Nodo::Core # rubocop:disable Style/Documentation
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
          "toml"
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
          rego: "text"
      };
      const language = languageMap[lang] || lang;
      const regionRule = /https:\\/\\/(us|\\{region\\})\\.api\\.konghq\\.com|(['"])(us|\\{region\\})\\.api\\.konghq\\.com\\2/g;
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
              const children = [];
              let match;
              let cursor = 0;
              while ((match = regionRule.exec(text)) !== null) {
                const label = match[1] || match[3];
                const start = match.index + match[0].indexOf(label);
                if (start > cursor) children.push({ type: "text", value: text.slice(cursor, start) });
                children.push({
                  type: "element",
                  tagName: "span",
                  properties: { class: "api-region" },
                  children: [{ type: "text", value: label }],
                });
                cursor = start + label.length;
              }
              if (children.length === 0) return;
              if (cursor < text.length) children.push({ type: "text", value: text.slice(cursor) });
              node.children = children;
            },
          },
        ],
      });
      return html;
    }
  JS
end
