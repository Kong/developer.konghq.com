import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "js-yaml";

import { setupRuntime } from "../runtimes.js";
import { createFakeContainer } from "./fake-container.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const expectedRealmPath = path.resolve(here, "../config/keycloak-realms");

function onPremGatewayRuntime() {
  return {
    deploymentModel: "on-prem",
    product: "gateway",
    imageName: "ghcr.io/kong/automated-tests:latest",
    env: {},
  };
}

function fakeDocker(container, onCreated) {
  return {
    async getImage() {
      return { async inspect() {} };
    },
    async createContainer(options) {
      onCreated?.(options);
      container.setContainerEnv(options.ENV);
      return container;
    },
  };
}

async function withLicense(fn) {
  const previous = process.env.KONG_LICENSE_DATA;
  process.env.KONG_LICENSE_DATA = "test-license";
  try {
    return await fn();
  } finally {
    if (previous === undefined) {
      delete process.env.KONG_LICENSE_DATA;
    } else {
      process.env.KONG_LICENSE_DATA = previous;
    }
  }
}

test("setupRuntime creates the on-prem gateway container with REALM_PATH in ENV", async (t) => {
  const container = await createFakeContainer();
  t.after(() => container.cleanup());
  let created;

  await withLicense(() =>
    setupRuntime(
      onPremGatewayRuntime(),
      fakeDocker(container, (options) => {
        created = options;
      }),
    ),
  );

  const env = Object.fromEntries(
    created.ENV.map((entry) => {
      const separator = entry.indexOf("=");
      return [entry.slice(0, separator), entry.slice(separator + 1)];
    }),
  );
  assert.equal(env.REALM_PATH, expectedRealmPath);
});

test("the on-prem gateway Keycloak command reads REALM_PATH", async () => {
  const config = load(await fs.readFile("./config/tests.yaml", "utf8"));
  const commands = config.products.gateway.before.commands.join("\n");

  assert.match(
    commands,
    /-v \$REALM_PATH:\/opt\/keycloak\/data\/import/,
    "the Keycloak start command must expand REALM_PATH",
  );
});

