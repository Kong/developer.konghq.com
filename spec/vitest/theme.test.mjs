import { afterEach, expect, test } from "vitest";
import {
  DARK_CLASS,
  THEME_STORAGE_KEY,
  applyTheme,
  currentTheme,
} from "../../app/_assets/javascripts/theme.js";

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove(DARK_CLASS);
  document.documentElement.style.removeProperty("color-scheme");
});

test("the theme contract keeps the header's key and class names", () => {
  expect(THEME_STORAGE_KEY).toBe("mode");
  expect(DARK_CLASS).toBe("dark");
});

test("applying the dark theme adds the dark class, sets color-scheme, and stores dark", () => {
  applyTheme("dark");

  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("dark");
  expect(localStorage.getItem("mode")).toBe("dark");
});

test("applying the light theme removes the dark class, sets color-scheme, and stores an empty value", () => {
  document.documentElement.classList.add("dark");

  applyTheme("light");

  expect(document.documentElement.classList.contains("dark")).toBe(false);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("light");
  expect(localStorage.getItem("mode")).toBe("");
});

test("reading the current theme returns what the last write applied", () => {
  applyTheme("dark");
  expect(currentTheme()).toBe("dark");

  applyTheme("light");
  expect(currentTheme()).toBe("light");
});

test("reading the current theme reports dark when the page renders dark with nothing stored", () => {
  // What the pre-paint script in default.html does for an OS-dark visitor who has
  // never made a choice: the class is set while the `mode` key stays absent.
  document.documentElement.classList.add(DARK_CLASS);

  expect(localStorage.getItem("mode")).toBe(null);
  expect(currentTheme()).toBe("dark");
});

test("reading the current theme treats a page that does not render dark as light", () => {
  expect(currentTheme()).toBe("light");
});
