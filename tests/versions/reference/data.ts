export function releasePaths(base: string, releases: string[]): string[] {
  return [base, ...releases.map((release) => `${base}${release}/`)];
}

export const gatewayReleases = ["3.15", "3.14", "3.13", "3.12", "3.11", "3.10", "3.9", "3.8", "3.7", "3.4"];

export const insoReleases = [
  "13.4",
  "13.3",
  "13.2",
  "13.1",
  "13.0",
  "12.6",
  "12.5",
  "12.4",
  "12.3",
  "12.2",
  "12.1",
  "12.0",
  "11.6",
  "11.5",
  "11.4",
  "11.3",
  "11.2",
  "11.1",
  "11.0",
  "10.3",
];

export const meshV2Releases = [
  "2.14",
  "2.13",
  "2.12",
  "2.11",
  "2.10",
  "2.9",
  "2.8",
  "2.7",
  "2.6",
  "2.5",
  "2.4",
  "2.3",
  "2.2",
];
