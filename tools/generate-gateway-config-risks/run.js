import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DESTINATION = path.join(REPO_ROOT, 'app/_config-risks/gateway/config-risks.json');

function fail(message) {
  console.error(message);
  process.exit(1);
}

function flag(argv, name, fallback) {
  const index = argv.indexOf(name);
  if (index === -1 || argv[index + 1] === undefined) return fallback;
  return argv[index + 1];
}

const argv = process.argv.slice(2);
const source = path.resolve(
  process.cwd(),
  flag(argv, '--path', '../kong-ee'),
  flag(argv, '--source', 'autodoc/config_risk/config-risks.json'),
);

if (!fs.existsSync(source)) {
  fail(`No configuration risk rules found at ${source}. Check the --path and --source values.`);
}

let text;
try {
  text = fs.readFileSync(source, 'utf8');
} catch (error) {
  fail(`Cannot read the configuration risk rules at ${source}: ${error.message}`);
}

try {
  JSON.parse(text);
} catch (error) {
  fail(`The configuration risk rules at ${source} are not valid JSON: ${error.message}`);
}

try {
  fs.mkdirSync(path.dirname(DESTINATION), { recursive: true });
  fs.copyFileSync(source, DESTINATION);
} catch (error) {
  fail(`Cannot write ${DESTINATION} from ${source}: ${error.message}`);
}

console.log(`Read ${source}`);
console.log(`Wrote ${DESTINATION}`);
