import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { load } from "js-yaml";

const TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.c2ln";
const LICENSE_FILE = "event-gateway-license.jws";

const config = load(
  await readFile(new URL("../config/runtimes.yaml", import.meta.url), "utf8"),
);
const command = config["on-prem"].operator.setup.commands.find((entry) =>
  entry.includes(LICENSE_FILE),
);

async function runSetupCommand(license) {
  const cwd = await mkdtemp(path.join(tmpdir(), "on-prem-operator-license-"));
  const env = { ...process.env };
  delete env.KONG_EVENT_GATEWAY_LICENSE;
  if (license !== undefined) {
    env.KONG_EVENT_GATEWAY_LICENSE = license;
  }

  try {
    const exitCode = await new Promise((resolve, reject) => {
      execFile("bash", ["-c", command], { cwd, env }, (error) => {
        if (!error) {
          return resolve(0);
        }
        if (typeof error.code !== "number") {
          return reject(error);
        }
        resolve(error.code);
      });
    });

    let content = null;
    try {
      content = await readFile(path.join(cwd, LICENSE_FILE), "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }

    return { exitCode, content };
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

test("the on-prem operator setup writes the event gateway license", () => {
  assert.ok(
    command,
    `expected an on-prem.operator.setup command that writes ${LICENSE_FILE}`,
  );
});

test("a set license is written unchanged, with no trailing newline", async () => {
  const { exitCode, content } = await runSetupCommand(TOKEN);

  assert.equal(exitCode, 0);
  assert.equal(content, TOKEN);
});

test("an unset license writes no file and exits 0", async () => {
  const { exitCode, content } = await runSetupCommand(undefined);

  assert.equal(exitCode, 0);
  assert.equal(content, null);
});

test("an empty license writes no file and exits 0", async () => {
  const { exitCode, content } = await runSetupCommand("");

  assert.equal(exitCode, 0);
  assert.equal(content, null);
});
