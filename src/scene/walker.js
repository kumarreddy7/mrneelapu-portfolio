// A visitor on foot: over the islands and the bridges between them. Plain numbers, no 3D library.

import { nearestFree } from './walkMap.js';

const ISLAND = 2.85;
const BRIDGE = { half: 1.45, wide: 0.17, mouth: 0.75 };
export const EYES = 1.3;
const PACE = 1.5; // Metres per second
const RUN = 2.9;

const SIDEWAYS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35]; // Round things in the way

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/**
 * `mapOf(i)` returns the map of an island from walkMap.js, or null while it loads. Islands stand in
 * a circle with the radius `ring`, with their fronts to the outside.
 */
export function createWalker({ count, ring, mapOf, bridge }) {
  const step = (Math.PI * 2) / count;
  const state = { x: 0, y: 0, z: 0, yaw: 0, pitch: -0.08, pace: 0, way: 0 };

  /** From the world into the space of something that stands at `angle`, `away` from the middle. */
  const inside = (x, z, angle, away) => [x * Math.cos(angle) - z * Math.sin(angle), x * Math.sin(angle) + z * Math.cos(angle) - away];
  const outside = (x, z, angle, away) => [x * Math.cos(angle) + (z + away) * Math.sin(angle), -x * Math.sin(angle) + (z + away) * Math.cos(angle)];

  const islandAt = (x, z) => ((Math.round(Math.atan2(x, z) / step) % count) + count) % count;
  const bridgeAt = (x, z) => {
    const i = Math.floor(((Math.atan2(x, z) + Math.PI * 2) % (Math.PI * 2)) / step);
    return { angle: (i + 0.5) * step, away: ring * Math.cos(step / 2) };
  };

  /** The height of the ground, or null where nobody can stand. */
  function ground(x, z) {
    const { angle, away } = bridgeAt(x, z);
    const [along, across] = inside(x, z, angle, away);
    if (Math.abs(along) < BRIDGE.half && Math.abs(across) < BRIDGE.wide) return clamp(bridge?.height(along * 0.95, 0) ?? 0, -0.1, 0.3);
    const i = islandAt(x, z);
    const [px, pz] = inside(x, z, i * step, ring);
    const map = mapOf(i);
    return map && Math.hypot(px, pz) < ISLAND && map.fits(px, pz) ? map.height(px, pz) : null;
  }

  /** Close to the end of a bridge: guides towards its middle, because it is narrow. */
  function guide(x, z, by) {
    const { angle, away } = bridgeAt(x, z);
    const [along, across] = inside(x, z, angle, away);
    if (Math.abs(along) > BRIDGE.half + 0.5 || Math.abs(across) > BRIDGE.mouth) return [x, z];
    return outside(along, across - clamp(across, -by, by), angle, away);
  }

  return {
    state,
    ground,
    /** The island that is close, or -1. */
    get near() {
      const i = islandAt(state.x, state.z);
      const [px, pz] = inside(state.x, state.z, i * step, ring);
      return Math.hypot(px, pz) < 3.1 ? i : -1;
    },

    /** Puts the visitor in front of an island, looking at it. `from` is where, seen from its middle. */
    arrive(i, from = [0.1, 2.2]) {
      const map = mapOf(i);
      const spot = map && nearestFree(map, ...from);
      if (!spot) return false;
      [state.x, state.z] = outside(...spot, i * step, ring);
      state.y = map.height(...spot);
      state.yaw = i * step + Math.atan2(spot[0], spot[1] + 0.4);
      state.pitch = -0.1;
      state.pace = 0;
      return true;
    },

    turn(yaw, pitch) {
      state.yaw += yaw;
      state.pitch = clamp(state.pitch + pitch, -1.1, 0.9);
    },

    /** `ahead` and `side` run from -1 to 1. Returns how far the visitor got. */
    move(seconds, { ahead = 0, side = 0, run = false }) {
      const push = Math.min(1, Math.hypot(ahead, side));
      state.pace += ((push ? (run ? RUN : PACE) * push : 0) - state.pace) * (1 - Math.exp(-9 * seconds));
      if (!push || state.pace < 0.01) return 0;
      const length = Math.hypot(ahead, side);
      const forward = [-Math.sin(state.yaw), -Math.cos(state.yaw)];
      const right = [Math.cos(state.yaw), -Math.sin(state.yaw)];
      let gone = 0;
      // Small steps, so that nobody runs through a thin wall on a slow device
      const parts = Math.max(1, Math.ceil((state.pace * seconds) / 0.05));
      const reach = (state.pace * seconds) / parts;
      const dx = ((forward[0] * ahead + right[0] * side) / length) * reach;
      const dz = ((forward[1] * ahead + right[1] * side) / length) * reach;
      for (let i = 0; i < parts; i += 1) {
        // Straight on, else a little to one side and further round, else towards the middle of a bridge
        const tries = SIDEWAYS.map((angle) => {
          const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
          return [state.x + (dx * cos - dz * sin) * cos, state.z + (dx * sin + dz * cos) * cos];
        });
        tries.push(guide(state.x + dx, state.z + dz, reach), guide(state.x, state.z, reach * 0.8));
        const next = tries.find(([x, z]) => ground(x, z) !== null);
        if (!next) break;
        gone += Math.hypot(next[0] - state.x, next[1] - state.z);
        [state.x, state.z] = next;
      }
      state.y += ((ground(state.x, state.z) ?? state.y) - state.y) * (1 - Math.exp(-10 * seconds));
      state.way += gone;
      return gone;
    },
  };
}
