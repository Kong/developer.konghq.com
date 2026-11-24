import { test } from "node:test";
import assert from "node:assert/strict";

import { buildHelpInclude } from "../lib/tool-versions.js";

const FENCE = "```";
const TRAILING_SPACES = "   ";
const TAB = "\t";
const LIQUID_INTERPOLATION = '${{ env "KONG_ADDR" }}';

test("wraps a help body in a tagged ansi fence", () => {
  const help = `Usage:
  kongctl apply konnect [flags]

Flags:
  -h, --help   help for konnect`;

  assert.equal(
    buildHelpInclude({ help, fence: `${FENCE}ansi` }),
    `${FENCE}ansi
Usage:
  kongctl apply konnect [flags]

Flags:
  -h, --help   help for konnect
${FENCE}
{:.no-copy-code}`,
  );
});

test("escapes a Liquid interpolation sequence inside the fence", () => {
  const help = `Usage:
  kongctl get konnect --addr ${LIQUID_INTERPOLATION}`;

  assert.equal(
    buildHelpInclude({ help, fence: `${FENCE}ansi` }),
    `${FENCE}ansi
Usage:
  kongctl get konnect --addr {% raw %}${LIQUID_INTERPOLATION}{% endraw %}
${FENCE}
{:.no-copy-code}`,
  );
});

test("keeps the help body verbatim, trailing whitespace included", () => {
  const help = `Usage:
  kongctl get apis${TRAILING_SPACES}

${TAB}indented with a tab`;

  assert.equal(
    buildHelpInclude({ help, fence: `${FENCE}ansi` }),
    `${FENCE}ansi
Usage:
  kongctl get apis${TRAILING_SPACES}

${TAB}indented with a tab
${FENCE}
{:.no-copy-code}`,
  );
});
