import assert from 'node:assert/strict';
import test from 'node:test';
import { createSocketTransport, retryWait } from './transports.js';

class FakeSocket {
  static opened = [];

  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.sent = [];
    FakeSocket.opened.push(this);
  }

  send(bytes) {
    this.sent.push(bytes);
  }

  close() {
    this.readyState = 3;
  }

  drop(code = 1006) {
    this.readyState = 3;
    this.onclose({ code });
  }
}

const welcome = (token) => new Uint8Array([1, 5, 30, ...new TextEncoder().encode(token)]).buffer;

function connect(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  FakeSocket.opened = [];
  const tokens = new Map();
  const statuses = [];
  const messages = [];
  const transport = createSocketTransport('wss://game.example', { Socket: FakeSocket, tokens });
  transport.open({ onMessage: (bytes) => messages.push(bytes), onStatus: (status) => statuses.push(status) });
  return { transport, tokens, statuses, messages, sockets: FakeSocket.opened, states: () => statuses.map(({ state }) => state) };
}

test('a dropped connection comes back with its token', (t) => {
  const { transport, sockets, states, messages } = connect(t);
  assert.equal(sockets[0].url, 'wss://game.example/play');
  sockets[0].onmessage({ data: welcome('abc') });
  assert.deepEqual(states(), ['connecting', 'connected']);
  sockets[0].drop();
  t.mock.timers.tick(1000);
  assert.equal(sockets[1].url, 'wss://game.example/play?token=abc');
  sockets[1].onmessage({ data: welcome('abc') });
  assert.deepEqual(states(), ['connecting', 'connected', 'reconnecting', 'connected']);
  assert.equal(messages.length, 2);
  transport.send(new Uint8Array([1]));
  assert.equal(sockets[1].sent.length, 1);
});

test('a full server is reported at once', (t) => {
  const { sockets, statuses } = connect(t);
  sockets[0].drop(1013);
  assert.deepEqual(statuses.at(-1), { state: 'failed', reason: 'The online server is full.' });
});

test('a server that never answers is given up on', (t) => {
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  const { sockets, states } = connect(t);
  for (let i = 0; i < 20 && states().at(-1) !== 'failed'; i++) {
    if (sockets.at(-1).readyState === 1) sockets.at(-1).drop();
    time += 1000;
    t.mock.timers.tick(1000);
  }
  assert.equal(states().at(-1), 'failed');
  assert.ok(sockets.length > 1 && time <= 9000);
});

test('nothing is reported after closing', (t) => {
  const { transport, sockets, states } = connect(t);
  transport.close();
  sockets[0].onclose({ code: 1006 });
  t.mock.timers.tick(20000);
  assert.deepEqual(states(), ['connecting']);
  assert.equal(sockets.length, 1);
});

test('waits grow up to a limit', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map((attempt) => retryWait(attempt, 0.5)), [500, 1000, 2000, 4000, 5000, 5000]);
});
