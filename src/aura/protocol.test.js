import assert from 'node:assert/strict';
import test from 'node:test';
import { decode, encodeInput, encodePing, PONG, SNAPSHOT, WELCOME, wrapAngle } from './protocol.js';
import { encodeSnapshot } from './testing.js';

test('an input has the layout the server reads', () => {
  const bytes = encodeInput({ seq: 258, moveX: -127, moveZ: 5, aim: 1.5, fire: true, viewTick: 100.5 });
  assert.deepEqual([...bytes], [1, 2, 1, 0, 0, 129, 5, 0x98, 0x3a, 1, 0, 0, 0xc9, 0x42]);
});

test('angles of any size are wrapped before sending', () => {
  const aimOf = (aim) => new DataView(encodeInput({ seq: 1, moveX: 0, moveZ: 0, aim, fire: false, viewTick: 0 }).buffer).getInt16(7, true);
  assert.equal(aimOf(7), Math.round((7 - 2 * Math.PI) * 10000));
  assert.ok(Math.abs(wrapAngle(-4) - (2 * Math.PI - 4)) < 1e-12);
});

test('welcome and pong are read', () => {
  assert.deepEqual(decode(new Uint8Array([1, 9, 30, 97, 98])), { kind: WELCOME, id: 9, tickRate: 30, token: 'ab' });
  const pong = encodePing(1234.5);
  pong[0] = PONG;
  assert.deepEqual(decode(pong), { kind: PONG, time: 1234.5 });
});

test('a snapshot is read', () => {
  const player = { id: 3, alive: true, bot: false, shield: true, away: false, health: 2, x: -10.5, z: 6.25, aim: -3.1, score: 300 };
  const shot = { shooter: 3, hit: 4, killed: true, from: { x: 1, z: 2 }, to: { x: -3, z: 4 } };
  const snapshot = { tick: 70000, lastSeq: 12, players: [player, { ...player, id: 4, alive: false, bot: true }], shots: [shot] };
  assert.deepEqual(decode(encodeSnapshot(snapshot)), { kind: SNAPSHOT, ...snapshot });
});

test('broken messages are ignored', () => {
  const bytes = encodeSnapshot({ tick: 1, lastSeq: 1, players: [{ id: 1, health: 3, x: 0, z: 0, aim: 0, score: 0 }], shots: [] });
  for (let length = 0; length < bytes.length; length++) assert.equal(decode(bytes.subarray(0, length)), null);
  assert.equal(decode(new Uint8Array([99, 1, 2])), null);
});
