import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as rules from './rules.js';

const server = JSON.parse(readFileSync(new URL('../../projects/aura-protocol/testdata/movement.json', import.meta.url)));

test('the constants and walls match the server', () => {
  assert.equal(rules.TICK_RATE, server.tickRate);
  assert.equal(rules.HALF_WIDTH, server.halfWidth);
  assert.equal(rules.HALF_DEPTH, server.halfDepth);
  assert.equal(rules.RADIUS, server.radius);
  assert.equal(rules.SPEED, server.speed);
  assert.equal(rules.BEAM_RANGE, server.beamRange);
  assert.equal(rules.BEAM_TICKS, server.beamTicks);
  assert.deepEqual(rules.WALLS, server.walls.map((w) => ({ x: w.X, z: w.Z, halfX: w.HalfX, halfZ: w.HalfZ })));
});

test('every recorded path matches the server', () => {
  assert.ok(server.cases.length > 0);
  let furthest = 0;
  for (const { x, z, moves, places } of server.cases) {
    let place = { x, z };
    moves.forEach(([moveX, moveZ], i) => {
      place = rules.move(place.x, place.z, moveX, moveZ);
      furthest = Math.max(furthest, Math.abs(place.x - places[i][0]), Math.abs(place.z - places[i][1]));
    });
  }
  assert.ok(furthest < 1e-9, `off by ${furthest}`);
});

test('a drawn beam stops at walls and targets', () => {
  assert.ok(Math.abs(rules.beamLength(-4, 0, 0) - 2.6) < 1e-9);
  assert.equal(rules.beamLength(-10.5, -6.5, Math.PI / 2), rules.BEAM_RANGE);
  assert.ok(Math.abs(rules.beamLength(-4, 0, 0, [{ x: -2, z: 0 }]) - 1.55) < 1e-9);
  assert.ok(Math.abs(rules.beamLength(-4, 0, 0, [{ x: -6, z: 0 }]) - 2.6) < 1e-9);
});
