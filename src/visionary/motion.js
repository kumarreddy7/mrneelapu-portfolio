// The rules of movement in the workspace. Plain numbers, so they can be tested without a browser.

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/**
 * One euro filter: calm while the hand is still, quick while it moves. A fixed smoothing would
 * either tremble or lag behind. (Casiez, Roussel and Vogel, 2012)
 */
export function createSmoother({ calm = 1.2, quick = 0.9 } = {}) {
  const share = (seconds, cutoff) => {
    const r = 2 * Math.PI * cutoff * seconds;
    return r / (r + 1);
  };
  let value = null;
  let speed = null;
  return {
    step(next, seconds) {
      if (value === null || seconds <= 0) {
        value = value ?? [...next];
        speed = speed ?? next.map(() => 0);
        return value;
      }
      value = value.map((old, i) => {
        speed[i] += ((next[i] - old) / seconds - speed[i]) * share(seconds, 1);
        return old + (next[i] - old) * share(seconds, calm + quick * Math.abs(speed[i]));
      });
      return value;
    },
    reset() {
      value = null;
      speed = null;
    },
  };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));

/** Gap between thumb and index finger, as a share of the palm. Works at any distance from the camera. */
export function pinchGap(points) {
  const palm = distance(points[0], points[9]);
  return palm > 0 ? distance(points[4], points[8]) / palm : 1;
}

/** The tracker sometimes reports one hand twice. Two palms cannot be in the same place. */
export function distinct(hands) {
  return hands.filter((points, i) => !hands.slice(0, i).some((other) => distance(points[9], other[9]) < distance(points[0], points[9]) * 0.7));
}

/**
 * Closing takes a smaller gap than opening, so a hand on the edge does not flicker. A single
 * frame without a hand, or a wrong one, does not let go of what is held.
 */
export function createPinch({ close = 0.28, open = 0.45, patience = 0.12 } = {}) {
  let held = false;
  let waiting = 0;
  return {
    step(gap, seconds) {
      const wanted = gap === null ? false : held ? gap < open : gap < close;
      if (wanted === held) {
        waiting = 0;
      } else {
        waiting += seconds;
        if (wanted || waiting >= patience) {
          held = wanted;
          waiting = 0;
        }
      }
      return held;
    },
    reset() {
      held = false;
      waiting = 0;
    },
  };
}

/** Maps the comfortable middle of the camera picture to the whole view, so arms can stay low. */
export function reach(share, used = 0.62) {
  return clamp((share - 0.5) / used + 0.5, -0.05, 1.05);
}

export const ROOM = { near: 0.75, far: 3.4, low: 0.45, high: 2.7 };

/** Keeps a window in reach: not in the face, not too far, not in the floor. Changes `place` itself. */
export function keepInRoom(place, head) {
  let x = place.x - head.x;
  let z = place.z - head.z;
  if (Math.hypot(x, z) < 0.001) [x, z] = [0, -1]; // Right above or below: to the front
  const away = Math.hypot(x, z);
  const wanted = clamp(away, ROOM.near, ROOM.far);
  place.x = head.x + (x / away) * wanted;
  place.z = head.z + (z / away) * wanted;
  place.y = clamp(place.y, ROOM.low, ROOM.high);
  return place;
}

/** Speed that is left after a throw. */
export const slow = (speed, seconds) => speed * Math.exp(-3.2 * seconds);

/** Size while two hands hold a window. */
export function stretch(size, before, now) {
  return before > 0.01 ? clamp(size * (now / before), 0.55, 2.2) : size;
}

/**
 * Places for windows side by side on an arc round the viewer, in one or two rows. `widths` are in
 * metres. Returns { angle, height } for each, with 0 straight ahead and positive to the right.
 */
export function arrange(widths, { distance: away = 1.75, gap = 0.1, widest = 2.5, height = 1.5 } = {}) {
  const spans = widths.map((width) => 2 * Math.atan(width / 2 / away) + gap / away);
  const total = spans.reduce((sum, span) => sum + span, 0);
  const rows = total > widest && widths.length > 3 ? 2 : 1;
  const split = rows === 1 ? widths.length : Math.ceil(widths.length / 2);
  const place = (from, to, y) => {
    const row = spans.slice(from, to);
    let at = -row.reduce((sum, span) => sum + span, 0) / 2;
    return row.map((span) => {
      const angle = at + span / 2;
      at += span;
      return { angle, height: y };
    });
  };
  return rows === 1
    ? place(0, widths.length, height)
    : [...place(0, split, height + 0.34), ...place(split, widths.length, height - 0.36)];
}

// ---------------------------------------------------------------- planetary gearbox

export const TEETH = { sun: 18, planet: 15, ring: 48 };

/** Turns of each part for a turn of the sun gear, with the ring held still. */
export function gearTurns(sun) {
  const carrier = (sun * TEETH.sun) / (TEETH.sun + TEETH.ring);
  return { sun, carrier, planet: carrier - ((sun - carrier) * TEETH.sun) / TEETH.planet };
}
