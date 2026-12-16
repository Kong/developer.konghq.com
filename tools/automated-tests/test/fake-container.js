import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

function frame(streamType, payload) {
  const body = Buffer.from(payload);
  const header = Buffer.alloc(8);
  header[0] = streamType;
  header.writeUInt32BE(body.length, 4);
  return Buffer.concat([header, body]);
}

function parseEnv(entries = []) {
  const env = {};
  for (const entry of entries) {
    const separator = entry.indexOf("=");
    env[entry.slice(0, separator)] = entry.slice(separator + 1);
  }
  return env;
}

function quoteShellWord(value) {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function runBash(script, env) {
  return new Promise((resolve, reject) => {
    const child = spawn("bash", ["-c", script], { env });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => resolve({ stdout, stderr, code }));
  });
}

export async function createFakeContainer({ env = {} } = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "fake-container-"));
  const envFile = path.join(dir, "env-vars.sh");
  await fs.writeFile(envFile, "");

  const container = {
    env: { PATH: process.env.PATH, ...env },
    envFile,
    commands: [],
    modem: {
      demuxStream(stream, stdout, stderr) {
        let buffer = Buffer.alloc(0);
        stream.on("data", (chunk) => {
          buffer = Buffer.concat([buffer, chunk]);
          while (buffer.length >= 8) {
            const size = buffer.readUInt32BE(4);
            if (buffer.length < 8 + size) {
              break;
            }
            const payload = buffer.subarray(8, 8 + size);
            if (buffer[0] === 2) {
              stderr.write(payload);
            } else {
              stdout.write(payload);
            }
            buffer = buffer.subarray(8 + size);
          }
        });
      },
    },
    async exec(options) {
      container.commands.push(options);
      const script = options.Cmd[options.Cmd.indexOf("-c") + 1].replaceAll(
        "/env-vars.sh",
        quoteShellWord(envFile),
      );
      const bashEnv = { ...container.env, ...parseEnv(options.Env) };
      let exitCode = 0;

      return {
        start(optionsOrCallback, maybeCallback) {
          const callback =
            typeof optionsOrCallback === "function"
              ? optionsOrCallback
              : maybeCallback;
          const stream = new PassThrough();
          callback?.(null, stream);
          runBash(script, bashEnv).then(
            ({ stdout, stderr, code }) => {
              exitCode = code;
              if (stdout) {
                stream.write(frame(1, stdout));
              }
              if (stderr) {
                stream.write(frame(2, stderr));
              }
              stream.end();
            },
            (error) => {
              exitCode = 1;
              stream.write(frame(2, error.message));
              stream.end();
            },
          );
          return Promise.resolve(stream);
        },
        inspect: async () => ({ ExitCode: exitCode }),
      };
    },
    setContainerEnv(entries = []) {
      Object.assign(container.env, parseEnv(entries));
    },
    start: async () => {
      container.started = true;
    },
    cleanup: async () => {
      await fs.rm(dir, { recursive: true, force: true });
    },
  };

  return container;
}
