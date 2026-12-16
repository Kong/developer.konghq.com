import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { PassThrough } from "node:stream";
import { load } from "js-yaml";

import { resetRuntime } from "../runtimes.js";

async function runtimesConfig() {
  return load(await fs.readFile("./config/runtimes.yaml", "utf8"));
}

function recordingContainer(executed) {
  return {
    modem: {
      demuxStream(stream, stdout, stderr) {
        stream.on("data", (chunk) => {
          stdout.write?.(chunk);
          stderr.write?.(chunk);
        });
      },
    },
    async exec(options) {
      if (options.Cmd[0] === "bash" && options.Cmd[1] === "-c") {
        executed.push(options.Cmd[2]);
      }
      return {
        start(optionsOrCallback, maybeCallback) {
          const callback =
            typeof optionsOrCallback === "function"
              ? optionsOrCallback
              : maybeCallback;
          const stream = new PassThrough();
          callback(null, stream);
          stream.end();
        },
        inspect: async () => ({ ExitCode: 0 }),
      };
    },
  };
}

test("the konnect ai-gateway reset captures AI_GATEWAY_ID after the truncation", async () => {
  const config = await runtimesConfig();
  const { reset } = config.konnect["ai-gateway"];
  const capture = reset.commands.find(
    (command) =>
      command.includes("export AI_GATEWAY_ID") &&
      command.includes(">> /env-vars.sh"),
  );
  assert.ok(capture, "expected a reset command that captures AI_GATEWAY_ID");
  assert.equal(
    config.konnect["ai-gateway"].setup.commands.some((command) =>
      command.includes("/env-vars.sh"),
    ),
    false,
    "the capture must not run in setup, before any reset truncates the file",
  );

  const executed = [];
  await resetRuntime({ reset }, recordingContainer(executed));

  const truncateIndex = executed.indexOf(": > /env-vars.sh");
  const captureIndex = executed.indexOf(capture);

  assert.ok(truncateIndex > -1, "expected the truncation command to run");
  assert.ok(captureIndex > -1, "expected the capture command to run");
  assert.ok(
    truncateIndex < captureIndex,
    "the truncation must run before the reset captures AI_GATEWAY_ID",
  );
});
