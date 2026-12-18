import test from "node:test";
import assert from "node:assert/strict";

import {
  getLiveEnv,
  setEnvVariable,
  truncateEnvVariables,
} from "../docker-helper.js";
import { createFakeContainer } from "./fake-container.js";

test("truncateEnvVariables issues a command that truncates /env-vars.sh", async (t) => {
  const container = await createFakeContainer();
  t.after(() => container.cleanup());

  await truncateEnvVariables(container);

  assert.deepEqual(container.commands.at(-1).Cmd, [
    "bash",
    "-c",
    ": > /env-vars.sh",
  ]);
});

test("a value written after truncation is read back and an earlier one is not", async (t) => {
  const container = await createFakeContainer();
  t.after(() => container.cleanup());

  await setEnvVariable(container, "EARLIER", "before");
  await truncateEnvVariables(container);
  await setEnvVariable(container, "LATER", "after");

  const env = await getLiveEnv(container);

  assert.equal(env.LATER, "after");
  assert.equal("EARLIER" in env, false);
});
