// The movement rules, copied from projects/aura-protocol/sim. The client needs
// them to predict its own movement. rules.test.js compares the two.
export const TICK_RATE = 30;
export const TICK_MS = 1000 / TICK_RATE;
export const HALF_WIDTH = 12;
export const HALF_DEPTH = 8;
export const RADIUS = 0.45;
export const SPEED = 5.5;
export const MAX_HEALTH = 3;
export const BEAM_RANGE = 11;
export const BEAM_TICKS = 15;
export const SNAPSHOT_EVERY = 2;

export const WALLS = [
  { x: 0, z: 0, halfX: 1.4, halfZ: 1.4 },
  { x: -6, z: -3.5, halfX: 1.8, halfZ: 0.5 },
  { x: 6, z: 3.5, halfX: 1.8, halfZ: 0.5 },
  { x: -6, z: 3.5, halfX: 0.5, halfZ: 1.5 },
  { x: 6, z: -3.5, halfX: 0.5, halfZ: 1.5 },
  { x: 0, z: -5.6, halfX: 2.2, halfZ: 0.4 },
  { x: 0, z: 5.6, halfX: 2.2, halfZ: 0.4 },
];

const limit = (value, low, high) => Math.max(low, Math.min(high, value));

// Turns -1 to 1 into the whole number that is sent, so that the client predicts
// with exactly what the server will use.
export const toMove = (value) => Math.round(limit(value, -1, 1) * 127);

// One tick of movement. moveX and moveZ are whole numbers from -127 to 127.
export function move(x, z, moveX, moveZ) {
  let dx = moveX / 127;
  let dz = moveZ / 127;
  const length = Math.sqrt(dx * dx + dz * dz);
  if (length > 1) {
    dx /= length;
    dz /= length;
  }
  let place = { x: x + (dx * SPEED) / TICK_RATE, z: z + (dz * SPEED) / TICK_RATE };
  for (const wall of WALLS) place = pushOut(place, wall);
  return {
    x: limit(place.x, -HALF_WIDTH + RADIUS, HALF_WIDTH - RADIUS),
    z: limit(place.z, -HALF_DEPTH + RADIUS, HALF_DEPTH - RADIUS),
  };
}

function pushOut(place, wall) {
  const { x, z } = place;
  const nearX = limit(x, wall.x - wall.halfX, wall.x + wall.halfX);
  const nearZ = limit(z, wall.z - wall.halfZ, wall.z + wall.halfZ);
  const dx = x - nearX;
  const dz = z - nearZ;
  const squared = dx * dx + dz * dz;
  if (squared >= RADIUS * RADIUS) return place;
  if (squared > 0) {
    const distance = Math.sqrt(squared);
    return { x: nearX + (dx / distance) * RADIUS, z: nearZ + (dz / distance) * RADIUS };
  }
  // The centre is inside the wall: leave by the closest side.
  const left = x - (wall.x - wall.halfX);
  const right = wall.x + wall.halfX - x;
  const back = z - (wall.z - wall.halfZ);
  const front = wall.z + wall.halfZ - z;
  switch (Math.min(left, right, back, front)) {
    case left:
      return { x: wall.x - wall.halfX - RADIUS, z };
    case right:
      return { x: wall.x + wall.halfX + RADIUS, z };
    case back:
      return { x, z: wall.z - wall.halfZ - RADIUS };
    default:
      return { x, z: wall.z + wall.halfZ + RADIUS };
  }
}

// How far a beam travels before it meets a wall or a target. Only used to draw
// the player's own beam at once. The server decides what it hits.
export function beamLength(x, z, aim, targets = []) {
  const direction = { x: Math.cos(aim), z: Math.sin(aim) };
  let reach = BEAM_RANGE;
  for (const wall of WALLS) {
    let near = 0;
    let far = Infinity;
    for (const [from, along, centre, half] of [
      [x, direction.x, wall.x, wall.halfX],
      [z, direction.z, wall.z, wall.halfZ],
    ]) {
      if (Math.abs(along) < 1e-9) {
        if (Math.abs(from - centre) > half) far = -1;
        continue;
      }
      const t1 = (centre - half - from) / along;
      const t2 = (centre + half - from) / along;
      near = Math.max(near, Math.min(t1, t2));
      far = Math.min(far, Math.max(t1, t2));
    }
    if (near <= far && near < reach) reach = near;
  }
  for (const target of targets) {
    const along = (target.x - x) * direction.x + (target.z - z) * direction.z;
    const aside = (target.x - x) * direction.z - (target.z - z) * direction.x;
    const gap = RADIUS * RADIUS - aside * aside;
    if (along >= 0 && gap >= 0) reach = Math.min(reach, Math.max(0, along - Math.sqrt(gap)));
  }
  return reach;
}
