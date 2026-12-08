import { compareVersions, readReleases } from "./releases.js";

const releases = readReleases("products/mesh.yml");

const v2Releases = releases.filter((release) => release.release.startsWith("2."));

export const v2ReleaseNames = v2Releases.map((release) => release.release);

export const latestV2Version = v2Releases
  .map((release) => release.version as string)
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
