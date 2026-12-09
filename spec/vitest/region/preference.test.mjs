import { afterEach, expect, test, vi } from "vitest";
import {
  DEFAULT_REGION,
  REGION_STORAGE_KEY,
  currentRegion,
  setRegion,
} from "../../../app/_assets/javascripts/region/preference.js";

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("the region contract keeps the header's key and default", () => {
  expect(REGION_STORAGE_KEY).toBe("preferredRegion");
  expect(DEFAULT_REGION).toBe("us");
});

test("reading with nothing stored returns the default", () => {
  expect(localStorage.getItem("preferredRegion")).toBe(null);
  expect(currentRegion()).toBe("us");
});

test("reading a stored region returns it", () => {
  localStorage.setItem("preferredRegion", "eu");
  expect(currentRegion()).toBe("eu");
});

test("writing stores the code and returns it", () => {
  const stored = setRegion("sg");

  expect(stored).toBe("sg");
  expect(localStorage.getItem("preferredRegion")).toBe("sg");
  expect(currentRegion()).toBe("sg");
});

test("writing dispatches exactly one region:change on document", () => {
  const seen = [];
  const listener = (event) => seen.push(event);
  document.addEventListener("region:change", listener);

  setRegion("eu");

  document.removeEventListener("region:change", listener);
  expect(seen).toHaveLength(1);
});

test("the region:change event carries the chosen code", () => {
  const seen = [];
  const listener = (event) => seen.push(event.detail?.region);
  document.addEventListener("region:change", listener);

  setRegion("au");

  document.removeEventListener("region:change", listener);
  expect(seen).toEqual(["au"]);
});

test("writing still stores the code while it dispatches", () => {
  setRegion("in");
  expect(localStorage.getItem("preferredRegion")).toBe("in");
});

test("reading with nothing stored dispatches no event", () => {
  const seen = [];
  const listener = (event) => seen.push(event);
  document.addEventListener("region:change", listener);

  currentRegion();

  document.removeEventListener("region:change", listener);
  expect(seen).toEqual([]);
});
