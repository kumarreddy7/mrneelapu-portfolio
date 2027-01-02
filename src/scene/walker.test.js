import assert from 'node:assert/strict';
import test from 'node:test';
import { createWalker } from './walker.js';
import { createWalkMap, nearestFree } from './walkMap.js';

/** Two triangles for a flat rectangle at the height y. */
const plate = (x1, z1, x2, z2, y) => [x1, y, z1, x1, y, z2, x2, y, z2, x1, y, z1, x2, y, z2, x2, y, z1];
/** A wall along x. */
const wall = (x1, x2, z, high) => [x1, 0, z, x2, 0, z, x2, high, z, x1, 0, z, x2, high, z, x1, high, z];
const island = (...more) => createWalkMap(Float32Array.from([...plate(-2.8, -2.8, 2.8, 2.8, 0.05), ...more.flat()]));
const walkTo = (walker, x, z, tries = 600) => {
  for (let i = 0; i < tries; i += 1) {
    const [dx, dz] = [x - walker.state.x, z - walker.state.z];
    if (Math.hypot(dx, dz) < 0.12) return true;
    walker.state.yaw = Math.atan2(-dx, -dz);
    walker.move(0.05, { ahead: 1 });
  }
  return false;
};

test('the map knows floor, steps, walls and the missing back', () => {
  const map = island(wall(-1, 1, 0, 1), plate(1, 1, 2, 2, 0.25));
  assert.equal(map.fits(0, 1), true);
  assert.equal(map.fits(0, 0), false, 'wall');
  assert.equal(map.fits(1.5, 1.5), true, 'a low step');
  assert.ok(Math.abs(map.height(1.5, 1.5) - 0.25) < 0.01);
  assert.equal(map.fits(0, -2), false, 'behind');
  assert.equal(map.fits(0, 3.1), false, 'off the edge');
  const [x, z] = nearestFree(map, 0, 0);
  assert.equal(map.fits(x, z), true);
});

test('nobody walks through walls or off the edge, also on a slow device', () => {
  const map = island(wall(-2.8, 2.8, 0.5, 1.2));
  const walker = createWalker({ count: 15, ring: 14, mapOf: () => map, bridge: null });
  assert.equal(walker.arrive(0), true);
  for (let i = 0; i < 40; i += 1) walker.move(0.5, { ahead: 1, run: true });
  assert.ok(walker.state.z > 14.5, `stopped at the wall: ${walker.state.z}`);
  for (let i = 0; i < 40; i += 1) walker.move(0.5, { ahead: -1, run: true });
  assert.ok(walker.state.z < 14 + 2.85, `stopped at the edge: ${walker.state.z}`);
});

test('a bridge leads to the next island, also when entered a little beside it', () => {
  const map = island();
  const walker = createWalker({ count: 15, ring: 14, mapOf: () => map, bridge: null });
  walker.arrive(0);
  const angle = (Math.PI * 2) / 15;
  // Straight at the middle of the next island, which is not quite the line of the bridge
  assert.equal(walkTo(walker, Math.sin(angle) * 14.2, Math.cos(angle) * 14.2), true);
  assert.equal(walker.near, 1);
});

test('without its map an island cannot be entered', () => {
  const walker = createWalker({ count: 15, ring: 14, mapOf: () => null, bridge: null });
  assert.equal(walker.arrive(3), false);
  assert.equal(walker.move(0.1, { ahead: 1 }), 0);
});
