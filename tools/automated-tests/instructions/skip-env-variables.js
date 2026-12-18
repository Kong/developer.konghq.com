import fs from "fs";
import { load } from "js-yaml";

// The single reader of `validations.skip_env_variables`. The harness supplies
// these names to the container itself (a license, an API key), so a doc block
// that exports a placeholder under one of them must never be written to
// /env-vars.sh: doing so replaces the real value for every later step in that
// container. Two call sites enforce it, the `env_variables` validation type and
// the doc-command persistence path in docker-helper.js, and both read this list.
export function skipEnvVariablesFromConfig(testsConfig) {
  return new Set(testsConfig.validations?.skip_env_variables ?? []);
}

export function skipEnvVariables(path = "./config/tests.yaml") {
  let testsConfig;
  try {
    testsConfig = load(fs.readFileSync(path, "utf-8"));
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
    testsConfig = {};
  }
  return skipEnvVariablesFromConfig(testsConfig);
}
