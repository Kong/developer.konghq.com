import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { executeCommand, getLiveEnv, truncateEnvVariables } from "../docker-helper.js";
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

function fakeDocker(container) {
  return {
    async getImage() {
      return { async inspect() {} };
    },
    async createContainer(options) {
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

test("REALM_PATH survives a truncation without a file entry", async (t) => {
  const container = await createFakeContainer();
  t.after(() => container.cleanup());

  await withLicense(() =>
    setupRuntime(onPremGatewayRuntime(), fakeDocker(container)),
  );
  await truncateEnvVariables(container);

  const file = await fs.readFile(container.envFile, "utf8");
  assert.equal(file.includes("REALM_PATH"), false);

  const env = await getLiveEnv(container);
  assert.equal(env.REALM_PATH, expectedRealmPath);

  const result = await executeCommand(container, 'printf %s "$REALM_PATH"');
  assert.equal(result.output, expectedRealmPath);
});
