// Owns the export-assignment persistence contract for doc-sourced commands.
//
// Commands that assign a variable from a command substitution (e.g.
// `export ID="$(kongctl get ...)"`) or from a plain literal (e.g.
// `export NAME=value`, `export DIR="$PWD/demo"`) run in a throwaway
// `bash -c` exec, so the variable evaporates before the next step reads it.
// buildPersistCommand wraps the original command verbatim and, on success,
// appends the resulting value to /env-vars.sh base64-encoded. docker-helper.js
// getLiveEnv decodes such a `NAME_BASE64` entry when it is the last writer of
// NAME in the file, so a persisted value wins over the plain placeholder it
// replaces, while a plain entry written later (by a later step, or a later
// instruction file) wins - the same resolution `source` performs. See
// instructions/env-vars.js.
// The line format lives in base64EnvLine; docker-helper.js setEnvVariable uses
// the same formatter, so the file convention has a single owner.

const ASSIGNMENT_FROM_SUBSTITUTION =
  /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*["']?\$\(/;
const LITERAL_EXPORT = /^\s*export\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/;

export const SUBSTITUTION = "substitution";
export const LITERAL = "literal";

// Every line can start a substitution assignment, because a doc block may
// export several variables in one command (the control-plane and config-store
// ID fetch blocks do). A line that merely continues a previous command, or
// carries a YAML payload, never matches: the assignment must start the line.
function substitutionAssignments(cmd) {
  const assignments = [];
  for (const line of cmd.split("\n")) {
    const match = line.match(ASSIGNMENT_FROM_SUBSTITUTION);
    if (match && !assignments.some((a) => a.name === match[1])) {
      assignments.push({ name: match[1], shape: SUBSTITUTION });
    }
  }
  return assignments;
}

function scanLine(line, openQuote) {
  let quote = openQuote;
  let escaped = false;
  const heredocs = [];
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
      i++;
      continue;
    }
    if (quote === "'") {
      if (ch === "'") quote = null;
      i++;
      continue;
    }
    if (quote === '"') {
      if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        quote = null;
      }
      i++;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      i++;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      i++;
      continue;
    }
    if (ch === "<" && line[i + 1] === "<") {
      let j = i + 2;
      if (line[j] === "-") j++;
      while (line[j] === " " || line[j] === "\t") j++;
      let delimiterQuote = null;
      if (line[j] === "'" || line[j] === '"') {
        delimiterQuote = line[j];
        j++;
      }
      const start = j;
      if (delimiterQuote) {
        while (j < line.length && line[j] !== delimiterQuote) j++;
        if (j < line.length) {
          heredocs.push({
            delimiter: line.slice(start, j),
            stripTabs: line[i + 2] === "-",
          });
          j++;
        }
      } else {
        while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
        if (j > start) {
          heredocs.push({
            delimiter: line.slice(start, j),
            stripTabs: line[i + 2] === "-",
          });
        }
      }
      i = j;
      continue;
    }
    i++;
  }
  return { quote, continued: escaped, heredocs };
}

// A literal assignment is read from every statement line behind the `export`
// keyword. A heredoc body, a quoted multi-line payload, or a continuation line
// is not a statement, so the scanner tracks them and skips their lines. The
// value is never inspected beyond its shape, so `$PWD`, a tilde or nested
// quoting all resolve in the shell that just set the variable.
function literalAssignments(cmd) {
  const assignments = [];
  let quote = null;
  let continued = false;
  const heredocs = [];
  for (const line of cmd.split("\n")) {
    if (heredocs.length > 0) {
      const { delimiter, stripTabs } = heredocs[0];
      const candidate = stripTabs ? line.replace(/^\t+/, "") : line;
      if (candidate === delimiter) {
        heredocs.shift();
      }
      continue;
    }
    const inContinuation = continued || quote !== null;
    const scanned = scanLine(line, quote);
    quote = scanned.quote;
    continued = scanned.continued;
    heredocs.push(...scanned.heredocs);
    if (inContinuation) continue;
    if (ASSIGNMENT_FROM_SUBSTITUTION.test(line)) continue;
    const match = line.match(LITERAL_EXPORT);
    if (match && !assignments.some((a) => a.name === match[1])) {
      assignments.push({ name: match[1], shape: LITERAL });
    }
  }
  return assignments;
}

export function parseAssignments(cmd) {
  if (typeof cmd !== "string") {
    return [];
  }
  const assignments = substitutionAssignments(cmd);
  for (const literal of literalAssignments(cmd)) {
    if (!assignments.some((a) => a.name === literal.name)) {
      assignments.push(literal);
    }
  }
  return assignments;
}

export function parseExportAssignments(cmd) {
  return parseAssignments(cmd).map((assignment) => assignment.name);
}

export function parseExportAssignment(cmd) {
  return parseExportAssignments(cmd)[0] ?? null;
}

// The single owner of the /env-vars.sh _BASE64 line format. quotedValue is the
// value already wrapped in whatever quoting the caller needs: a literal base64
// string in double quotes (setEnvVariable encodes in Node), or an escaped
// in-shell expression inside a double-quoted echo (buildPersistCommand defers
// encoding to the executing shell).
export function base64EnvLine(name, quotedValue) {
  return `export ${name}_BASE64=${quotedValue}`;
}

export function buildPersistCommand(cmd, names, requireNonEmpty = []) {
  // names is an array of assignment names (or a single name string).
  const nameList = Array.isArray(names) ? names : [names];
  const persistLines = nameList.map((name) => {
    const inShellValue = `\\"$(printf %s "$${name}" | base64 -w0)\\"`;
    return `  echo "${base64EnvLine(name, inShellValue)}" >> /env-vars.sh`;
  });
  const emptyGuards = requireNonEmpty.map((name) =>
    [
      `if [ "$__doc_cmd_status" -eq 0 ] && [ -z "$${name}" ]; then`,
      `  echo "${name} resolved to an empty value" >&2`,
      "  __doc_cmd_status=1",
      "fi",
    ].join("\n"),
  );
  return [
    cmd,
    "__doc_cmd_status=$?",
    ...emptyGuards,
    'if [ "$__doc_cmd_status" -eq 0 ]; then',
    ...persistLines,
    "fi",
    'exit "$__doc_cmd_status"',
  ].join("\n");
}
