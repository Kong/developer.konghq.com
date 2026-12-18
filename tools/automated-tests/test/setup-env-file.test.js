import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

import { getLiveEnv } from "../docker-helper.js";
import { setupRuntime } from "../runtimes.js";
import { createFakeContainer } from "./fake-container.js";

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

test("setupRuntime creates an empty env file before any reset runs", async (t) => {
  const container = await createFakeContainer();
  t.after(() => container.cleanup());

  await setupRuntime(
    {
      deploymentModel: "on-prem",
      product: "operator",
      imageName: "ghcr.io/kong/automated-tests:latest",
      env: {},
    },
    fakeDocker(container),
  );

  const file = await fs.readFile(container.envFile, "utf8");
  assert.equal(file, "");

  const env = await getLiveEnv(container);
  assert.ok(env.PATH.includes(container.env.PATH));
});
