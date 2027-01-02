// Where a visitor can walk on an island, worked out from its model. Plain numbers, no 3D library.

const CELL = 0.1;
const HALF = 3.2; // The map reaches this far from the middle of the island
const SIDE = Math.round((HALF * 2) / CELL);
const STEP_UP = 0.36; // Higher things are in the way
const HEAD = 1.3;
const BODY = 0.13;
const BEHIND = -0.95; // Most islands are not modelled at the back, so nobody goes there

const cellOf = (x, z) => {
  const column = Math.floor((x + HALF) / CELL);
  const row = Math.floor((z + HALF) / CELL);
  return column < 0 || row < 0 || column >= SIDE || row >= SIDE ? -1 : row * SIDE + column;
};

/**
 * `triangles` is a list of corner positions, nine numbers for each triangle, in metres from the
 * middle of the island: x to the right, y up, and z towards the front. With `rim`, the grass along the
 * edge is always free: on a few islands things stand so close to it that nobody would get past.
 */
export function createWalkMap(triangles, { rim = false } = {}) {
  const floor = new Float32Array(SIDE * SIDE).fill(-Infinity);
  const blocked = new Uint8Array(SIDE * SIDE);
  for (let t = 0; t < triangles.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = triangles.slice(t, t + 9);
    if (Math.min(ay, by, cy) > HEAD || Math.max(ay, by, cy) < -0.6) continue;
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const flat = Math.abs(ny) > 0.72 * Math.hypot(nx, ny, nz); // Something to stand on
    const longest = Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - ax, cy - ay, cz - az), Math.hypot(cx - bx, cy - by, cz - bz));
    const parts = Math.max(1, Math.ceil(longest / (CELL * 0.6)));
    for (let i = 0; i <= parts; i += 1) {
      for (let k = 0; k <= parts - i; k += 1) {
        const u = i / parts;
        const v = k / parts;
        const y = ay + (by - ay) * u + (cy - ay) * v;
        const cell = cellOf(ax + (bx - ax) * u + (cx - ax) * v, az + (bz - az) * u + (cz - az) * v);
        if (cell === -1) continue;
        if (y > STEP_UP && y < HEAD) blocked[cell] = 1;
        else if (flat && y <= STEP_UP && y > floor[cell]) floor[cell] = y;
      }
    }
  }

  const free = (x, z) => {
    const cell = cellOf(x, z);
    return cell !== -1 && z > BEHIND && !blocked[cell] && floor[cell] > -0.35;
  };
  const onRim = (x, z) => rim && z > BEHIND && Math.abs(Math.hypot(x, z) - 2.5) < 0.16 && floor[cellOf(x, z)] > -0.5;
  return {
    /** Whether a person has room here. */
    fits: (x, z) => onRim(x, z) || (free(x, z) && free(x + BODY, z) && free(x - BODY, z) && free(x, z + BODY) && free(x, z - BODY)),
    height(x, z) {
      const cell = cellOf(x, z);
      return cell === -1 || floor[cell] === -Infinity ? 0 : floor[cell];
    },
  };
}

/** The free place nearest to (x, z), looking further and further away. */
export function nearestFree(map, x, z) {
  for (let away = 0; away < 3; away += 0.1) {
    for (let angle = 0; angle < Math.PI * 2; angle += away ? 0.2 / away : 7) {
      const [px, pz] = [x + Math.sin(angle) * away, z + Math.cos(angle) * away];
      if (map.fits(px, pz)) return [px, pz];
    }
  }
  return null;
}
