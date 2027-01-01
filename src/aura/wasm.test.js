// Plays against the real server, compiled to WebAssembly, on a made-up clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createLagPipe } from './lagPipe.js';
import { Netcode } from './netcode.js';
import { TICK_MS } from './rules.js';
import { Clock } from './testing.js';

const folder = new URL('../../public/aura/', import.meta.url);

test('the WebAssembly server and the client agree through lag and jitter', async () => {
  const source = readFileSync(new URL('wasm_exec.js', folder), 'utf8');
  new Function('require', source)(createRequire(import.meta.url));
  const go = new globalThis.Go();
  const { instance } = await WebAssembly.instantiate(readFileSync(new URL('server.wasm', folder)), go.importObject);
  await new Promise((ready) => {
    globalThis.auraReady = () => setTimeout(ready);
    go.run(instance);
  });

  const clock = new Clock();
  const pipe = createLagPipe(
    { open: ({ onMessage }) => globalThis.auraStart(onMessage, 7), send: (bytes) => globalThis.auraReceive(bytes), close() {} },
    { lag: 200, jitter: 60 },
    clock,
  );
  const client = new Netcode((bytes) => pipe.send(bytes));
  pipe.open({ onMessage: (bytes) => client.receive(bytes, clock.time), onStatus() {} });
  clock.every(TICK_MS, () => globalThis.auraTick());

  const controls = { moveX: 0, moveZ: 0, aim: 0, fire: true };
  const corrections = [];
  let hits = 0;
  for (let frame = 0; frame < 60 * 40; frame++) {
    clock.runTo(clock.time + 1000 / 60);
    const view = client.frame(clock.time, () => controls);
    if (!view) continue;
    if (frame % 25 === 0) Object.assign(controls, { moveX: Math.cos(frame), moveZ: Math.sin(frame * 1.7) });
    const target = view.others.filter(({ alive }) => alive).sort((a, b) => Math.hypot(a.x - view.me.x, a.z - view.me.z) - Math.hypot(b.x - view.me.x, b.z - view.me.z))[0];
    if (target) controls.aim = Math.atan2(target.z - view.me.z, target.x - view.me.x);
    hits += view.events.filter(({ type }) => type === 'hit').length;
    if (view.me.alive) corrections.push(client.lastCorrection ?? 0);
  }
  corrections.sort((a, b) => a - b);
  assert.ok(corrections.length > 800);
  assert.ok(corrections[Math.floor(corrections.length * 0.9)] < 0.003, `${corrections[Math.floor(corrections.length * 0.9)]}`);
  assert.ok(hits > 5, `${hits} hits`);
});
