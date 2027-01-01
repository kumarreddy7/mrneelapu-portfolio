import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'theme';
const inBrowser = typeof window !== 'undefined'; // Pages are also rendered once at build time
const root = inBrowser ? document.documentElement : null;
const listeners = new Set();

// public/boot.js sets data-theme before the first paint: the visitor's own choice, or else light by
// day and dark at night. This module keeps it up to date.
const currentTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

function applyTheme(theme) {
  if (theme === currentTheme()) return;
  root.dataset.theme = theme;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readChoice() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Day or night as the sun has it. A choice made with the theme button stays, unless `force` is set. */
export function followSun(theme, force) {
  if (force || !readChoice()) applyTheme(theme);
}

export function clearChoice() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked. Then nothing was stored either.
  }
}

export function toggleTheme() {
  const next = currentTheme() === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked. The theme still changes for this visit.
  }
  applyTheme(next);
}

export const useTheme = () => useSyncExternalStore(subscribe, currentTheme, () => 'dark');
