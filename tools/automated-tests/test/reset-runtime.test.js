import test from "node:test";
import assert from "node:assert/strict";

import { getLiveEnv, setEnvVariable } from "../docker-helper.js";
import { resetRuntime } from "../runtimes.js";
import { createFakeContainer } from "./fake-container.js";

test("resetRuntime truncates the environment file before the configured commands", async (t) => {
  const container = await createFakeContainer();
  t.after(() => container.cleanup());
  await setEnvVariable(container, "FROM_PREVIOUS_FILE", "stale");
  container.commands.length = 0;

  await resetRuntime(
    {
      reset: {
        commands: [
          "echo 'export FROM_RESET=\"fresh\"' >> /env-vars.sh",
        ],
      },
    },
    container,
  );

  assert.deepEqual(container.commands[0].Cmd, [
    "bash",
    "-c",
    ": > /env-vars.sh",
  ]);
  const env = await getLiveEnv(container);
  assert.equal(env.FROM_RESET, "fresh");
  assert.equal("FROM_PREVIOUS_FILE" in env, false);
});

test("resetRuntime truncates the environment file when reset has no commands", async (t) => {
  const container = await createFakeContainer();
  t.after(() => container.cleanup());
  await setEnvVariable(container, "FROM_PREVIOUS_FILE", "stale");

  await resetRuntime({ reset: {} }, container);

  const env = await getLiveEnv(container);
  assert.equal("FROM_PREVIOUS_FILE" in env, false);
});
