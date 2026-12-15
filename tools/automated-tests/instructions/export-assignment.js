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
const LITERAL_EXPORT = /^\s*export\s+([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/;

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

// A literal assignment is read from the first line only, and only behind the
// `export` keyword. That is what keeps a heredoc body from being mistaken for
// an assignment the command never made: a `cat <<'EOF'` block whose body holds
// `export FOO=bar` is a plain command, because its first line is not one.
// The value is never inspected beyond its shape, so `$PWD`, a tilde or nested
// quoting all resolve in the shell that just set the variable.
function literalAssignment(cmd) {
  const match = cmd.split("\n")[0].match(LITERAL_EXPORT);
  if (match && match[2].trimStart().startsWith("$(")) {
    return null;
  }
  return match ? { name: match[1], shape: LITERAL } : null;
}

export function parseAssignments(cmd) {
  if (typeof cmd !== "string") {
    return [];
  }
  const assignments = substitutionAssignments(cmd);
  const literal = literalAssignment(cmd);
  if (literal && !assignments.some((a) => a.name === literal.name)) {
    assignments.push(literal);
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

// A command that assigns from a substitution reports the status of the
// assignment, not of the substituted command, so `export TOKEN="$(wget ...)"`
// exits 0 even when `wget` failed and left TOKEN empty. The empty value is the
// only signal that the command has not really succeeded, and without a guard a
// retried step stops after one attempt and every later step reads a blank
// value. `requireNonEmpty` names the variables whose emptiness must fail the
// command, so the runner retries them.
export function buildPersistCommand(cmd, names, requireNonEmpty = []) {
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
