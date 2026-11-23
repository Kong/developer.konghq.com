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

test("reading the current theme returns the stored dark value", () => {
  localStorage.setItem("mode", "dark");

  expect(currentTheme()).toBe("dark");
});

test("reading the current theme treats a missing value as light", () => {
  expect(currentTheme()).toBe("light");
});

test("reading the current theme treats an empty value as light", () => {
  localStorage.setItem("mode", "");

  expect(currentTheme()).toBe("light");
});
