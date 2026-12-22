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

test("a konnect mesh runtime block exists", async () => {
  const config = await runtimesConfig();

  assert.ok(config.konnect.mesh, "expected a konnect.mesh runtime block");
});

test("the konnect mesh runtime runs no setup command", async () => {
  const config = await runtimesConfig();

  assert.deepEqual(config.konnect.mesh.setup?.commands ?? [], []);
});

test("the konnect mesh runtime carries the Terraform and minikube environment variables", async () => {
  const config = await runtimesConfig();

  assert.deepEqual(config.konnect.mesh.env, {
    MINIKUBE_FORCE: "true",
    TF_CLI_ARGS_apply: "-auto-approve",
    TF_CLI_ARGS_destroy: "-auto-approve",
    TF_IN_AUTOMATION: "1",
  });
});

test("the konnect mesh reset lists the teardown and cluster commands in order", async () => {
  const config = await runtimesConfig();
  const commands = config.konnect.mesh.reset.commands;

  assert.ok(
    commands.every((command) => typeof command === "string"),
    "every reset command must be a single shell string, not a nested list",
  );

  const joined = commands.join("\n");
  const positions = [
    joined.indexOf("kong-mesh-zone/kuma-cp.pid"),
    joined.indexOf("rm -rf kong-mesh-zone mesh-terraform"),
    joined.indexOf("k3d cluster delete mesh-konnect-test"),
    joined.indexOf("k3d cluster create --k3s-arg \"--disable=traefik@server:*\" mesh-konnect-test --wait"),
    joined.indexOf("kubectl config use-context k3d-mesh-konnect-test"),
  ];

  assert.ok(positions.every((position) => position > -1), "expected every reset command");
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
});

test("the konnect event-gateway provision appends the export after setup", async () => {
  const config = await runtimesConfig();
  const eventGateway = config.konnect["event-gateway"];
  const append = (eventGateway.reset?.provision?.commands ?? []).find(
    (command) => command.includes(">> /env-vars.sh"),
  );

  assert.ok(
    append,
    "expected the provision block to append the captured export to /env-vars.sh",
  );
  const setupCommands = (eventGateway.setup?.commands ?? []).join("\n");
  assert.equal(
    setupCommands.includes(">> /env-vars.sh"),
    false,
    "setup runs before the first reset, so the append must not live there",
  );
  assert.equal(
    (eventGateway.reset?.commands ?? []).join("\n").includes(">> /env-vars.sh"),
    false,
    "the append must stay in provision, which runs after reset",
  );
});

test("the konnect mesh reset and cleanup delete only the how-to Mesh resources by name", async () => {
  const config = await runtimesConfig();
  const { mesh } = config.konnect;

  for (const [name, commands] of [
    ["reset", mesh.reset.commands],
    ["cleanup", mesh.cleanup.commands],
  ]) {
    const joined = commands.join("\n");
    for (const resource of [
      "example-cp",
      "kong-air-cp",
      "mesh-zone-1",
      "mesh-zone-2",
      "mesh-zone1",
      "mesh-zone2",
    ]) {
      assert.ok(joined.includes(resource), `${name} must include ${resource}`);
    }
    assert.match(
      joined,
      /\/v1\/mesh\/control-planes\?filter\[name\]\[eq\]=\$NAME/,
      `${name} must filter control planes by exact name`,
    );
    assert.match(
      joined,
      /\/v3\/system-accounts\?filter\[name\]\[eq\]=\$NAME/,
      `${name} must filter system accounts by exact name`,
    );
  }
});

test("the konnect mesh cleanup deletes control planes after zone teardown", async () => {
  const config = await runtimesConfig();
  const { mesh } = config.konnect;

  for (const [name, commands] of [
    ["reset", mesh.reset.commands],
    ["cleanup", mesh.cleanup.commands],
  ]) {
    const teardown = commands.findIndex((command) =>
      command.includes("k3d cluster delete mesh-konnect-test"),
    );
    const cleanup = commands.findIndex((command) =>
      command.includes("/v1/mesh/control-planes"),
    );

    assert.ok(teardown > -1, `${name} must delete the k3d cluster`);
    assert.ok(cleanup > -1, `${name} must delete the control planes`);
    assert.ok(
      cleanup > teardown,
      `${name} must delete control planes after the zones are offline`,
    );
  }
});
