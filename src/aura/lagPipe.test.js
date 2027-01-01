import assert from 'node:assert/strict';
import test from 'node:test';
import { createLagPipe } from './lagPipe.js';
import { Clock } from './testing.js';

function setUp(settings) {
  const clock = new Clock();
  const sent = [];
  const got = [];
  const statuses = [];
  let inner;
  const pipe = createLagPipe(
    { open: (handlers) => { inner = handlers; }, send: (bytes) => sent.push({ value: bytes[0], at: clock.time }), close() {} },
    settings,
    clock,
  );
  pipe.open({ onMessage: (bytes) => got.push({ value: bytes[0], at: clock.time }), onStatus: (status) => statuses.push(status.state) });
  return { clock, pipe, sent, got, statuses, settings, arrive: (value) => inner.onMessage(new Uint8Array([value])), status: (state) => inner.onStatus({ state }) };
}

test('half of the lag is added each way', () => {
  const { clock, pipe, sent, got, arrive } = setUp({ lag: 200, jitter: 0 });
  pipe.send(new Uint8Array([1]));
  arrive(2);
  clock.runTo(1099);
  assert.equal(sent.length + got.length, 0);
  clock.runTo(1101);
  assert.deepEqual([sent, got], [[{ value: 1, at: 1100 }], [{ value: 2, at: 1100 }]]);
});

test('no lag passes messages straight on', () => {
  const { pipe, sent } = setUp({ lag: 0, jitter: 0 });
  pipe.send(new Uint8Array([1]));
  assert.equal(sent.length, 1);
});

test('jitter varies the delay but keeps the order', () => {
  const { clock, got, arrive } = setUp({ lag: 100, jitter: 200 });
  for (let i = 0; i < 200; i++) {
    arrive(i);
    clock.runTo(clock.time + 5);
  }
  clock.runTo(clock.time + 1000);
  assert.deepEqual(got.map(({ value }) => value), Array.from({ length: 200 }, (_, i) => i));
  const waits = got.map(({ at }, i) => at - (1000 + i * 5));
  assert.ok(Math.min(...waits) >= 50 && Math.max(...waits) <= 150.001 && Math.max(...waits) - Math.min(...waits) > 20);
});

test('order is kept when the lag is turned down', () => {
  const { clock, got, arrive, settings } = setUp({ lag: 400, jitter: 0 });
  arrive(1);
  settings.lag = 0;
  arrive(2);
  clock.runTo(2000);
  assert.deepEqual(got.map(({ value }) => value), [1, 2]);
});

test('messages in flight are lost with the connection', () => {
  const { clock, pipe, sent, got, statuses, arrive, status } = setUp({ lag: 200, jitter: 0 });
  status('connected');
  arrive(1);
  pipe.send(new Uint8Array([2]));
  status('reconnecting');
  clock.runTo(2000);
  assert.deepEqual([sent, got, statuses], [[], [], ['connected', 'reconnecting']]);
});
