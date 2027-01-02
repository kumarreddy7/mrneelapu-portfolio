import { useSyncExternalStore } from 'react';

// Two ways to show the 3D world: "live" has real time and weather and reacts to the visitor, and
// "simple" is calm, with one sky by day and one at night. The choice is kept for the next visit.
const STORAGE_KEY = 'view';
const listeners = new Set();

function read() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'simple' ? 'simple' : 'live';
  } catch {
    return 'live';
  }
}

let view = typeof window === 'undefined' ? 'live' : read(); // Pages are also rendered once at build time

export function toggleView() {
  view = view === 'live' ? 'simple' : 'live';
  try {
    localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // Storage can be blocked. The view still changes for this visit.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const isSimple = () => view === 'simple';

export const useView = () => useSyncExternalStore(subscribe, () => view, () => 'live');
