import debug from "debug";
import fs from "fs/promises";
import { load } from "js-yaml";
import { executeCommand, fetchImage, setEnvVariable, truncateEnvVariables } from "./docker-helper.js";
import path from "path";
import { dirname } from "path";
import { fileURLToPath } from "url";

const log = debug("tests:setup:runtime");
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PASSTHROUGH_VARIABLES = [
  "KONNECT_DOMAIN",
  "KONGCTL_DEFAULT_KONNECT_ENVIRONMENT",
  "KONNECT_EVENT_GATEWAY_MIN_VERSION",
  "KONNECT_AI_GATEWAY_MIN_VERSION",
];

function testsVariables(runtimeConfig) {
  return Object.entries(process.env)
    .filter(([key]) => key.startsWith("TESTS_"))
    .map(([key, value]) => [key.replace("TESTS_", ""), value])
    .filter(
      ([variable]) =>
        runtimeConfig.deploymentModel === "konnect" || variable !== "KONNECT_TOKEN"
    );
}

export function containerOnlyVariables(runtimeConfig) {
  const names = new Set();
  for (const [variable] of testsVariables(runtimeConfig)) {
    names.add(variable);
    names.add(`DECK_${variable}`);
  }
  return names;
}

const ENV_FILE_EXCLUDED = ["KONG_LICENSE_DATA", "KONG_EVENT_GATEWAY_LICENSE"];

export function persistsToEnvFile(name, containerOnly) {
  return !ENV_FILE_EXCLUDED.includes(name) && !containerOnly.has(name);
}

export function eventGatewayLicenseEnvironment(runtimeConfig) {
  const { deploymentModel, product } = runtimeConfig;
  if (product !== "operator" || !licenseRequired(deploymentModel)) {
    return {};
  }
  const license = process.env.KONG_EVENT_GATEWAY_LICENSE;
  if (!license) {
    return {};
  }
  return { KONG_EVENT_GATEWAY_LICENSE: license };
}

async function konnectRegion() {
  const filePath = path.resolve(__dirname, "../../app/_data/konnect_api_request.yml");
  const fileContent = await fs.readFile(filePath, "utf8");
  return load(fileContent).region;
}

export async function getRuntimeConfig(deploymentModel, product) {
  const fileContent = await fs.readFile(`./config/runtimes.yaml`, "utf8");
  const configs = load(fileContent);
  // Published by .github/workflows/build-automated-tests-image.yaml as a
  // public, multi-arch image, so a run needs no build and no registry login.
  const imageName = `ghcr.io/kong/automated-tests:latest`;

  if (!configs[deploymentModel]) {
    throw new Error(`Unsupported deployment model: ${deploymentModel}`);
  }

  if (!configs[deploymentModel][product]) {
    throw new Error(
      `Unsupported product '${product}' for deployment model '${deploymentModel}'`
    );
  }

  let config = {
    ...configs[deploymentModel][product],
    deploymentModel,
    product,
    imageName,
  };

  if (config.versions) {
    const versionFromEnv = process.env.GATEWAY_VERSION;
    if (versionFromEnv) {
      config["version"] = versionFromEnv;
    } else {
      throw new Error(`Missing env variable GATEWAY_VERSION`);
    }
  }

  return config;
}

export async function runtimeEnvironment(runtimeConfig) {
  let environment = { ...runtimeConfig.env };
  const version = runtimeConfig.version;

  for (const [key, value] of Object.entries({ ...runtimeConfig.env })) {
    environment[`DECK_${key}`] = value;
  }

  for (const variable of PASSTHROUGH_VARIABLES) {
    if (process.env[variable] !== undefined) {
      environment[variable] = process.env[variable];
    }
  }

  const konnectDomain = process.env.KONNECT_DOMAIN;
  if (konnectDomain) {
    const controlPlaneUrl = `https://${await konnectRegion()}.api.${konnectDomain}`;
    environment["KONNECT_CONTROL_PLANE_URL"] = controlPlaneUrl;
    environment["DECK_KONNECT_CONTROL_PLANE_URL"] = controlPlaneUrl;

    if (konnectDomain === "konghq.tech") {
      environment["KONGCTL_DEFAULT_KONNECT_ENVIRONMENT"] = "tech";
    }
  }

  for (const [variable, value] of testsVariables(runtimeConfig)) {
    environment[`DECK_${variable}`] = value;
    environment[variable] = value;
  }

  if (version) {
    let versionConfig = runtimeConfig["versions"].find(
      (v) => v["version"] == version
    );

    if (!versionConfig) {
      if (process.env.KONG_IMAGE_NAME && process.env.KONG_IMAGE_TAG) {
        versionConfig = {
          version,
          env: {
            KONG_IMAGE_NAME: process.env.KONG_IMAGE_NAME,
            KONG_IMAGE_TAG: process.env.KONG_IMAGE_TAG,
          },
        };
      } else {
        throw new Error(
          `Missing version config for version: '${version}' in ${runtimeConfig.deploymentModel}/${runtimeConfig.product}`
        );
      }
    }

    environment = { ...environment, ...versionConfig["env"] };
  } else if (process.env.KONG_IMAGE_NAME && process.env.KONG_IMAGE_TAG) {
    environment["KONG_IMAGE_NAME"] = process.env.KONG_IMAGE_NAME;
    environment["KONG_IMAGE_TAG"] = process.env.KONG_IMAGE_TAG;
  }

  return environment;
}

// A self-managed Mesh control plane does not consume a Kong Gateway license,
// so an on-prem Mesh run must start without KONG_LICENSE_DATA. Every other
// on-prem product still fails fast when the license is absent.
const LICENSE_EXEMPT_PRODUCTS = new Set(["mesh"]);

export function licenseRequired(deploymentModel, product) {
  if (deploymentModel !== "on-prem") {
    return false;
  }
  return !(product && LICENSE_EXEMPT_PRODUCTS.has(product));
}

export function runRequiresLicense(deploymentModels, products) {
  return deploymentModels.some((deploymentModel) =>
    products.length === 0
      ? licenseRequired(deploymentModel)
      : products.some((product) => licenseRequired(deploymentModel, product)),
  );
}

export async function setupRuntime(runtimeConfig, docker) {
  const { deploymentModel, product } = runtimeConfig;
  await fetchImage(docker, runtimeConfig.imageName, log);

  const environment = await runtimeEnvironment(runtimeConfig);
  // On-prem gateways run under a Kong license; Konnect-managed data planes
  // get their entitlement from Konnect, and a self-managed Mesh control plane
  // consumes none.
  if (licenseRequired(runtimeConfig.deploymentModel, runtimeConfig.product)) {
    if (!process.env.KONG_LICENSE_DATA) {
      throw new Error("Missing env variable KONG_LICENSE_DATA");
    }
    environment["KONG_LICENSE_DATA"] = process.env.KONG_LICENSE_DATA;
  }

  Object.assign(environment, eventGatewayLicenseEnvironment(runtimeConfig));

  if (runtimeConfig.version) {
    log(`Setting up ${deploymentModel}/${product} version: ${runtimeConfig.version}...`);
  } else {
    log(`Setting up ${deploymentModel}/${product}...`);
  }
  const exportedRealmHostPath = path.resolve(
    __dirname,
    "./config/keycloak-realms"
  );
  environment["REALM_PATH"] = exportedRealmHostPath;
  const env = Object.entries(environment).map(
    ([key, value]) => `${key}=${value}`
  );

  const filesHostPath = path.resolve(__dirname, "../../app/_includes/_files");

  // The container talks to the host's Docker daemon over the bind-mounted
  // socket (Docker-outside-of-Docker). When a step runs `docker compose up`
  // with a relative volume (e.g. `./secrets:/www`), compose resolves it to an
  // absolute path using the *container's* cwd, then sends that literal path
  // to the daemon as the bind source. The daemon resolves bind sources
  // against its own filesystem, so the source only exists if the container's
  // cwd is bind-mounted at that exact same path on the host — hence mounting
  // workspaceHostPath onto itself rather than onto an arbitrary container path.
  const workspaceHostPath = path.resolve(__dirname, ".workspace");
  await fs.mkdir(workspaceHostPath, { recursive: true });

  // Same Docker-outside-of-Docker constraint as workspaceHostPath above:
  // the AI Gateway quickstart script (fetched from get.konghq.com/ai) hardcodes
  // OUTPUT_DIR to an absolute path under /tmp/kong, so that path must be
  // bind-mounted onto itself for the cert volume it later passes to
  // `docker run -v` to resolve on the host.
  const kongTmpHostPath = "/tmp/kong";
  await fs.mkdir(kongTmpHostPath, { recursive: true });

  const container = await docker.createContainer({
    Image: runtimeConfig.imageName,
    Tty: true,
    ENV: env,
    WorkingDir: workspaceHostPath,
    HostConfig: {
      Binds: [
        "/var/run/docker.sock:/var/run/docker.sock",
        `${exportedRealmHostPath}:/realms`,
        `${filesHostPath}:/files`,
        `${workspaceHostPath}:${workspaceHostPath}`,
        `${kongTmpHostPath}:${kongTmpHostPath}`,
      ],
      NetworkMode: "host",
    },
  });

  await container.start();
  await truncateEnvVariables(container);

  const containerOnly = containerOnlyVariables(runtimeConfig);
  containerOnly.add("REALM_PATH");
  for (const [name, value] of Object.entries(environment)) {
    if (!persistsToEnvFile(name, containerOnly)) {
      continue;
    }
    await setEnvVariable(container, name, value);
  }

  return container;
}

export async function startBaseline(runtimeConfig, container) {
  log("Setting things up...");
  if (runtimeConfig.setup.commands) {
    for (const command of runtimeConfig.setup.commands) {
      await executeCommand(container, command);
    }
  }
}

export async function cleanupRuntime(runtimeConfig, container) {
  log("Cleaning up...");
  if (runtimeConfig.cleanup.commands) {
    for (const command of runtimeConfig.cleanup.commands) {
      await executeCommand(container, command);
    }
  }
}

export async function resetRuntime(runtimeConfig, container) {
  log("Resetting...");
  await truncateEnvVariables(container);
  if (runtimeConfig.reset.commands) {
    for (const command of runtimeConfig.reset.commands) {
      await executeCommand(container, command);
    }
  }
}

export async function provisionRuntime(runtimeConfig, container) {
  log("Provisioning...");
  for (const command of runtimeConfig.reset?.provision?.commands || []) {
    await executeCommand(container, command);
  }
}

export async function beforeAll(testsConfig, container) {
  log("BeforeAll...");
  if (testsConfig?.before?.commands) {
    for (const command of testsConfig.before.commands) {
      await executeCommand(container, command);
    }
  }
}

export async function afterAll(testsConfig, container) {
  log("AfterAll...");
  if (testsConfig?.after?.commands) {
    for (const command of testsConfig.after.commands) {
      await executeCommand(container, command);
    }
  }
}
