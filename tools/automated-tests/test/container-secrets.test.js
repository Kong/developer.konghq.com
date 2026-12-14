import test from "node:test";
import assert from "node:assert/strict";
import { containerOnlyVariables, eventGatewayLicenseEnvironment, persistsToEnvFile } from "../runtimes.js";

const ENV_KEYS = ["KONG_EVENT_GATEWAY_LICENSE"];

function withEnv(vars, fn) {
  const previous = {};
  for (const key of ENV_KEYS) {
    previous[key] = process.env[key];
    delete process.env[key];
  }
  Object.assign(process.env, vars);

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const key of ENV_KEYS) {
        if (previous[key] === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = previous[key];
        }
      }
    });
}

test("a set KONG_EVENT_GATEWAY_LICENSE joins the container environment", async () => {
  await withEnv({ KONG_EVENT_GATEWAY_LICENSE: "abc" }, () => {
    assert.deepEqual(eventGatewayLicenseEnvironment(), {
      KONG_EVENT_GATEWAY_LICENSE: "abc",
    });
  });
});

test("an unset KONG_EVENT_GATEWAY_LICENSE adds no key", async () => {
  await withEnv({}, () => {
    assert.deepEqual(eventGatewayLicenseEnvironment(), {});
  });
});

test("an empty KONG_EVENT_GATEWAY_LICENSE adds no key", async () => {
  await withEnv({ KONG_EVENT_GATEWAY_LICENSE: "" }, () => {
    assert.deepEqual(eventGatewayLicenseEnvironment(), {});
  });
});

test("the secret variables stay out of the persisted environment file", () => {
  const names = containerOnlyVariables({
    deploymentModel: "on-prem",
    product: "operator",
  });

  assert.equal(persistsToEnvFile("KONG_EVENT_GATEWAY_LICENSE", names), false);
  assert.equal(persistsToEnvFile("KONG_LICENSE_DATA", names), false);
  assert.equal(persistsToEnvFile("KONG_ADMIN_TOKEN", names), true);
});

