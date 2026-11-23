import { applyTheme, DARK_THEME, LIGHT_THEME } from "./theme";

document.addEventListener("DOMContentLoaded", function () {
  const darkModeSwitches = document.querySelectorAll(".dark-mode-switch");

  darkModeSwitches.forEach((el) => {
    el.addEventListener("click", () => {
      applyTheme(DARK_THEME);
    });
  });

  const lightModeSwitches = document.querySelectorAll(".light-mode-switch");

  lightModeSwitches.forEach((el) => {
    el.addEventListener("click", () => {
      applyTheme(LIGHT_THEME);
    });
  });
});
