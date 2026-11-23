// The one writer of the header's theme contract: the `mode` storage key, the
// `dark` class on <html>, and the `color-scheme` inline property. The pre-paint
// inline script in app/_layouts/default.html reads the same contract but cannot
// import this module, because it must run before any module loads.

export const THEME_STORAGE_KEY = "mode";
export const DARK_CLASS = "dark";
export const LIGHT_THEME = "light";
export const DARK_THEME = "dark";

export function applyTheme(theme) {
  const isDark = theme === DARK_THEME;
  document.documentElement.classList.toggle(DARK_CLASS, isDark);
  document.documentElement.style.setProperty("color-scheme", isDark ? "dark" : "light");
  localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "");
}

export function currentTheme() {
  return document.documentElement.classList.contains(DARK_CLASS) ? DARK_THEME : LIGHT_THEME;
}
