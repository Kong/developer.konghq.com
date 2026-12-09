import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../app/_data");

export const DEFAULT_REGION = "us";
export const REGION_STORAGE_KEY = "preferredRegion";

export function readRegions(): string[] {
  const data = parse(readFileSync(join(DATA_DIR, "konnect_api_request.yml"), "utf8")) as {
    available_regions: string[];
  };

  return data.available_regions;
}
