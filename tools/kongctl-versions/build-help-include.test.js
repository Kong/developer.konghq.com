import { test } from "node:test";
import assert from "node:assert/strict";

import { buildHelpInclude } from "./extract-help.js";

const FENCE = "```";
const TRAILING_SPACES = "   ";
const TAB = "\t";

test("wraps a help body in a tagged ansi fence", () => {
  const helpText = `Usage:
  kongctl apply konnect [flags]

Flags:
  -h, --help   help for konnect`;

  assert.equal(
    buildHelpInclude(helpText),
    `${FENCE}ansi
Usage:
  kongctl apply konnect [flags]

Flags:
  -h, --help   help for konnect
${FENCE}
{:.no-copy-code}`,
  );
});

test("keeps the help body verbatim, trailing whitespace included", () => {
  const helpText = `Usage:
  kongctl get apis${TRAILING_SPACES}

${TAB}indented with a tab`;

  assert.equal(
    buildHelpInclude(helpText),
    `${FENCE}ansi
Usage:
  kongctl get apis${TRAILING_SPACES}

${TAB}indented with a tab
${FENCE}
{:.no-copy-code}`,
  );
});
