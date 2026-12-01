import { useEffect, useState } from "react";

// Light or dark mode for the staff portal.
// - The first time, it follows the computer's own setting (prefers-color-scheme).
// - After someone presses the button, their choice is remembered in this browser.
// It works by setting <html data-theme="light|dark">; backoffice.css has the colours for each.
const KEY = "mca-staff-theme";

function systemTheme() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function savedTheme() {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null; // storage blocked: just follow the computer
  }
}

export default function useTheme() {
  const [theme, setTheme] = useState(() => savedTheme() ?? systemTheme());

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    // Leaving the staff portal (e.g. to the citizen site) hands colours back to the computer's setting.
    return () => { delete root.dataset.theme; };
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem(KEY, next); } catch { /* not saved, still switches now */ }
  }

  return { theme, toggleTheme };
}
