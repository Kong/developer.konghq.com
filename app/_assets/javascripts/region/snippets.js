import { DEFAULT_REGION, REGION_STORAGE_KEY, currentRegion } from "./preference.js";

const EVENT_NAME = "region:change";

function offeredRegions() {
  const mount = document.querySelector(".configuration-menu-mount");
  const raw = mount?.dataset?.regions;
  return raw ? raw.split(",").map((code) => code.trim()).filter(Boolean) : [];
}

function regionToApply() {
  const stored = currentRegion();
  return offeredRegions().includes(stored) ? stored : DEFAULT_REGION;
}

function applyRegion() {
  const region = regionToApply();
  document.querySelectorAll(".api-region").forEach((span) => {
    span.textContent = region;
  });
}

applyRegion();

document.addEventListener(EVENT_NAME, applyRegion);

window.addEventListener("storage", (event) => {
  if (event.key === REGION_STORAGE_KEY) applyRegion();
});
