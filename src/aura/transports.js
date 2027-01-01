import { decode, WELCOME } from './protocol.js';

// Status objects: { state: 'connecting' | 'connected' | 'reconnecting' | 'failed', reason }

const LOCAL_FAILED = 'The game server could not start in this browser. A current version of Chrome, Edge, Firefox or Safari is needed.';

// Runs the Go server, built as WebAssembly, in a Web Worker.
export function createWorkerTransport(url = '/aura/worker.js') {
  let worker = null;
  return {
    open({ onMessage, onStatus }) {
      onStatus({ state: 'connecting' });
      worker = new Worker(url);
      worker.onmessage = ({ data }) => {
        if (data instanceof Uint8Array) onMessage(data);
        else if (data === 'ready') onStatus({ state: 'connected' });
        else onStatus({ state: 'failed', reason: LOCAL_FAILED });
      };
      worker.onerror = () => onStatus({ state: 'failed', reason: LOCAL_FAILED });
    },
    send: (bytes) => worker?.postMessage(bytes),
    pause: (paused) => worker?.postMessage(paused ? 'pause' : 'resume'),
    close() {
      worker?.terminate();
      worker = null;
    },
  };
}

const FIRST_TRY_MS = 8000;
const GIVE_UP_MS = 30000;
const LONGEST_WAIT_MS = 5000;
const TRY_AGAIN_LATER = 1013; // The server sends this when every room is full.

export const retryWait = (attempt, random = Math.random()) => Math.min(LONGEST_WAIT_MS, 500 * 2 ** attempt) * (0.75 + random / 2);

// Connects to an online server. After a drop it tries again with the token from
// the welcome message, which gives the player their old fighter and score back.
export function createSocketTransport(address, { Socket = globalThis.WebSocket, tokens = new Map() } = {}) {
  let socket = null;
  let handlers = null;
  let timer = 0;
  let deadline = 0;
  let attempt = 0;
  let joined = false;

  const fail = (reason) => {
    const { onStatus } = handlers;
    stop();
    onStatus({ state: 'failed', reason });
  };

  const stop = () => {
    clearTimeout(timer);
    handlers = null;
    socket?.close();
    socket = null;
  };

  const connect = () => {
    const token = tokens.get(address);
    let current;
    try {
      current = new Socket(`${address}/play${token ? `?token=${encodeURIComponent(token)}` : ''}`);
    } catch {
      fail('The online server address cannot be used from this page.');
      return;
    }
    socket = current;
    let welcomed = false;
    current.binaryType = 'arraybuffer';
    current.onmessage = ({ data }) => {
      if (current !== socket || !(data instanceof ArrayBuffer)) return;
      const bytes = new Uint8Array(data);
      if (!welcomed) {
        const welcome = decode(bytes);
        if (welcome?.kind !== WELCOME) return;
        tokens.set(address, welcome.token);
        welcomed = true;
        joined = true;
        attempt = 0;
        deadline = 0;
        clearTimeout(timer);
        handlers.onStatus({ state: 'connected' });
      }
      handlers.onMessage(bytes);
    };
    current.onclose = ({ code }) => {
      if (current !== socket) return;
      socket = null;
      clearTimeout(timer);
      if (code === TRY_AGAIN_LATER) fail('The online server is full.');
      else retry();
    };
    timer = setTimeout(() => {
      socket = null;
      current.close();
      retry();
    }, FIRST_TRY_MS);
  };

  const retry = () => {
    deadline ||= performance.now() + (joined ? GIVE_UP_MS : FIRST_TRY_MS);
    const wait = retryWait(attempt++);
    if (performance.now() + wait > deadline) {
      fail(joined ? 'The connection to the online server was lost.' : 'The online server did not answer.');
      return;
    }
    if (joined) handlers.onStatus({ state: 'reconnecting' });
    timer = setTimeout(connect, wait);
  };

  return {
    open(next) {
      handlers = next;
      deadline = performance.now() + FIRST_TRY_MS;
      handlers.onStatus({ state: 'connecting' });
      connect();
    },
    send(bytes) {
      if (socket?.readyState === 1) socket.send(bytes);
    },
    close: stop,
  };
}

// Tokens last as long as the browser tab, so a page reload also resumes.
export const tabTokens = {
  get(address) {
    try {
      return sessionStorage.getItem(`aura ${address}`);
    } catch {
      return null;
    }
  },
  set(address, token) {
    try {
      sessionStorage.setItem(`aura ${address}`, token);
    } catch {
      // Storage can be blocked. Reconnecting then starts a new fighter.
    }
  },
};
