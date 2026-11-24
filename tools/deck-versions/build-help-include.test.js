import { test } from "node:test";
import assert from "node:assert/strict";

import { buildHelpInclude } from "../lib/tool-versions.js";

const FENCE = "```";
const TRAILING_SPACES = "   ";
const TAB = "\t";
const LIQUID_INTERPOLATION = '${{ env "KONG_ADDR" }}';

test("wraps a help body in a tagged ansi fence", () => {
  const help = `Usage:
  deck file openapi2mcp [flags]

Flags:
  -h, --help   help for openapi2mcp`;

  assert.equal(
    buildHelpInclude({ help, fence: `${FENCE}ansi` }),
    `${FENCE}ansi
Usage:
  deck file openapi2mcp [flags]

Flags:
  -h, --help   help for openapi2mcp
${FENCE}
{:.no-copy-code}`,
  );
});

test("escapes a Liquid interpolation sequence inside the fence", () => {
  const help = `Usage:
  deck gateway dump --kong-addr ${LIQUID_INTERPOLATION}`;

  assert.equal(
    buildHelpInclude({ help, fence: `${FENCE}ansi` }),
    `${FENCE}ansi
Usage:
  deck gateway dump --kong-addr {% raw %}${LIQUID_INTERPOLATION}{% endraw %}
${FENCE}
{:.no-copy-code}`,
  );
});

test("keeps the help body verbatim, trailing whitespace included", () => {
  const help = `Usage:
  deck file lint${TRAILING_SPACES}

${TAB}indented with a tab`;

  assert.equal(
    buildHelpInclude({ help, fence: `${FENCE}ansi` }),
    `${FENCE}ansi
Usage:
  deck file lint${TRAILING_SPACES}

${TAB}indented with a tab
${FENCE}
{:.no-copy-code}`,
  );
});
