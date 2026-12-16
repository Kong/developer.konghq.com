import { test } from "node:test";
import assert from "node:assert/strict";

import {
  parseAssignments,
  parseExportAssignment,
  parseExportAssignments,
  buildPersistCommand,
  LITERAL,
  SUBSTITUTION,
} from "../instructions/export-assignment.js";

import { executeDocCommand } from "../docker-helper.js";

function recordingExec(calls) {
  return async (container, command, displayCmd) => {
    calls.push([command, displayCmd]);
    return { exitCode: 0, output: "" };
  };
}

test("detects export with quoted command substitution", () => {
  const cmd = `export CONSUMER_ID="$(kongctl get ai-gateway consumers \\
  --gateway-id "$AI_GATEWAY_ID" kong-air \\
  --output json --jq '.id' --jq-raw-output \\
  --pat "$KONNECT_TOKEN")"`;
  assert.equal(parseExportAssignment(cmd), "CONSUMER_ID");
});

test("detects bare assignment with command substitution", () => {
  assert.equal(parseExportAssignment(`TOKEN=$(curl -s -X POST \\
  http://localhost:8000/routes)`), "TOKEN");
});

test("detects single-line unquoted substitution", () => {
  assert.equal(
    parseExportAssignment("export EVENT_TIME=$(date -u +%Y-%m-%dT%H:%M:%SZ)"),
    "EVENT_TIME",
  );
});

test("detects indented assignment from extracted doc block", () => {
  assert.equal(
    parseExportAssignment('   export PROXY_IP=$(kubectl get gateway kong -n kong -o jsonpath=\'{.status.addresses[0].value}\')'),
    "PROXY_IP",
  );
});

test("detects a plain literal export on the first line", () => {
  assert.equal(parseExportAssignment("export GREETING=hello"), "GREETING");
  assert.equal(
    parseExportAssignment('export KONG_MESH_ADMIN_URL=http://127.0.0.1:25681'),
    "KONG_MESH_ADMIN_URL",
  );
});

test("classifies a literal whose value the shell must expand as a literal", () => {
  assert.deepEqual(parseAssignments('export DEMO_DIR="$PWD/demo"'), [
    { name: "DEMO_DIR", shape: LITERAL },
  ]);
  assert.deepEqual(parseAssignments("export KONG_MESH_CP=http://127.0.0.1:25681"), [
    { name: "KONG_MESH_CP", shape: LITERAL },
  ]);
  assert.deepEqual(parseAssignments('export TOKEN="$(curl -s http://x)"'), [
    { name: "TOKEN", shape: SUBSTITUTION },
  ]);
});

test("a bare assignment without the export keyword is not detected", () => {
  assert.equal(parseExportAssignment("GREETING=hello"), null);
  assert.deepEqual(parseAssignments("DEMO_DIR=/tmp/demo"), []);
});

test("a heredoc body is not read as an assignment", () => {
  const cmd = `cat > /tmp/setup.sh <<'EOF'
export FOO=bar
EOF`;
  assert.deepEqual(parseAssignments(cmd), []);
  assert.equal(parseExportAssignment(cmd), null);
});

test("a continuation line is not read as a literal assignment", () => {
  const cmd = `docker run \\
  --name x \\
  export FOO=bar`;
  assert.deepEqual(parseAssignments(cmd), []);
});

test("every literal export line in a multi-assignment block is detected", () => {
  const cmd = `export CONTROL_PLANE_URL="grpcs://$KONNECT_REGION.mesh.sync.konghq.com:443"
export MESH_INSTALL_DIR="$PWD/kong-mesh-zone"
mkdir -p "$MESH_INSTALL_DIR"`;
  assert.deepEqual(parseAssignments(cmd), [
    { name: "CONTROL_PLANE_URL", shape: LITERAL },
    { name: "MESH_INSTALL_DIR", shape: LITERAL },
  ]);
});

test("a substitution export is not also classified as literal", () => {
  const cmd = `export KONNECT_REGION='us'
export TOKEN="$(curl -s http://x)"`;
  assert.deepEqual(parseAssignments(cmd), [
    { name: "TOKEN", shape: SUBSTITUTION },
    { name: "KONNECT_REGION", shape: LITERAL },
  ]);
});

test("a literal export after a heredoc body is detected", () => {
  const cmd = `cat <<'EOF' > config.yaml
kind: Config
EOF
export MESH_INSTALL_DIR="$PWD/kong-mesh-zone"`;
  assert.deepEqual(parseAssignments(cmd), [
    { name: "MESH_INSTALL_DIR", shape: LITERAL },
  ]);
});

test("a quoted multi-line payload assigns only its own variable", () => {
  const cmd = `export LICENSE="line one
export FOO=bar
line three"`;
  assert.deepEqual(parseAssignments(cmd), [{ name: "LICENSE", shape: LITERAL }]);
});

test("rejects non-assignment commands", () => {
  assert.equal(parseExportAssignment("curl -s http://localhost:8000/routes"), null);
  assert.equal(parseExportAssignment("deck gateway dump -o /tmp/kong.yaml"), null);
});

test("rejects commands where assignment is not first", () => {
  assert.equal(
    parseExportAssignment("echo hello && export TOKEN=$(curl -s http://x)"),
    null,
  );
});

test("wrapper chains original command verbatim and persists base64 value", () => {
  const cmd = 'export FOO="$(printf abc123)"';
  const wrapped = buildPersistCommand(cmd, "FOO");
  assert.ok(wrapped.startsWith(cmd), "original command must come first, unmodified");
  const persistLines = wrapped.slice(cmd.length);
  assert.match(persistLines, /FOO_BASE64/);
  assert.match(persistLines, /printf %s "\$FOO" \| base64 -w0/);
  assert.match(persistLines, />> \/env-vars\.sh/);
});

test("wrapper keeps multiline continuation command intact and exits with its status", () => {
  const cmd = `export CONSUMER_ID="$(kongctl get ai-gateway consumers \\
  --gateway-id "$AI_GATEWAY_ID" kong-air \\
  --output json --jq '.id' --jq-raw-output \\
  --pat "$KONNECT_TOKEN")"`;
  const wrapped = buildPersistCommand(cmd, "CONSUMER_ID");
  assert.ok(wrapped.includes(cmd), "multiline command must be embedded verbatim");
  assert.match(wrapped, /exit "\$__doc_cmd_status"/);
});

test("wrapper produces the exact expected script for a single-line command", () => {
  const cmd = 'export TOKEN="$(curl -s http://x)"';
  assert.equal(
    buildPersistCommand(cmd, "TOKEN"),
    [
      cmd,
      "__doc_cmd_status=$?",
      'if [ "$__doc_cmd_status" -eq 0 ]; then',
      '  echo "export TOKEN_BASE64=\\"$(printf %s "$TOKEN" | base64 -w0)\\"" >> /env-vars.sh',
      "fi",
      'exit "$__doc_cmd_status"',
    ].join("\n"),
  );
});

test("wrapper bakes the computed value into the env file line", () => {
  const wrapped = buildPersistCommand('export TOKEN="$(curl -s http://x)"', "TOKEN");
  // The echo is double-quoted, so the substitution is evaluated once here in the
  // shell where $TOKEN was just set; the env file receives the literal base64
  // value and never re-evaluates at getLiveEnv source time.
  assert.match(wrapped, /echo "export TOKEN_BASE64=\\\x22\$\(printf %s "\$TOKEN" \| base64 -w0\)\\\x22"/);
});

test("executeDocCommand wraps assignment commands for persistence", async () => {
  const calls = [];
  const cmd = 'export FOO="$(printf abc123)"';
  await executeDocCommand({}, cmd, { exec: recordingExec(calls), skip: new Set() });
  assert.equal(calls.length, 1);
  assert.ok(
    calls[0][0].startsWith("set -eo pipefail\n"),
    "wrapped script must start with the errexit/pipefail guard",
  );
  assert.match(calls[0][0], /FOO_BASE64/);
  assert.match(calls[0][0], />> \/env-vars\.sh/);
  assert.equal(calls[0][1], cmd, "failures must report the original doc command");
});

test("executeDocCommand wraps a literal export for persistence", async () => {
  const calls = [];
  const cmd = "export GREETING=hello";
  await executeDocCommand({}, cmd, { exec: recordingExec(calls), skip: new Set() });
  assert.equal(calls.length, 1);
  assert.ok(
    calls[0][0].startsWith("set -eo pipefail\n"),
    "wrapped script must start with the errexit/pipefail guard",
  );
  assert.match(calls[0][0], /GREETING_BASE64/);
  assert.equal(calls[0][1], cmd, "failures must report the original doc command");
});

test("executeDocCommand persists the value the shell resolved, not the source text", async () => {
  const calls = [];
  await executeDocCommand({}, 'export DEMO_DIR="$PWD/demo"', { exec: recordingExec(calls), skip: new Set() });
  assert.equal(calls.length, 1);
  assert.match(calls[0][0], /echo "export DEMO_DIR_BASE64=\\"/);
  assert.match(
    calls[0][0],
    /printf %s "\$DEMO_DIR" \| base64 -w0/,
    "the base64 is computed from the variable after the shell set it",
  );
  assert.equal(
    calls[0][0].includes("$PWD/demo"),
    true,
    "the command runs verbatim, so the shell expands $PWD itself",
  );
});

test("executeDocCommand runs an exported skip-listed name without persisting it", async () => {
  const calls = [];
  const cmd = "export KONG_LICENSE_DATA='LICENSE-CONTENTS-GO-HERE'";
  await executeDocCommand({}, cmd, {
    exec: recordingExec(calls),
    skip: new Set(["KONG_LICENSE_DATA"]),
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], `set -eo pipefail\n${cmd}`);
  assert.equal(
    calls[0][0].includes("KONG_LICENSE_DATA_BASE64"),
    false,
    "the harness-supplied value must never be overwritten",
  );
});

test("executeDocCommand still persists a non-skipped name beside a skipped one", async () => {
  const calls = [];
  const cmd = `export KONG_LICENSE_DATA='placeholder'
export MY_DIR="$(printf /demo)"`;
  await executeDocCommand({}, cmd, {
    exec: recordingExec(calls),
    skip: new Set(["KONG_LICENSE_DATA"]),
  });
  const script = calls[0][0];
  assert.equal(script.includes("KONG_LICENSE_DATA_BASE64"), false);
  assert.equal(script.includes("MY_DIR_BASE64"), true);
});

test("executeDocCommand persists nothing when an assignment fails", async () => {
  const calls = [];
  const failingExec = async (container, command, displayCmd) => {
    calls.push([command, displayCmd]);
    return { exitCode: 1, output: "boom" };
  };
  await executeDocCommand({}, "export FOO=$(false)", {
    exec: failingExec,
    skip: new Set(),
  });
  assert.equal(calls.length, 1);
  assert.match(
    calls[0][0],
    /^set -eo pipefail\nexport FOO=\$\(false\)\n__doc_cmd_status=\$\?\nif \[ "\$__doc_cmd_status" -eq 0 \]; then\n  echo /,
    "the persist line is guarded by the command's own exit status",
  );
  assert.match(calls[0][0], /^exit "\$__doc_cmd_status"$/m);
});

test("executeDocCommand persists an empty substitution assignment unless the step retries", async () => {
  const calls = [];
  await executeDocCommand({}, 'export TOKEN="$(false)"', {
    exec: recordingExec(calls),
    skip: new Set(),
  });
  assert.equal(
    calls[0][0].includes('resolved to an empty value'),
    false,
    "a step without a retry count keeps today's behaviour",
  );
});

test("executeDocCommand fails a retried substitution assignment that resolved to nothing", async () => {
  const calls = [];
  await executeDocCommand({}, 'export TOKEN="$(false)"', {
    exec: recordingExec(calls),
    skip: new Set(),
    requireNonEmpty: true,
  });
  assert.equal(calls.length, 1);
  assert.match(
    calls[0][0],
    /^if \[ "\$__doc_cmd_status" -eq 0 \] && \[ -z "\$TOKEN" \]; then\n  echo "TOKEN resolved to an empty value" >&2\n  __doc_cmd_status=1\nfi$/m,
  );
  assert.match(calls[0][0], /^exit "\$__doc_cmd_status"$/m);
});

test("executeDocCommand keeps a retried literal assignment that resolved to nothing", async () => {
  const calls = [];
  await executeDocCommand({}, "export GREETING=", {
    exec: recordingExec(calls),
    skip: new Set(),
    requireNonEmpty: true,
  });
  assert.equal(
    calls[0][0].includes("resolved to an empty value"),
    false,
    "only a substitution hides a failed command, so only it is guarded",
  );
});

test("executeDocCommand guards every substitution name in a retried multi-assignment block", async () => {
  const calls = [];
  const cmd = `export A=$(curl -s http://x/a)
export B="$(curl -s http://x/b)"
echo "$A $B"`;
  await executeDocCommand({}, cmd, {
    exec: recordingExec(calls),
    skip: new Set(),
    requireNonEmpty: true,
  });
  assert.match(calls[0][0], /\[ -z "\$A" \]/);
  assert.match(calls[0][0], /\[ -z "\$B" \]/);
});

test("executeDocCommand skips the empty guard for a skip-listed name", async () => {
  const calls = [];
  await executeDocCommand({}, 'export KONG_LICENSE_DATA="$(false)"', {
    exec: recordingExec(calls),
    skip: new Set(["KONG_LICENSE_DATA"]),
    requireNonEmpty: true,
  });
  assert.equal(calls[0][0], `set -eo pipefail\nexport KONG_LICENSE_DATA="$(false)"`);
  assert.equal(calls[0][0].includes("resolved to an empty value"), false);
});

test("executeDocCommand guards non-assignment commands with errexit and pipefail", async () => {
  const calls = [];
  const cmd = "curl -s http://localhost:8000/routes";
  await executeDocCommand({}, cmd, { exec: recordingExec(calls), skip: new Set() });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], `set -eo pipefail\n${cmd}`);
  assert.equal(calls[0][1], cmd, "failures must report the original doc command");
});

test("executeDocCommand guards a multi-line command on the first line only", async () => {
  const calls = [];
  const cmd = "kubectl wait --for=condition=Valid gateway/kong --timeout=60s\necho $PROXY_IP";
  await executeDocCommand({}, cmd, { exec: recordingExec(calls), skip: new Set() });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], `set -eo pipefail\n${cmd}`);
  assert.equal(calls[0][1], cmd, "failures must report the original doc command");
});

test("parseExportAssignments returns every assignment line in a multi-assignment doc block", () => {
  const cmd = `export CONTROL_PLANE_ID=$(kubectl get -n kong konnectgatewaycontrolplanes.konnect.konghq.com gateway-control-plane -o jsonpath='{.status.id}')
echo $CONTROL_PLANE_ID
export CONFIG_STORE_ID=$(kubectl get -n kong konnectconfigstores.konnect.konghq.com cert-keys -o jsonpath='{.status.id}')
echo $CONFIG_STORE_ID`;
  assert.deepEqual(parseExportAssignments(cmd), [
    "CONTROL_PLANE_ID",
    "CONFIG_STORE_ID",
  ]);
});

test("parseExportAssignments ignores assignment-looking lines that do not start a statement", () => {
  const cmd = `echo hello && export TOKEN=$(curl -s http://x)
if [ -n "$X" ]; then export Y=$(date); fi`;
  assert.deepEqual(parseExportAssignments(cmd), []);
});

test("parseExportAssignments does not match yaml payload lines", () => {
  const cmd = `echo '
kind: KonnectAPIAuthConfiguration
token: "'$KONNECT_TOKEN'"
' | kubectl apply -f -`;
  assert.deepEqual(parseExportAssignments(cmd), []);
});

test("buildPersistCommand persists one base64 line per assignment name", () => {
  const cmd = `export A=$(curl -s http://x/a)
export B=$(curl -s http://x/b)`;
  const wrapped = buildPersistCommand(cmd, ["A", "B"]);
  assert.ok(wrapped.startsWith(cmd), "original command must come first, unmodified");
  const aCount = (wrapped.match(/A_BASE64/g) || []).length;
  const bCount = (wrapped.match(/B_BASE64/g) || []).length;
  assert.equal(aCount, 1);
  assert.equal(bCount, 1);
  assert.match(wrapped, /if \[ "\$__doc_cmd_status" -eq 0 \]; then/);
  assert.match(wrapped, /exit "\$__doc_cmd_status"/);
});

test("executeDocCommand wraps multi-assignment commands and reports the original", async () => {
  const calls = [];
  const cmd = `export A=$(curl -s http://x/a)
export B=$(curl -s http://x/b)`;
  await executeDocCommand({}, cmd, { exec: recordingExec(calls), skip: new Set() });
  assert.equal(calls.length, 1);
  assert.ok(
    calls[0][0].startsWith("set -eo pipefail\n"),
    "wrapped script must start with the errexit/pipefail guard",
  );
  assert.match(calls[0][0], /A_BASE64/);
  assert.match(calls[0][0], /B_BASE64/);
  assert.equal(calls[0][1], cmd, "failures must report the original doc command");
});
