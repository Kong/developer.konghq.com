import test from "node:test";
import assert from "node:assert/strict";
import {
  containerOnlyVariables,
  eventGatewayLicenseEnvironment,
  persistsToEnvFile,
  setupRuntime,
} from "../runtimes.js";

const ENV_KEYS = ["KONG_EVENT_GATEWAY_LICENSE", "KONG_LICENSE_DATA", "KONNECT_DOMAIN"];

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

function operatorConfig(deploymentModel = "on-prem") {
  return { deploymentModel, product: "operator" };
}

test("a set KONG_EVENT_GATEWAY_LICENSE joins the on-prem operator environment", async () => {
  await withEnv({ KONG_EVENT_GATEWAY_LICENSE: "abc" }, () => {
    assert.deepEqual(eventGatewayLicenseEnvironment(operatorConfig()), {
      KONG_EVENT_GATEWAY_LICENSE: "abc",
    });
  });
});

test("an unset KONG_EVENT_GATEWAY_LICENSE adds no key", async () => {
  await withEnv({}, () => {
    assert.deepEqual(eventGatewayLicenseEnvironment(operatorConfig()), {});
  });
});

test("an empty KONG_EVENT_GATEWAY_LICENSE adds no key", async () => {
  await withEnv({ KONG_EVENT_GATEWAY_LICENSE: "" }, () => {
    assert.deepEqual(eventGatewayLicenseEnvironment(operatorConfig()), {});
  });
});

test("the license reaches no container other than the on-prem operator one", async () => {
  await withEnv({ KONG_EVENT_GATEWAY_LICENSE: "abc" }, () => {
    assert.deepEqual(
      eventGatewayLicenseEnvironment({ deploymentModel: "konnect", product: "operator" }),
      {},
    );
    assert.deepEqual(
      eventGatewayLicenseEnvironment({ deploymentModel: "on-prem", product: "gateway" }),
      {},
    );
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

function fakeContainer(recorded) {
  const stream = {
    on(event, handler) {
      if (event === "end") {
        handler();
      }
      return stream;
    },
    resume() {},
  };

  return {
    modem: { demuxStream() {} },
    start: async () => {},
    exec: async ({ Cmd }) => {
      recorded.execs.push(Cmd.join(" "));
      return { start: (callback) => callback(null, stream) };
    },
  };
}

function fakeDocker(recorded) {
  return {
    getImage: () => ({ inspect: async () => ({}) }),
    createContainer: async (options) => {
      recorded.environment = options.ENV;
      return fakeContainer(recorded);
    },
  };
}

test("setupRuntime gives the license to the container environment, never the env file", async () => {
  await withEnv(
    {
      KONG_LICENSE_DATA: "gateway-license",
      KONG_EVENT_GATEWAY_LICENSE: "eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.c2ln",
    },
    async () => {
      const recorded = { execs: [], environment: [] };
      const runtimeConfig = {
        ...operatorConfig(),
        imageName: "example/image",
        env: {},
        setup: { commands: [] },
      };

      await setupRuntime(runtimeConfig, fakeDocker(recorded));

      assert.ok(
        recorded.environment.includes(
          "KONG_EVENT_GATEWAY_LICENSE=eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.c2ln",
        ),
        "the token should be in the container environment",
      );
      assert.equal(
        recorded.execs.some((command) => command.includes("KONG_EVENT_GATEWAY_LICENSE")),
        false,
        "the token should never be written to the persisted environment file",
      );
    },
  );
});
