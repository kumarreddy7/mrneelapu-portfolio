import { useSyncExternalStore } from 'react';

// Two ways to see the portfolio: the page with its text, and the 3D world on the whole screen.
// The world has its own address, #explore, so that it can be shared and the Back button leaves it.
const HASH = '#explore';
const listeners = new Set();
const inBrowser = typeof window !== 'undefined'; // Pages are also rendered once at build time
const PAGE = { explore: false, picked: null };

const wanted = () => window.location.hash === HASH && document.documentElement.dataset.world !== 'off';
let state = { ...PAGE, explore: inBrowser && wanted() };

function publish(change) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

if (inBrowser) window.addEventListener('hashchange', () => {
  if (wanted() !== state.explore) publish({ ...PAGE, explore: wanted() });
});

export function enterWorld() {
  window.history.pushState(null, '', HASH);
  publish({ explore: true, picked: null });
}

export function leaveWorld() {
  window.history.replaceState(null, '', window.location.pathname);
  publish(PAGE);
}

/** Flies to an island and opens its text. Null goes back to the view of all islands. */
export const pick = (id) => publish({ picked: id });

export const viewNow = () => state;

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** { explore, picked } */
export const useView = () => useSyncExternalStore(subscribe, () => state, () => PAGE);
