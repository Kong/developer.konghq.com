import { exec as execCb } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';
import { writeHelpTree, pruneStalePages, buildCobraCommandTree, isEntryModule } from '../lib/tool-versions.js';

const execAsync = promisify(execCb);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function buildCommandTree({ exec = execAsync } = {}) {
  return buildCobraCommandTree({ exec, command: 'kong-harnesses', maxDepth: 1 });
}

async function main() {
  const includesDir = path.resolve(__dirname, '../../app/_includes/kong-harnesses/help');
  const docsDir = path.resolve(__dirname, '../../app/kong-harnesses');

  const tree = await buildCommandTree();
  writeHelpTree({ tree, includesDir, fence: '```ansi' });

  const removedPages = pruneStalePages({
    docsDir,
    includesDir,
    includePattern: /{%\s*include_cached\s+kong-harnesses\/help\/([^\s%]+)\s*%}/g,
  });
  console.log(`Removed ${removedPages} stale kong-harnesses docs pages`);
}

const isEntry = isEntryModule(import.meta.url, process.argv[1]);
if (isEntry) {
  main().catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  });
}
