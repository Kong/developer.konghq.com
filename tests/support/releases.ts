import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

export type Release = {
  release: string;
  version?: string;
  label?: string;
  latest?: boolean;
  lts?: boolean;
};

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../app/_data");

export function readReleases(file: string): Release[] {
  return (parse(readFileSync(join(DATA_DIR, file), "utf8")) as { releases: Release[] }).releases;
}

export function compareVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);

  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }

  return 0;
}

export function releasePaths(base: string, releases: Release[]): string[] {
  return releases
    .filter((release) => !release.latest)
    .sort((a, b) => compareVersions(b.release, a.release))
    .map((release) => `${base}${release.label ?? release.release}/`);
}

export function dropdownPaths(base: string, releases: Release[]): string[] {
  return [base, ...releasePaths(base, releases)];
}
