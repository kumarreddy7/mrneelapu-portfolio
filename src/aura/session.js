import { createControls } from './controls.js';
import { createLagPipe } from './lagPipe.js';
import { Netcode } from './netcode.js';
import { createRenderer } from './renderer.js';
import { createSocketTransport, createWorkerTransport, tabTokens } from './transports.js';

const REPORT_EVERY_MS = 250;
const RATE_WINDOW = 8; // Reports used for the kB/s figures: two seconds
const SILENT_MS = 1500;

// The online server to use, if any, from ?server=wss://host or the build setting.
export function onlineAddress() {
  const asked = new URLSearchParams(window.location.search).get('server') || import.meta.env.VITE_AURA_SERVER;
  if (!asked) return null;
  try {
    const url = new URL(asked);
    return url.protocol === 'wss:' || url.protocol === 'ws:' ? url.origin : null;
  } catch {
    return null;
  }
}

// Joins the connection, the netcode, the controls and the picture, and runs
// them while the game is on screen.
//   settings is read on every frame, so the page can change it at any time.
//   onStatus gets { state, online, notice }, onReport gets the live numbers.
export function startSession({ stage, view, movePad, aimPad, settings, onStatus, onReport }) {
  const renderer = createRenderer(view);
  const controls = createControls({ stage, view, movePad, aimPad, renderer });
  const traffic = { down: 0, up: 0, samples: [] };
  let pipe = null;
  let heard = 0;
  const netcode = new Netcode((bytes) => {
    traffic.up += bytes.length;
    pipe.send(bytes);
  });
  netcode.settings = settings;

  const connect = (address, notice = '') => {
    pipe = createLagPipe(address ? createSocketTransport(address, { tokens: tabTokens }) : createWorkerTransport(), settings);
    pipe.open({
      onMessage(bytes) {
        traffic.down += bytes.length;
        heard = performance.now();
        netcode.receive(bytes, heard);
      },
      onStatus({ state, reason }) {
        if (state !== 'connected') netcode.stop();
        if (state === 'failed' && address) {
          connect(null, `${reason} You are playing the version that runs in this browser.`);
          return;
        }
        onStatus({ state, online: address ? new URL(address).host : null, notice: state === 'failed' ? reason : notice });
      },
    });
    pipe.pause(!running);
  };

  let request = 0;
  let onScreen = true;
  let running = false;
  const draw = () => {
    request = requestAnimationFrame(draw);
    const now = performance.now();
    const shown = netcode.frame(now, () => controls.read());
    const aim = controls.updateAim(shown?.me);
    renderer.draw({ view: shown, aim, theme: settings.theme, calm: settings.calm, showServer: settings.showServer }, now);
  };
  const update = () => {
    const next = onScreen && document.visibilityState === 'visible';
    if (next === running) return;
    running = next;
    pipe?.pause(!running);
    cancelAnimationFrame(request);
    if (running) request = requestAnimationFrame(draw);
  };

  const report = () => {
    const now = performance.now();
    netcode.ping(now); // Keeps an online connection open while the page is hidden
    traffic.samples.push({ now, down: traffic.down, up: traffic.up });
    if (traffic.samples.length > RATE_WINDOW) traffic.samples.shift();
    if (!running) return;
    const [first] = traffic.samples;
    const seconds = Math.max(0.001, (now - first.now) / 1000);
    const { players, ...numbers } = netcode.stats(now);
    onReport({
      ...numbers,
      down: (traffic.down - first.down) / seconds / 1000,
      up: (traffic.up - first.up) / seconds / 1000,
      silent: heard > 0 && now - heard > SILENT_MS + settings.lag,
      id: netcode.id,
      players: [...players].sort((a, b) => b.score - a.score || a.id - b.id),
    });
  };

  const resizes = new ResizeObserver(() => renderer.resize());
  resizes.observe(view);
  const screen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  });
  screen.observe(view);
  document.addEventListener('visibilitychange', update);
  const timer = setInterval(report, REPORT_EVERY_MS);
  connect(onlineAddress());
  update();

  return {
    close() {
      cancelAnimationFrame(request);
      clearInterval(timer);
      resizes.disconnect();
      screen.disconnect();
      document.removeEventListener('visibilitychange', update);
      pipe.close();
      controls.dispose();
      renderer.dispose();
    },
  };
}
