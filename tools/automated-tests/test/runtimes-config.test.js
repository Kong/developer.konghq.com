import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { load } from "js-yaml";

async function runtimesConfig() {
  return load(await fs.readFile("./config/runtimes.yaml", "utf8"));
}

test("an on-prem mesh runtime block exists", async () => {
  const config = await runtimesConfig();

  assert.ok(config["on-prem"].mesh, "expected an on-prem.mesh runtime block");
});

test("the on-prem mesh runtime runs no setup command", async () => {
  const config = await runtimesConfig();
  const setup = config["on-prem"].mesh.setup?.commands ?? [];

  assert.deepEqual(setup, []);
});

test("the on-prem mesh reset and cleanup remove every pilot resource", async () => {
  const config = await runtimesConfig();
  const { mesh } = config["on-prem"];

  for (const [name, commands] of [
    ["reset", mesh.reset.commands],
    ["cleanup", mesh.cleanup.commands],
  ]) {
    const joined = commands.join("\n");
    assert.match(joined, /docker rm --force[^\n]*kong-mesh-demo-app/, `${name} must remove the demo app container`);
    assert.match(joined, /kong-mesh-demo-kv/, `${name} must remove the kv container`);
    assert.match(joined, /kong-mesh-demo-control-plane/, `${name} must remove the control plane container`);
    assert.match(joined, /docker network rm kong-mesh-demo/, `${name} must remove the Docker network`);
    assert.match(joined, /rm -rf[^\n]*kong-mesh-demo/, `${name} must remove the working directory`);
  }
});

test("the on-prem mesh runtime starts no quickstart", async () => {
  const config = await runtimesConfig();
  const { mesh } = config["on-prem"];
  const commands = [
    ...(mesh.setup?.commands ?? []),
    ...mesh.reset.commands,
    ...mesh.cleanup.commands,
  ].join("\n");

  assert.equal(commands.includes("get.konghq.com"), false);
});
