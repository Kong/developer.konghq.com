import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

type MeshRelease = { version: string; release: string; label?: string; latest?: boolean; lts?: boolean };

const PRODUCT_FILE = join(dirname(fileURLToPath(import.meta.url)), "../../app/_data/products/mesh.yml");

const releases = (parse(readFileSync(PRODUCT_FILE, "utf8")) as { releases: MeshRelease[] }).releases;

function compareVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);

  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }

  return 0;
}

const v2Releases = releases.filter((release) => release.release.startsWith("2."));

export const v2ReleaseNames = v2Releases.map((release) => release.release);

export const latestV2Version = v2Releases
  .map((release) => release.version)
  .sort(compareVersions)
  .at(-1) as string;

export const latestVersion = releases.find((release) => release.latest)?.version as string;

const latestMajor = latestVersion.split(".")[0];

export function latestMajorDropdownOptions(path: string): { text: string; value: string }[] {
  return releases
    .filter((release) => release.release.split(".")[0] === latestMajor)
    .sort((a, b) => compareVersions(b.release, a.release))
    .map((release) => {
      const name = release.label ?? release.release;
      const suffix = `${release.latest ? " (latest)" : ""}${release.lts ? " (LTS)" : ""}`;

      return { text: `${name}${suffix}`, value: release.latest ? path : `${path}${name}/` };
    });
}
