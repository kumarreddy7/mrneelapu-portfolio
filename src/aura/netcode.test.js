import assert from 'node:assert/strict';
import test from 'node:test';
import { createLagPipe } from './lagPipe.js';
import { Netcode } from './netcode.js';
import { move, TICK_MS } from './rules.js';
import { Clock, encodeSnapshot } from './testing.js';

const QUANTISED = 0.003; // Snapshots round positions to 2 mm
const ME = 1;
const OTHER = 2;

// A small server with the same timing rules as the real one: one input per
// tick, and a snapshot every second tick.
function game({ lag = 0, jitter = 0, x = -9, z = 2 } = {}) {
  const clock = new Clock();
  const settings = { lag, jitter };
  const me = { id: ME, alive: true, bot: false, shield: false, away: false, health: 3, x, z, aim: 0, score: 0 };
  const other = { ...me, id: OTHER, x: -5, z: 0 };
  const queue = [];
  let handlers;
  const receive = (bytes) => {
    if (bytes[0] === 1) queue.push(new DataView(bytes.buffer));
    else handlers.onMessage(bytes.fill(3, 0, 1)); // A ping comes back as a pong
  };
  const world = { tick: 0, me, other, lastSeq: 0, shots: [], history: new Map(), views: [], settings };
  const pipe = createLagPipe({ open: (h) => { handlers = h; }, send: (bytes) => receive(bytes.slice()), close() {} }, settings, clock);
  const client = new Netcode((bytes) => pipe.send(bytes));
  pipe.open({ onMessage: (bytes) => client.receive(bytes, clock.time), onStatus() {} });
  handlers.onMessage(new Uint8Array([1, ME, 30]));

  clock.every(TICK_MS, () => {
    for (let use = queue.length > 2 ? 2 : 1; use > 0 && queue.length; use--) {
      const input = queue.shift();
      world.lastSeq = input.getUint32(1, true);
      world.views.push(input.getFloat32(10, true));
      if (me.alive) Object.assign(me, move(me.x, me.z, input.getInt8(5), input.getInt8(6)));
    }
    world.tick += 1;
    world.onTick?.();
    world.history.set(world.tick, { ...other });
    if (world.tick % 2 === 0) {
      handlers.onMessage(encodeSnapshot({ tick: world.tick, lastSeq: world.lastSeq, players: [me, other], shots: world.shots }));
      world.shots = [];
    }
  });

  const controls = { moveX: 0, moveZ: 0, aim: 0, fire: false };
  const play = (ms, each = () => {}) => {
    const end = clock.time + ms;
    let view = null;
    while (clock.time < end) {
      clock.runTo(clock.time + 1000 / 60);
      view = client.frame(clock.time, () => controls);
      if (view) each(view);
    }
    return view;
  };
  return { clock, client, world, controls, play };
}

test('with 200 ms of lag, prediction moves the player on the next step', () => {
  const { client, controls, play } = game({ lag: 200 });
  const start = play(1000).me.x;
  controls.moveX = 1;
  assert.ok(play(2 * TICK_MS + 1).me.x > start + 0.05);
  let largest = 0;
  play(1500, () => { largest = Math.max(largest, client.stats(0).correction); });
  assert.ok(largest < QUANTISED, `corrected by ${largest}`);
  assert.ok(client.pending.length >= 6 && client.pending.length <= 9, `${client.pending.length} unconfirmed inputs`);
});

test('without prediction, the same move waits for the round trip', () => {
  const { client, controls, play } = game({ lag: 200 });
  client.settings.prediction = false;
  const start = play(1000).me.x;
  controls.moveX = 1;
  assert.ok(Math.abs(play(190).me.x - start) < QUANTISED);
  assert.ok(play(250).me.x > start + 0.2);
  assert.equal(client.stats(0).correction, null);
});

test('sliding along walls with jitter needs no correction', () => {
  const { client, controls, play, world } = game({ lag: 150, jitter: 80, x: -3, z: 0.4 });
  let largest = 0;
  play(500);
  for (const [moveX, moveZ] of [[1, 0.2], [0.7, 1], [-1, 0.4], [1, -1]]) {
    Object.assign(controls, { moveX, moveZ });
    play(900, () => { largest = Math.max(largest, client.stats(0).correction); });
  }
  assert.ok(largest < QUANTISED, `corrected by ${largest}`);
  Object.assign(controls, { moveX: 0, moveZ: 0 });
  const { me } = play(1000);
  assert.ok(Math.hypot(me.x - world.me.x, me.z - world.me.z) < QUANTISED);
});

test('a small push by the server is smoothed and ends in the right place', () => {
  const { client, controls, play, world } = game({ lag: 200 });
  controls.moveZ = 0.5;
  let last = play(500).me;
  world.me.x += 0.8;
  let jump = 0;
  let corrected = 0;
  play(1200, ({ me }) => {
    jump = Math.max(jump, Math.abs(me.x - last.x));
    corrected = Math.max(corrected, client.stats(0).correction);
    last = me;
  });
  assert.ok(Math.abs(corrected - 0.8) < 0.01, `corrected by ${corrected}`);
  assert.ok(jump > 0.05 && jump < 0.3, `moved ${jump} in one frame`);
  assert.ok(Math.abs(last.x - world.me.x) < QUANTISED);
});

test('with smoothing off, or a large push, the correction is immediate', () => {
  for (const [smoothing, push] of [[false, 0.8], [true, 4]]) {
    const { client, play, world } = game({ lag: 100 });
    client.settings.smoothing = smoothing;
    let last = play(500).me;
    world.me.x += push;
    let jump = 0;
    play(500, ({ me }) => {
      jump = Math.max(jump, me.x - last.x);
      last = me;
    });
    assert.ok(Math.abs(jump - push) < 0.01, `moved ${jump} of ${push}`);
  }
});

test('a dead player stops, and a respawn is shown at once', () => {
  const { controls, play, world } = game({ lag: 200 });
  controls.moveX = 0.5;
  play(500);
  Object.assign(world.me, { alive: false, health: 0 });
  let events = [];
  const dead = play(600, (view) => events.push(...view.events));
  assert.deepEqual(events, [{ type: 'hurt', health: 0 }]);
  assert.ok(!dead.me.alive && Math.abs(dead.me.x - world.me.x) < QUANTISED);
  controls.moveX = 0;
  play(300);
  Object.assign(world.me, { alive: true, health: 3, x: -8.2, z: 2 });
  let between = 0;
  play(300, ({ me }) => { if (me.x > dead.me.x + 0.01 && me.x < -8.21) between += 1; });
  assert.equal(between, 0);
});

for (const [lag, jitter] of [[0, 0], [200, 0], [120, 100]]) {
  test(`other players are shown where they were, never ahead (lag ${lag}, jitter ${jitter})`, () => {
    const { client, play, world } = game({ lag, jitter });
    world.onTick = () => { world.other.z = 3 * Math.sin(world.tick / 12); };
    play(2500);
    let previous = 0;
    let waiting = 0;
    let frames = 0;
    play(4000, (view) => {
      assert.ok(view.shownTick <= client.timeline.newest.tick && view.shownTick >= previous);
      if (view.shownTick === previous) waiting += 1;
      previous = view.shownTick;
      frames += 1;
      const before = world.history.get(Math.floor(view.shownTick));
      const after = world.history.get(Math.ceil(view.shownTick));
      const truth = before.z + (after.z - before.z) * (view.shownTick % 1);
      // Snapshots are two ticks apart, so a curve is cut by a few millimetres.
      assert.ok(Math.abs(view.others[0].z - truth) < 0.02, `${view.others[0].z} instead of ${truth}`);
    });
    assert.ok(waiting / frames < 0.03, `the view stood still in ${waiting} of ${frames} frames`);
  });
}

test('the interpolation delay grows with jitter', () => {
  const delay = (jitter) => {
    const { client, clock, play } = game({ lag: 100, jitter });
    play(4000);
    return client.stats(clock.time).delay;
  };
  const steady = delay(0);
  assert.ok(steady > 65 && steady < 100, `${steady} ms`);
  assert.ok(delay(150) > steady + 25);
});

test('inputs carry the moment that was on screen', () => {
  const { play, world } = game({ lag: 100 });
  const shown = [];
  play(2000, ({ shownTick }) => shown.push(Math.fround(shownTick)));
  for (const view of world.views.slice(-20)) assert.ok(shown.includes(view));
});

test('the player sees their own beam at once and only once', () => {
  const { controls, play, world } = game({ lag: 200, z: 0 });
  play(1000);
  controls.fire = true;
  const beams = [];
  play(60, ({ events }) => beams.push(...events));
  controls.fire = false;
  assert.equal(beams.length, 1);
  assert.ok(Math.abs(beams[0].to.x - -5.45) < 0.01, 'stops at the other player');
  world.shots = [{ shooter: ME, hit: OTHER, killed: false, from: { x: -9, z: 0 }, to: { x: -5.45, z: 0 } }];
  const later = [];
  play(600, ({ events }) => later.push(...events));
  assert.deepEqual(later.map(({ type }) => type), ['hit']);
});

test('the estimated server clock is close to the real one', () => {
  const { client, clock, play, world } = game({ lag: 200 });
  play(3000);
  assert.ok(Math.abs(client.stats(clock.time).roundTrip - 200) < 1);
  assert.ok(Math.abs(client.stats(clock.time).serverTick - world.tick) < 2);
});

test('a pause does not leave the view behind', () => {
  const { client, clock, play } = game({ lag: 50 });
  play(1000);
  const { tick } = client.timeline.newest;
  client.timeline.add({ ...client.timeline.newest, tick: tick + 2 }, clock.time + 20000);
  const shown = client.timeline.advance(clock.time + 20000);
  assert.ok(shown >= tick && shown <= tick + 2);
});

test('after a dropped connection, inputs start again from 1 and only after the welcome', () => {
  const sent = [];
  const client = new Netcode((bytes) => { if (bytes[0] === 1) sent.push(new DataView(bytes.buffer).getUint32(1, true)); });
  const player = { id: ME, alive: true, health: 3, x: -9, z: 2, aim: 0, score: 4 };
  const snapshot = encodeSnapshot({ tick: 10, lastSeq: 0, players: [player], shots: [] });
  const still = () => ({ moveX: 0, moveZ: 0, aim: 0, fire: false });
  const welcome = new Uint8Array([1, ME, 30]);
  let now = 0;
  const run = () => { for (const end = now + 200; now < end; now += 20) client.frame(now, still); };
  client.receive(welcome, now);
  client.receive(snapshot, now);
  run();
  const last = sent.at(-1);
  assert.ok(last > 3);
  client.stop();
  client.receive(snapshot, now);
  run();
  assert.equal(sent.at(-1), last);
  client.receive(welcome, now);
  client.receive(snapshot, now);
  run();
  assert.equal(sent[sent.indexOf(last) + 1], 1);
});
