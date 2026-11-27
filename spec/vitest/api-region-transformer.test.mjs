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
import terraform from "shiki/langs/terraform.mjs";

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
    langs: [fish, python, yaml, terraform],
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
  test("is found and evaluated from shiki.rb", () => {
    expect(typeof highlight).toBe("function");
    expect(highlight.length).toBe(3);
  });
});

describe("a Konnect region host gains an api-region span", () => {
  const marked = [
    {
      name: "marks the region in a scheme-led host",
      code: "curl -s https://us.api.konghq.com/v2/control-planes",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the region in a single-quoted bare host",
      code: "export KONNECT_CONTROL_PLANE_URL='us.api.konghq.com'",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the region in a double-quoted bare host",
      code: 'serverURL: "us.api.konghq.com"',
      lang: "yaml",
      labels: ["us"],
    },
    {
      name: "marks the region in a quoted URL",
      code: 'x: "https://us.api.konghq.com"',
      lang: "yaml",
      labels: ["us"],
    },
    {
      name: "marks the region in a URL nested in a longer value",
      code: "url: '${OPENMETER_URL:https://us.api.konghq.com}/v3/openmeter/events'",
      lang: "yaml",
      labels: ["us"],
    },
    {
      name: "marks each of two hosts on one line",
      code: "curl https://us.api.konghq.com https://us.api.konghq.com/v2",
      lang: "sh",
      labels: ["us", "us"],
    },
    {
      name: "marks the region in a line that also names another region code",
      code: "curl https://us.api.konghq.com https://eu.api.konghq.com",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the region when the URL starts the line",
      code: "  https://us.api.konghq.com/v2/control-planes",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the region when the URL ends a continued line",
      code: "  https://us.api.konghq.com/v2/control-planes \\\n    -H 'Content-Type: application/json'",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the region on a continuation line",
      code: "curl -s \\\n  https://us.api.konghq.com/v2",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the region in an unquoted URL after an equals sign",
      code: "export KONNECT_CONTROL_PLANE_URL=https://us.api.konghq.com",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the region when the fence language is text",
      code: "url=https://us.api.konghq.com/v2/portals",
      lang: "text",
      labels: ["us"],
    },
    {
      name: "marks the region in a bare host with no scheme or quote",
      code: "serverURL: us.api.konghq.com",
      lang: "yaml",
      labels: ["us"],
    },
    {
      name: "marks the region inside a mismatched quote pair",
      code: "x: 'us.api.konghq.com\"",
      lang: "yaml",
      labels: ["us"],
    },
    {
      name: "marks the region inside a bash apply command",
      code: "          serverURL: us.api.konghq.com' | kubectl apply -f -",
      lang: "bash",
      labels: ["us"],
    },
    {
      name: "marks the region in an indented bare host",
      code: "    serverURL: us.api.konghq.com",
      lang: "bash",
      labels: ["us"],
    },
  ];

  test.each(marked)("$name", async ({ code, lang, labels }) => {
    const html = await render(code, lang);

    expect(regionLabels(html)).toEqual(labels);
    expect(visibleText(html)).toBe(code);
  });
});

describe("no other host gains an api-region span", () => {
  const unmarked = [
    {
      name: "leaves the au region code literal",
      code: "curl -s https://au.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves the eu region code literal",
      code: "curl -s https://eu.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves the in region code literal",
      code: "curl -s https://in.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves an uppercase region code literal",
      code: "curl -s https://US.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves the region placeholder literal",
      code: "curl -s https://{region}.api.konghq.com/v2",
      lang: "sh",
    },
    {
      name: "leaves a quoted region placeholder literal",
      code: "x: '{region}.api.konghq.com'",
      lang: "yaml",
    },
    {
      name: "leaves the global host literal",
      code: "curl -s https://global.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves a kic subdomain of a region literal",
      code: "curl -s https://us.kic.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves a quoted kic subdomain of a region literal",
      code: 'apiHostname: "us.kic.api.konghq.com"',
      lang: "yaml",
    },
    {
      name: "leaves a tenant subdomain of a region literal",
      code: "curl -s https://abc123456789.portal-preview.us.api.konghq.com/login",
      lang: "sh",
    },
    {
      name: "leaves a quoted tenant subdomain of a region literal",
      code: 'x: "abc.portal-preview.us.api.konghq.com"',
      lang: "yaml",
    },
    {
      name: "leaves a region variable literal",
      code: "curl -s https://$KONNECT_REGION.api.konghq.com/v1",
      lang: "sh",
    },
    {
      name: "leaves a region variable template literal",
      code: "curl -s https://${var.region}.api.konghq.com/v1",
      lang: "sh",
    },
    {
      name: "leaves an svc subdomain of a region literal",
      code: "curl -s https://us.svc.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves a mesh host literal",
      code: "grpcs://$KONNECT_REGION.mesh.sync.konghq.com:443",
      lang: "yaml",
    },
    {
      name: "leaves a host that continues past the domain literal",
      code: "curl -s https://us.api.konghq.com.au/x",
      lang: "sh",
    },
    {
      name: "leaves a host whose domain continues literal",
      code: "curl -s https://us.api.konghq.community",
      lang: "sh",
    },
    {
      name: "leaves a label at the tail of a longer name literal",
      code: "curl -s https://myserverus.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves a label joined to a word by an underscore literal",
      code: "curl -s https://foo_us.api.konghq.com",
      lang: "sh",
    },
    {
      name: "leaves a label whose domain continues through an underscore literal",
      code: "apiHostname: us.api.konghq.com_x",
      lang: "yaml",
    },
    {
      name: "leaves a host before a full stop literal",
      code: "curl -s https://us.api.konghq.com.",
      lang: "sh",
    },
    {
      name: "leaves a bare host before a full stop literal",
      code: "apiHostname: us.api.konghq.com.",
      lang: "yaml",
    },
  ];

  test.each(unmarked)("$name", async ({ code, lang }) => {
    const html = await render(code, lang);

    expect(regionLabels(html)).toEqual([]);
    expect(visibleText(html)).toBe(code);
  });
});

describe("the region export line gains an api-region span", () => {
  const marked = [
    {
      name: "marks the export line in a sh fence",
      code: "export KONNECT_REGION='us'",
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks the export line in a bash fence",
      code: "export KONNECT_REGION='us'",
      lang: "bash",
      labels: ["us"],
    },
    {
      name: "marks only the export line in the two-line prereq fence",
      code: "export KONNECT_TOKEN='YOUR_KONNECT_PAT'\nexport KONNECT_REGION='us'",
      lang: "bash",
      labels: ["us"],
    },
  ];

  test.each(marked)("$name", async ({ code, lang, labels }) => {
    const html = await render(code, lang);

    expect(regionLabels(html)).toEqual(labels);
    expect(visibleText(html)).toBe(code);
  });
});

describe("no other export line gains an api-region span", () => {
  const unmarked = [
    {
      name: "leaves another region code in an export line literal",
      code: "export KONNECT_REGION='eu'",
    },
    {
      name: "leaves a double-quoted export line literal",
      code: 'export KONNECT_REGION="us"',
    },
    {
      name: "leaves an export line with a trailing comment literal",
      code: "export KONNECT_REGION='us' # note",
    },
    {
      name: "leaves an indented export line literal",
      code: "  export KONNECT_REGION='us'",
    },
    {
      name: "leaves an unquoted export line literal",
      code: "export KONNECT_REGION=us",
    },
  ];

  test.each(unmarked)("$name", async ({ code }) => {
    const html = await render(code, "sh");

    expect(regionLabels(html)).toEqual([]);
    expect(visibleText(html)).toBe(code);
  });
});

describe("a control_plane_geo field gains an api-region span", () => {
  const marked = [
    {
      name: "marks a quoted field with a trailing comma",
      code: `curl --json '{\n    "control_plane_geo": "us",\n    "name": "cp"\n  }'`,
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks a quoted field with no trailing comma",
      code: `curl --json '{\n    "control_plane_geo": "us"\n  }'`,
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks a quoted field followed by another property on the same line",
      code: `curl --json '{"control_plane_geo": "us", "name": "cp"}'`,
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks a field nested inside an owner object",
      code: `curl --json '{\n    "owner": {\n      "kind": "control-plane",\n      "control_plane_geo": "us"\n    }\n  }'`,
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks a single-quoted field on one line",
      code: `curl --json '{"control_plane_geo": "us"}'`,
      lang: "sh",
      labels: ["us"],
    },
    {
      name: "marks a field and a host on one line with two spans",
      code: `{"control_plane_geo": "us"} https://us.api.konghq.com/v2`,
      lang: "text",
      labels: ["us", "us"],
    },
    {
      name: "marks an unquoted field that ends the line",
      code: `control_plane_geo: us`,
      lang: "text",
      labels: ["us"],
    },
    {
      name: "marks an unquoted field before a trailing comma",
      code: `control_plane_geo: us,`,
      lang: "text",
      labels: ["us"],
    },
    {
      name: "marks an unquoted field before a closing brace",
      code: `control_plane_geo: us}`,
      lang: "text",
      labels: ["us"],
    },
    {
      name: "marks a quoted field followed only by a space and a brace",
      code: `{"control_plane_geo": "us" }`,
      lang: "text",
      labels: ["us"],
    },
    {
      name: "marks the field in the managed-cache owner body",
      code: `curl --json '{\n  "name": "managed-cache",\n  "owner": {\n    "kind": "control-plane",\n    "control_plane_id": "$CONTROL_PLANE_ID",\n    "control_plane_geo": "us"\n  }\n}'`,
      lang: "sh",
      labels: ["us"],
    },
  ];

  test.each(marked)("$name", async ({ code, lang, labels }) => {
    const html = await render(code, lang);

    expect(regionLabels(html)).toEqual(labels);
    expect(visibleText(html)).toBe(code);
  });
});

describe("no other control_plane_geo value gains an api-region span", () => {
  const unmarked = [
    {
      name: "leaves the eu region code literal",
      code: `curl --json '{\n  "control_plane_geo": "eu"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves the au region code literal",
      code: `curl --json '{\n  "control_plane_geo": "au"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves the region placeholder literal",
      code: `curl --json '{\n  "control_plane_geo": "{region}"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves the region variable literal",
      code: `curl --json '{\n  "control_plane_geo": "$REGION"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves a provider region that begins with the label literal",
      code: `curl --json '{\n  "control_plane_geo": "us-east-2"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves a dataplane group region literal",
      code: `curl --json '{\n  "dataplane_groups": [\n    {\n      "region": "us"\n    }\n  ]\n}'`,
      lang: "sh",
    },
    {
      name: "leaves a longer value that begins with the label literal",
      code: `curl --json '{\n  "control_plane_geo": "us and more"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves a longer value that begins with the label and a comma literal",
      code: `curl --json '{\n  "control_plane_geo": "us, extra"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves an unquoted longer value that begins with the label literal",
      code: "control_plane_geo: us and more",
      lang: "text",
    },
    {
      name: "leaves a key that contains the field name literal",
      code: `curl --json '{\n  "x_control_plane_geo_y": "us"\n}'`,
      lang: "sh",
    },
    {
      name: "leaves the Terraform form literal",
      code: `resource "konnect_cloud_gateway_addon" "managed_cache" {\n  owner = {\n    control_plane = {\n      control_plane_geo = var.region\n    }\n  }\n}`,
      lang: "terraform",
    },
    {
      name: "leaves a bare field line in a fish fence literal",
      code: `"control_plane_geo": "us",`,
      lang: "sh",
    },
    {
      name: "leaves a field line in a yaml fence literal",
      code: `"control_plane_geo": "us",`,
      lang: "yaml",
    },
    {
      name: "leaves an unquoted yaml field literal",
      code: "control_plane_geo: us",
      lang: "yaml",
    },
  ];

  test.each(unmarked)("$name", async ({ code, lang }) => {
    const html = await render(code, lang);

    expect(regionLabels(html)).toEqual([]);
    expect(visibleText(html)).toBe(code);
  });

  test("leaves the field unmarked when the mark flag is false", async () => {
    const code = `curl --json '{\n  "control_plane_geo": "us"\n}'`;

    const marked = await highlight(code, "sh", "test-block", true);
    const skipped = await highlight(code, "sh", "test-block", false);

    expect(regionLabels(marked)).toEqual(["us"]);
    expect(regionLabels(skipped)).toEqual([]);
    expect(visibleText(skipped)).toBe(code);
  });
});

describe("an unquoted host in a tokenizer-split fence stays literal (known gap)", () => {
  const cases = [
    {
      name: "leaves an unquoted host literal in a python fence",
      code: "https://us.api.konghq.com/v2/control-planes",
    },
    {
      name: "leaves an unquoted host after an equals sign literal in a python fence",
      code: "url = https://us.api.konghq.com/v2/control-planes",
    },
  ];

  test.each(cases)("$name", async ({ code }) => {
    const html = await render(code, "python");

    expect(regionLabels(html)).toEqual([]);
    expect(visibleText(html)).toBe(code);
  });

  test("marks a quoted host in a python fence", async () => {
    const code = 'url = "https://us.api.konghq.com/v2"';
    const html = await render(code, "python");

    expect(regionLabels(html)).toEqual(["us"]);
    expect(visibleText(html)).toBe(code);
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

  test("leaves the export line unmarked when the mark flag is false", async () => {
    const code = "export KONNECT_REGION='us'";

    const marked = await highlight(code, "sh", "test-block", true);
    const skipped = await highlight(code, "sh", "test-block", false);

    expect(regionLabels(marked)).toEqual(["us"]);
    expect(regionLabels(skipped)).toEqual([]);
    expect(visibleText(skipped)).toBe(code);
  });
});
