// Runs the Go game server (server.wasm) and calls it 30 times a second.
const scope = self;
scope.importScripts('wasm_exec.js');

const TICK_MS = 1000 / 30;
const LONGEST_CATCH_UP_MS = 250;

let timer = 0;
let due = 0;

// Each tick is timed from the last planned one, not from when the timer fired,
// so small timer delays do not add up.
function tick() {
  const now = performance.now();
  if (now - due > LONGEST_CATCH_UP_MS) due = now;
  while (due <= now) {
    scope.auraTick();
    due += TICK_MS;
  }
  timer = setTimeout(tick, due - performance.now());
}

const pause = () => clearTimeout(timer);

function resume() {
  clearTimeout(timer);
  due = performance.now();
  tick();
}

async function load(go) {
  const response = await fetch('server.wasm');
  if (!response.ok) throw new Error(`server.wasm: ${response.status}`);
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), go.importObject);
  return instance;
}

let paused = false;
let running = false;

scope.onmessage = ({ data }) => {
  if (typeof data !== 'string') {
    if (running) scope.auraReceive(data);
    return;
  }
  paused = data === 'pause';
  if (!running) return;
  if (paused) pause();
  else resume();
};

// Called by the Go program, which can only be called back once this returns.
scope.auraReady = () => setTimeout(() => {
  running = true;
  scope.postMessage('ready');
  scope.auraStart((bytes) => scope.postMessage(bytes, [bytes.buffer]), Math.floor(Math.random() * 2 ** 31));
  if (!paused) resume();
});

const go = new scope.Go();
load(go)
  .then((instance) => go.run(instance))
  .catch((error) => {
    console.error(error);
    scope.postMessage('failed');
  });
