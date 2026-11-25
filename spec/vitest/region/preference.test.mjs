import { afterEach, expect, test } from "vitest";
import {
  DEFAULT_REGION,
  REGION_STORAGE_KEY,
  currentRegion,
  setRegion,
} from "../../../app/_assets/javascripts/region/preference.js";

afterEach(() => {
  localStorage.clear();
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
