import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { REGION_STORAGE_KEY } from "../../../app/_assets/javascripts/region/preference.js";

const APPLIER = "../../../app/_assets/javascripts/region/snippets.js";
const REGIONS = "au,eu,us,in,sg";

const NO_ATTRIBUTE = Symbol("no-attribute");

function setupDom({ mount = true, regions = REGIONS, spans = ["us"], suffix = ".api.konghq.com/v2" } = {}) {
  const attribute =
    regions === NO_ATTRIBUTE ? "" : ` data-regions="${regions}"`;
  const mountHtml = mount ? `<div class="configuration-menu-mount"${attribute}></div>` : "";
  const marked = spans.map((label) => `<span class="api-region">${label}</span>`).join(" and ");
  document.body.innerHTML = `${mountHtml}<pre><code id="block">curl https://${marked}${suffix}</code></pre>`;
  return { marked };
}

function labels() {
  return [...document.querySelectorAll(".api-region")].map((span) => span.textContent);
}

function codeText() {
  return document.getElementById("block").textContent;
}

async function importApplier() {
  vi.resetModules();
  await import(APPLIER);
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  vi.resetModules();
});

describe("the applier sets the marked label from the stored region", () => {
  test("a stored code in the list reaches every marked span", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom({ spans: ["us", "us"] });

    await importApplier();

    expect(labels()).toEqual(["eu", "eu"]);
  });

  test("the text outside the span is unchanged", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom();

    await importApplier();

    expect(codeText()).toBe("curl https://eu.api.konghq.com/v2");
  });

  test("a stored code absent from the list stays us", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "xx");
    setupDom();

    await importApplier();

    expect(labels()).toEqual(["us"]);
  });

  test("no mount element stays us", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom({ mount: false });

    await importApplier();

    expect(labels()).toEqual(["us"]);
  });

  test("a mount element with no data-regions stays us", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom({ regions: NO_ATTRIBUTE });

    await importApplier();

    expect(labels()).toEqual(["us"]);
  });

  test("an empty data-regions stays us", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom({ regions: "" });

    await importApplier();

    expect(labels()).toEqual(["us"]);
  });

  test("nothing stored stays us", async () => {
    setupDom();

    await importApplier();

    expect(labels()).toEqual(["us"]);
  });
});

describe("the applier follows a choice made without a reload", () => {
  test("a region:change event re-applies the new code", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom({ spans: ["us", "us"] });
    await importApplier();

    localStorage.setItem(REGION_STORAGE_KEY, "au");
    document.dispatchEvent(new CustomEvent("region:change", { detail: { region: "au" } }));

    expect(labels()).toEqual(["au", "au"]);
  });

  test("changing the choice twice reaches every span", async () => {
    setupDom({ spans: ["us", "us"] });
    await importApplier();

    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    document.dispatchEvent(new CustomEvent("region:change", { detail: { region: "eu" } }));
    localStorage.setItem(REGION_STORAGE_KEY, "au");
    document.dispatchEvent(new CustomEvent("region:change", { detail: { region: "au" } }));

    expect(labels()).toEqual(["au", "au"]);
  });

  test("a storage event for the region key re-applies", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom();
    await importApplier();

    localStorage.setItem(REGION_STORAGE_KEY, "sg");
    window.dispatchEvent(new StorageEvent("storage", { key: REGION_STORAGE_KEY }));

    expect(labels()).toEqual(["sg"]);
  });

  test("a storage event for another key changes nothing", async () => {
    localStorage.setItem(REGION_STORAGE_KEY, "eu");
    setupDom();
    await importApplier();

    localStorage.setItem(REGION_STORAGE_KEY, "sg");
    window.dispatchEvent(new StorageEvent("storage", { key: "some-other-key" }));

    expect(labels()).toEqual(["eu"]);
  });
});

test("running the applier twice leaves the same text", async () => {
  localStorage.setItem(REGION_STORAGE_KEY, "eu");
  setupDom({ spans: ["us", "us"] });

  await importApplier();
  const once = codeText();

  await importApplier();

  expect(labels()).toEqual(["eu", "eu"]);
  expect(codeText()).toBe(once);
});
