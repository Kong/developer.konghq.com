import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

import { isEntryModule } from '../../lib/tool-versions.js';

const SCRIPT = fileURLToPath(new URL('./entry-module.test.js', import.meta.url));
const MODULE_URL = pathToFileURL(SCRIPT).href;

test('recognises the module as its own entry when invoked directly', () => {
  assert.equal(isEntryModule(MODULE_URL, SCRIPT), true);
});

test('recognises the module as its own entry through a symlinked directory', () => {
  const realDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tool-entry-')));
  const linkDir = `${realDir}-link`;
  const script = path.join(realDir, 'extract-help.js');

  fs.writeFileSync(script, '');
  fs.symlinkSync(realDir, linkDir);

  try {
    assert.equal(isEntryModule(pathToFileURL(script).href, path.join(linkDir, 'extract-help.js')), true);
  } finally {
    fs.rmSync(linkDir, { force: true });
    fs.rmSync(realDir, { recursive: true, force: true });
  }
});

test('does not treat an import as the entry module', () => {
  assert.equal(isEntryModule(MODULE_URL, undefined), false);
  assert.equal(isEntryModule(MODULE_URL, path.join(path.dirname(SCRIPT), 'other.js')), false);
  assert.equal(isEntryModule(MODULE_URL, path.join(path.dirname(SCRIPT), 'missing.js')), false);
});
