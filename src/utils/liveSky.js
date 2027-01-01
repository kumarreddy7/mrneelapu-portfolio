import { useSyncExternalStore } from 'react';
import { fromReport, hourNow, isDay, KINDS, lookOf, UNKNOWN, USUAL_SUN } from '../scene/skyState';
import { clearChoice, followSun, readChoice, useTheme } from './theme';

// The hour and the weather of the 3D world. They follow the visitor's clock and real weather until
// the visitor picks something else in the sky panel.

const REFRESH_MS = 15 * 60 * 1000;
const listeners = new Set();
let report = null; // Answer of /api/weather, or null
let state = { hour: null, kind: null, now: null, report: null };

const sun = () => (report ? { sunrise: report.sunrise, sunset: report.sunset } : USUAL_SUN);

function publish(change) {
  state = { ...state, ...change, report };
  // Without a choice of their own, visitors get the day theme by day and the night theme at night.
  followSun(isDay(state.hour ?? state.now, sun()) ? 'light' : 'dark', state.hour !== null);
  listeners.forEach((listener) => listener());
}

async function refresh() {
  try {
    const answer = await fetch('/api/weather');
    if (!answer.ok) return;
    report = await answer.json();
    sessionStorage.setItem('sun', JSON.stringify([report.sunrise, report.sunset])); // For public/boot.js
    publish({});
  } catch {
    // No network or no storage: the sky keeps following the clock.
  }
}

/** Starts the clock. Returns a function that stops it. */
export function startLiveSky() {
  const tick = () => publish({ now: hourNow() });
  tick();
  refresh();
  const clock = setInterval(tick, 60 * 1000);
  const weather = setInterval(refresh, REFRESH_MS);
  return () => {
    clearInterval(clock);
    clearInterval(weather);
  };
}

export const setHour = (hour) => publish({ hour });
export const setKind = (kind) => publish({ kind });
export function backToLive() {
  clearChoice();
  publish({ hour: null, kind: null, now: hourNow() });
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** { hour, kind, label, temperature, look, live } for the panel and the 3D world. */
export function useLiveSky() {
  const { hour, kind, now } = useSyncExternalStore(subscribe, () => state, () => state);
  const theme = useTheme();
  if (now === null) return null;

  // A theme picked by hand wins over the clock: then it is noon or midnight.
  let shown = hour ?? now;
  const byHand = hour === null && isDay(now, sun()) !== (theme === 'light');
  if (byHand) shown = theme === 'light' ? 13 : 23.5;

  const real = report ? fromReport(report) : UNKNOWN;
  return {
    hour: shown,
    kind,
    label: real.label,
    temperature: report?.temperature,
    known: Boolean(report),
    live: hour === null && kind === null && !byHand && !readChoice(),
    look: lookOf(shown, sun(), kind ? KINDS[kind] : real),
  };
}
