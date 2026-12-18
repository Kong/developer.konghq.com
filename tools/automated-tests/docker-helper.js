import debug from "debug";

import {
  parseAssignments,
  buildPersistCommand,
  base64EnvLine,
  SUBSTITUTION,
} from "./instructions/export-assignment.js";
import { resolveEnvVars } from "./instructions/env-vars.js";
import { skipEnvVariables } from "./instructions/skip-env-variables.js";
import { withTimeout } from "./instructions/command-timeout.js";

const debugCmd = debug("debug:request");
const debugLog = debug("debug:response");

// The image is published by
// .github/workflows/build-automated-tests-image.yaml as a public, multi-arch
// image, so it is pulled rather than built. A pull failure is reported as-is:
// the workflow that publishes the image is the only thing that builds it, so
// quietly rebuilding here would hide a broken publish.
export async function fetchImage(docker, imageName, log) {
  log(`Fetching the image '${imageName}'...`);
  try {
    const image = await docker.getImage(imageName);
    await image.inspect();
    log(`Image '${imageName}' already exists.`);
    return;
  } catch (err) {
    if (err.statusCode !== 404) {
      log(`Unexpected error while fetching image: ${err.message}`);
      throw err;
    }
  }

  log(`Image '${imageName}' not found locally, pulling it...`);

  return new Promise((resolve, reject) => {
    docker.pull(imageName, (error, stream) => {
      if (error) {
        return reject(
          new Error(`Failed to pull image '${imageName}': ${error.message}`),
        );
      }

      docker.modem.followProgress(
        stream,
        (err, res) => {
          if (err) {
            return reject(
              new Error(`Failed to pull image '${imageName}': ${err.message}`),
            );
          }

          const errorEvent = res.find((event) => event.error);
          if (errorEvent) {
            return reject(
              new Error(
                `Failed to pull image '${imageName}': ${errorEvent.error}`,
              ),
            );
          }

          resolve(res);
        },
        (event) =>
          event.status
            ? debugLog(event.status.trim())
            : debugLog(event.stream?.trim()),
      );
    });
  });
}

export async function executeCommand(container, cmd, displayCmd = cmd, timeoutMs) {
  return new Promise(async (resolve, reject) => {
    try {
      // Get decoded environment variables
      const env = await getLiveEnv(container);

      // Convert to Docker Env format: ["KEY=value", "KEY2=value2"]
      const envArray = Object.entries(env).map(
        ([key, value]) => `${key}=${value}`,
      );

      debugCmd(cmd);
      const execCommand = await container.exec({
        Cmd: ["bash", "-c", cmd],
        AttachStdout: true,
        AttachStderr: true,
        Env: envArray,
      });

      // Destroyed by the timeout below: a command that never exits (e.g.
      // `kubectl delete` waiting on a namespace wedged in Terminating) keeps
      // the exec stream open forever, and the stream's "end" event is the
      // only thing that settles this promise.
      let activeStream;
      const result = await withTimeout(
        new Promise((resolve, reject) => {
          execCommand.start({}, (err, stream) => {
            activeStream = stream;
            // Extracted from https://github.com/apocas/dockerode/issues/736
            let buffer = Buffer.alloc(0);
            let output = "";
            if (err) {
              return reject(err);
            }
            stream.on("data", (chunk) => {
              buffer = Buffer.concat([buffer, chunk]);

              while (buffer.length >= 8) {
                // Parse the header
                const header = buffer.slice(0, 8);
                const size = header.readUInt32BE(4); // Last 4 bytes indicate the payload size (big-endian)

                // Check if the full frame is available
                if (buffer.length < 8 + size) {
                  break; // Wait for more data if the payload is incomplete
                }

                // Extract the payload
                const payload = buffer.slice(8, 8 + size).toString("utf-8");

                // Append the payload to the appropriate stream
                output += payload;
                // Remove the processed frame from the buffer
                buffer = buffer.slice(8 + size);
              }
            });
            stream.on("end", function () {
              debugLog(output);
              return resolve(output);
            });
          });
        }),
        timeoutMs,
        {
          message: `Command timed out after ${timeoutMs}ms: ${displayCmd}`,
          onTimeout: () => activeStream?.destroy?.(),
        },
      );

      const execInfo = await execCommand.inspect();

      if (execInfo.ExitCode === 0) {
        resolve({ exitCode: execInfo.ExitCode, output: result });
      } else {
        const message = `
        Failed to run command ${displayCmd}
        Got:
        ${result}`;
        reject({ exitCode: execInfo.ExitCode, output: result, message });
      }
    } catch (error) {
      throw error;
    }
  });
}

// Doc-sourced string commands (prereqs and steps). Every doc command runs
// under errexit and pipefail (`set -eo pipefail` prepended as the first
// line), so a failing middle command of a multi-line step or a failing left
// side of a pipeline fails the whole step instead of being masked by the
// last command's exit code. Failures still report the original doc command,
// not the guarded script. Commands that assign a variable from a command
// substitution or from a plain literal run in the throwaway exec, so the
// variable would evaporate before the next step reads it. Wrap those so the
// value is persisted to /env-vars.sh; the persistence contract lives in
// instructions/export-assignment.js (the guard line never matches the
// assignment regex, so a failing assignment exits before anything is
// persisted and its exit code propagates). Detection reads the unguarded
// command, because a literal assignment is only recognised on the first
// line. A name the harness supplies itself is never persisted: executing a
// doc block that exports a placeholder must not overwrite the real value.
// Infra commands (runtime setup/reset/cleanup, tests.yaml before/after) keep
// calling executeCommand directly, so their behavior is unchanged.
export async function executeDocCommand(
  container,
  cmd,
  {
    exec = executeCommand,
    skip = skipEnvVariables(),
    requireNonEmpty = false,
  } = {},
) {
  const assignments = parseAssignments(cmd).filter(({ name }) => !skip.has(name));
  const names = assignments.map(({ name }) => name);
  const guarded = `set -eo pipefail\n${cmd}`;
  if (names.length === 0) {
    return exec(container, guarded, cmd);
  }
  const nonEmpty = requireNonEmpty
    ? assignments
        .filter(({ shape }) => shape === SUBSTITUTION)
        .map(({ name }) => name)
    : [];
  // Report failures against the original doc command, not the wrapped script.
  return exec(container, buildPersistCommand(guarded, names, nonEmpty), cmd);
}

export async function stopContainer(container) {
  if (container) {
    await container.stop();
  }
}

export async function removeContainer(container) {
  if (container) {
    await container.remove();
  }
}

export async function setEnvVariable(container, name, value) {
  if (value === undefined) {
    debugCmd(`Value for ${name} is undefined, skipping setting this variable.`);
    return;
  }

  let writeEnvVar;

  // If value is a command substitution, execute it and handle the result
  if (value.trim().startsWith("$(") && value.trim().endsWith(")")) {
    const command = value.trim().slice(2, -1);
    const result = await executeCommand(container, command);
    const output = result.output.trim();

    // Convert literal \n to actual newlines
    const withNewlines = output.replace(/\\n/g, "\n");

    // Base64 encode to safely store in env file (format owned by
    // base64EnvLine in instructions/export-assignment.js)
    const base64Value = Buffer.from(withNewlines).toString("base64");

    writeEnvVar = await container.exec({
      Cmd: [
        "bash",
        "-c",
        `echo '${base64EnvLine(name, `"${base64Value}"`)}' >> /env-vars.sh`,
      ],
      AttachStdout: true,
      AttachStderr: true,
    });

    await new Promise((resolve, reject) => {
      writeEnvVar.start((err, stream) => {
        if (err) return reject(err);
        container.modem.demuxStream(stream, process.stdout, process.stderr);
        stream.on("end", resolve);
        stream.on("error", reject);
        stream.resume();
      });
    });
    return;
  } else {
    writeEnvVar = await container.exec({
      Cmd: [
        "bash",
        "-c",
        `echo 'export ${name}="${value}"' | cat >> /env-vars.sh`,
      ],
      AttachStdout: true,
      AttachStderr: true,
    });
  }

  await new Promise((resolve, reject) => {
    writeEnvVar.start((err, stream) => {
      if (err) return reject(err);

      container.modem.demuxStream(stream, process.stdout, process.stderr);
      stream.on("end", resolve);
      stream.on("error", reject);
      stream.resume();
    });
  });
  return;
}

export async function truncateEnvVariables(container) {
  const truncate = await container.exec({
    Cmd: ["bash", "-c", ": > /env-vars.sh"],
    AttachStdout: true,
    AttachStderr: true,
  });

  await new Promise((resolve, reject) => {
    truncate.start((err, stream) => {
      if (err) return reject(err);
      container.modem.demuxStream(stream, process.stdout, process.stderr);
      stream.on("end", resolve);
      stream.on("error", reject);
      stream.resume();
    });
  });
}

// Marker separating the resolved environment from the raw /env-vars.sh content
// in one exec's stdout, so the whole read stays a single round trip.
const ENV_VARS_FILE_MARKER = "__ENV_VARS_FILE__";

export async function getLiveEnv(container) {
  const readEnvVar = await container.exec({
    Cmd: [
      "bash",
      "-c",
      // `env` gives the values bash resolved (last assignment wins); the file
      // itself gives the write order resolveEnvVars needs to decide between a
      // plain and a _BASE64 entry for the same name. See
      // instructions/env-vars.js for why the order matters.
      `source /env-vars.sh && { env; echo ${ENV_VARS_FILE_MARKER}; cat /env-vars.sh 2>/dev/null; }`,
    ],
    AttachStdout: true,
    AttachStderr: true,
  });

  const output = await new Promise((resolve, reject) => {
    readEnvVar.start((err, stream) => {
      if (err) return reject(err);

      let stdout = "";
      let stderr = "";

      container.modem.demuxStream(
        stream,
        {
          write: (chunk) => {
            stdout += chunk.toString();
          },
        },
        {
          write: (chunk) => {
            stderr += chunk.toString();
          },
        },
      );

      stream.on("end", () => {
        if (stderr) return reject(new Error(stderr));
        resolve(stdout);
      });

      stream.on("error", reject);
    });
  });

  const [envOutput, fileContent] = output.split(`${ENV_VARS_FILE_MARKER}\n`);

  return resolveEnvVars(envOutput?.trim() ?? "", fileContent);
}
