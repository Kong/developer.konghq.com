import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { buildHelpInclude, isEntryModule } from "./extract-help.js";

const FENCE = "```";
const TRAILING_SPACES = "   ";
const TAB = "\t";
const SCRIPT = fileURLToPath(new URL("./extract-help.js", import.meta.url));
const TEST_SCRIPT = fileURLToPath(new URL("./build-help-include.test.js", import.meta.url));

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

test("recognises the module as its own entry when invoked directly", () => {
  assert.equal(isEntryModule(pathToFileURL(SCRIPT).href, SCRIPT), true);
});

test("recognises the module as its own entry through a symlinked directory", () => {
  const realDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "kongctl-entry-")));
  const linkDir = `${realDir}-link`;
  const script = path.join(realDir, "extract-help.js");

  fs.writeFileSync(script, "");
  fs.symlinkSync(realDir, linkDir);

  try {
    assert.equal(
      isEntryModule(pathToFileURL(script).href, path.join(linkDir, "extract-help.js")),
      true,
    );
  } finally {
    fs.rmSync(linkDir, { force: true });
    fs.rmSync(realDir, { recursive: true, force: true });
  }
});

test("does not treat an import as the entry module", () => {
  assert.equal(isEntryModule(pathToFileURL(SCRIPT).href, undefined), false);
  assert.equal(isEntryModule(pathToFileURL(SCRIPT).href, TEST_SCRIPT), false);
  assert.equal(isEntryModule(pathToFileURL(SCRIPT).href, path.join(path.dirname(SCRIPT), "missing.js")), false);
});

