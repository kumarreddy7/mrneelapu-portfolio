import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'theme';
const inBrowser = typeof window !== 'undefined'; // Pages are also rendered once at build time
const root = inBrowser ? document.documentElement : null;
const listeners = new Set();

// public/boot.js sets data-theme before the first paint. This module keeps it up to date.
const currentTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

function applyTheme(theme) {
  root.dataset.theme = theme;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readChoice() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

// Follow the device setting until the visitor picks a theme.
if (inBrowser) window.matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', (event) => {
  if (!readChoice()) applyTheme(event.matches ? 'light' : 'dark');
});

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
