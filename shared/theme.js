// Light / dark theme.
// The theme is saved in localStorage, so it stays after a refresh.
// The page colors come from CSS variables, see :root[data-theme="dark"] in style.css.

import { THEME_KEY, getData, saveData } from "../logic/storage.logic.js";

// Saved choice first. If there is none, follow the computer's setting.
export function getSavedTheme() {
  const saved = getData(THEME_KEY, null);
  if (saved === "light" || saved === "dark") {
    return saved;
  }

  const computerIsDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return computerIsDark ? "dark" : "light";
}

// Sets data-theme on the <html> element. The CSS does the rest.
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

// Switches between light and dark, saves it, and returns the new theme.
export function toggleTheme() {
  const newTheme = getSavedTheme() === "dark" ? "light" : "dark";
  applyTheme(newTheme);
  saveData(THEME_KEY, newTheme);
  return newTheme;
}
