export const MANIFEST_PATH = "/.well-known/ard.json";

export type ArdHost = {
  displayName: string;
  identifier: string;
  documentationUrl: string;
};

export type ArdEntry = {
  identifier: string;
  displayName: string;
  type: string;
  url: string;
  representativeQueries: string[];
  data?: unknown;
};

export type ArdManifest = {
  specVersion: string;
  host: ArdHost;
  entries: ArdEntry[];
};
