export const REGION_STORAGE_KEY = "preferredRegion";
export const DEFAULT_REGION = "us";

export function currentRegion() {
  return localStorage.getItem(REGION_STORAGE_KEY) || DEFAULT_REGION;
}

export function setRegion(region) {
  localStorage.setItem(REGION_STORAGE_KEY, region);
  return region;
}
