// The rule and the span transformer live in app/_plugins/converters/shiki.rb, inside the Ruby
// heredoc that defines the build's highlight function. RSpec stubs CodeHighlighter out, so the
// JavaScript never runs there. This spec reads the real heredoc out of that file and evaluates it,
// so it fails when the rule, the transformer, or its wiring into `transformers` changes.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import catppuccinLatte from "shiki/themes/catppuccin-latte.mjs";
import catppuccinMocha from "shiki/themes/catppuccin-mocha.mjs";
import fish from "shiki/langs/fish.mjs";
import python from "shiki/langs/python.mjs";
import yaml from "shiki/langs/yaml.mjs";

const SHIKI_RB = resolve(process.cwd(), "app/_plugins/converters/shiki.rb");
const HIGHLIGHT_HEREDOC = /function :highlight,\s*<<~JS\n([\s\S]*?)\n\s*JS\n/;

// Ruby reads a doubled backslash in a double-quoted heredoc as one backslash, and so does this
// unescape. Ruby reads a lone backslash as an escape (\2 becomes an octal control character), which
// JavaScript would not, so an odd-length run is a divergence and is refused rather than guessed at.
function rubyHeredocToJs(text) {
  const runs = text.match(/\\+/g) ?? [];
  if (runs.some((run) => run.length % 2 !== 0)) {
    throw new Error(
      "shiki.rb holds a lone backslash in the highlight heredoc; Ruby and JavaScript disagree on it",
    );
  }
  return text.replace(/\\\\/g, "\\");
}

function extractedHighlightSource() {
  const match = readFileSync(SHIKI_RB, "utf8").match(HIGHLIGHT_HEREDOC);
  if (!match) {
    throw new Error("Could not find the `function :highlight` heredoc in app/_plugins/converters/shiki.rb");
  }
  return rubyHeredocToJs(match[1]);
}

let highlighter;
let highlight;

beforeAll(async () => {
  highlighter = await createHighlighterCore({
    themes: [catppuccinLatte, catppuccinMocha],
    langs: [fish, python, yaml],
    engine: createJavaScriptRegexEngine(),
  });
  highlight = new Function("highlighter", `return (${extractedHighlightSource()});`)(highlighter);
});

afterAll(() => {
  highlighter?.dispose();
});

async function render(code, lang) {
  return highlight(code, lang, "test-block");
}

function regionLabels(html) {
  return [...html.matchAll(/<span class="api-region">([^<]*)<\/span>/g)].map((match) => match[1]);
}

function decodeEntities(text) {
  return text
    .replace(/&#x3C;/gi, "<")
    .replace(/&#x3E;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function visibleText(html) {
  const body = html.slice(html.search(/<code[^>]*>/));
  return decodeEntities(
    body
      .replace(/<span class="api-region">([^<]*)<\/span>/g, "$1")
      .replace(/<[^>]+>/g, ""),
  );
}

describe("the extracted highlight function", () => {
  test("was found and evaluated from shiki.rb", () => {
    expect(typeof highlight).toBe("function");
    expect(highlight.length).toBe(3);
  });
});

describe("a Konnect region host gains an api-region span", () => {
  test("a scheme-led literal host", async () => {
    const code = "curl -s https://us.api.konghq.com/v2/control-planes";
    const html = await render(code, "sh");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
    expect(html).toContain('<span class="api-region">us</span>.api.konghq.com');
  });

  test("a bare host in matching single quotes", async () => {
    const code = "export KONNECT_CONTROL_PLANE_URL='us.api.konghq.com'";
    const html = await render(code, "sh");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
    expect(html).toContain('\'<span class="api-region">us</span>.api.konghq.com\'');
  });

  test("a bare host in matching double quotes", async () => {
    const code = 'serverURL: "us.api.konghq.com"';
    const html = await render(code, "yaml");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("a quoted URL keeps the scheme and both quotes outside the span", async () => {
    const code = 'x: "https://us.api.konghq.com"';
    const html = await render(code, "yaml");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
    expect(html).toContain('"https://<span class="api-region">us</span>.api.konghq.com"');
  });

  test("a URL nested in a longer value", async () => {
    const code = "url: '${OPENMETER_URL:https://us.api.konghq.com}/v3/openmeter/events'";
    const html = await render(code, "yaml");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("two hosts on one line each gain their own span", async () => {
    const code = "curl https://us.api.konghq.com https://us.api.konghq.com/v2";
    const html = await render(code, "sh");

    expect(regionLabels(html)).toEqual(["us", "us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("a host whose URL starts the line", async () => {
    const code = "  https://us.api.konghq.com/v2/control-planes";
    const html = await render(code, "sh");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
    expect(html).toContain('<span class="api-region">us</span>.api.konghq.com');
  });

  test("a host whose URL starts the line and ends with a shell continuation", async () => {
    const code = "  https://us.api.konghq.com/v2/control-planes \\\n    -H 'Content-Type: application/json'";
    const html = await render(code, "sh");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("an unquoted URL after an equals sign", async () => {
    const code = "export KONNECT_CONTROL_PLANE_URL=https://us.api.konghq.com";
    const html = await render(code, "sh");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("the text language marks a scheme-led host", async () => {
    const code = "url=https://us.api.konghq.com/v2/portals";
    const html = await render(code, "text");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("a host with neither scheme nor quote", async () => {
    const code = "serverURL: us.api.konghq.com";
    const html = await render(code, "yaml");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("a mismatched quote pair", async () => {
    const code = "x: 'us.api.konghq.com\"";
    const html = await render(code, "yaml");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
    expect(html).toContain('\'<span class="api-region">us</span>.api.konghq.com');
  });

  test("a bare host inside a bash apply command", async () => {
    const code = "          serverURL: us.api.konghq.com' | kubectl apply -f -";
    const html = await render(code, "bash");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
    expect(html).toContain('<span class="api-region">us</span>.api.konghq.com</span>');
    expect(html).toContain("' | kubectl apply -f -");
  });

  test("an indented bare host inside a bash echo", async () => {
    const code = "    serverURL: us.api.konghq.com";
    const html = await render(code, "bash");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });
});

describe("no other host gains an api-region span", () => {
  const unmarked = [
    ["another region code", "curl -s https://au.api.konghq.com", "sh"],
    ["a second region code", "curl -s https://eu.api.konghq.com", "sh"],
    ["a third region code", "curl -s https://in.api.konghq.com", "sh"],
    ["the placeholder label", "curl -s https://{region}.api.konghq.com/v2", "sh"],
    ["a quoted placeholder label", "x: '{region}.api.konghq.com'", "yaml"],
    ["the global host", "curl -s https://global.api.konghq.com", "sh"],
    ["a kic subdomain of a region", "curl -s https://us.kic.api.konghq.com", "sh"],
    ["a quoted kic subdomain", 'apiHostname: "us.kic.api.konghq.com"', "yaml"],
    ["a tenant subdomain", "curl -s https://abc123456789.portal-preview.us.api.konghq.com/login", "sh"],
    ["a quoted tenant subdomain", 'x: "abc.portal-preview.us.api.konghq.com"', "yaml"],
    ["a region variable", "curl -s https://$KONNECT_REGION.api.konghq.com/v1", "sh"],
    ["a region variable template", "curl -s https://${var.region}.api.konghq.com/v1", "sh"],
    ["a svc subdomain of a region", "curl -s https://us.svc.konghq.com", "sh"],
    ["a mesh host", "grpcs://$KONNECT_REGION.mesh.sync.konghq.com:443", "yaml"],
    ["a host that continues past the domain", "curl -s https://us.api.konghq.com.au/x", "sh"],
    ["a host whose domain continues", "curl -s https://us.api.konghq.community", "sh"],
    ["a label at the tail of a longer name", "curl -s https://myserverus.api.konghq.com", "sh"],
  ];

  test.each(unmarked)("%s stays literal", async (_name, code, lang) => {
    const html = await render(code, lang);

    expect(regionLabels(html)).toEqual([]);
    expect(visibleText(html)).toBe(code);
  });
});

describe("an unquoted host in a tokenizer-split fence stays literal (known gap)", () => {
  const cases = [
    ["a bare host", "https://us.api.konghq.com/v2/control-planes"],
    ["a host after an equals sign", "url = https://us.api.konghq.com/v2/control-planes"],
  ];

  test.each(cases)("%s stays literal in a python fence because python splits the host", async (_name, code) => {
    const html = await render(code, "python");

    expect(regionLabels(html)).toEqual([]);
    expect(visibleText(html)).toBe(code);
  });

  test("python splits an unquoted host, so no single text token holds it", async () => {
    const tokens = highlighter
      .codeToTokens("https://us.api.konghq.com/v2", { lang: "python", theme: "catppuccin-latte" })
      .tokens[0].map((token) => token.content);

    expect(tokens.join("")).toBe("https://us.api.konghq.com/v2");
    expect(tokens.some((token) => token.includes("us.api.konghq.com"))).toBe(false);
  });

  test("a quoted host in a python fence stays in one token, so it is marked", async () => {
    const code = 'url = "https://us.api.konghq.com/v2"';
    const html = await render(code, "python");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
  });

  test("a marked quoted host shows the split is about quoting, not the language", async () => {
    const quoted = await render('url = "https://us.api.konghq.com/v2"', "python");
    const bare = await render("url = https://us.api.konghq.com/v2", "python");

    expect(regionLabels(quoted)).toEqual(["us"]);
    expect(regionLabels(bare)).toEqual([]);
  });
});

describe("a snippet whose copy control is disabled", () => {
  test("stays unmarked when the mark flag is false", async () => {
    const code = "curl -s https://us.api.konghq.com/v2";

    const marked = await highlight(code, "sh", "test-block", true);
    const skipped = await highlight(code, "sh", "test-block", false);

    expect(regionLabels(marked)).toEqual(["us"]);
    expect(regionLabels(skipped)).toEqual([]);
    expect(visibleText(skipped)).toBe(code);
  });
});
