import { LinearFilter, SRGBColorSpace, VideoTexture } from 'three';
import { projects } from '../data/content';
import { createPanel, INK } from './panel';

const two = (value) => String(value).padStart(2, '0');
const COLOURS = ['#eef4f8', '#ffb454', '#62c4ff', '#ff7d6b', '#7ee08a'];

/** All windows of the workspace. `world` has what they need: openLink, gearbox and the live sky. */
export function createWindows(world) {
  // ------------------------------------------------------------------ gameplay video
  const video = document.createElement('video');
  Object.assign(video, { src: '/botuga/trailer.mp4', poster: '/botuga/trailer.jpg', loop: true, muted: true, playsInline: true, preload: 'metadata' });
  const film = new VideoTexture(video);
  film.colorSpace = SRGBColorSpace;
  film.minFilter = LinearFilter;
  const game = createPanel({
    id: 'game',
    title: 'Botuga gameplay',
    width: 1.12,
    height: 0.83,
    picture: { texture: film, x: 28, y: 20, width: 1064, height: 598 },
    draw(ink, width) {
      ink.region(28, 20, 1064, 598, { key: 'film', press: toggle });
      ink.button(video.paused ? 'Play' : 'Pause', 28, 640, 170, 84, toggle, { key: 'play' });
      ink.button(video.muted ? 'Sound on' : 'Sound off', 214, 640, 210, 84, () => { video.muted = !video.muted; }, { key: 'sound' });
      ink.button('Play the game', width - 340, 640, 240, 84, () => world.openLink('/botuga/'), { on: true, size: 30 });
    },
  });
  function toggle() {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }
  video.play().catch(() => {}); // Silent, so browsers allow it. Otherwise it waits for the button.
  ['play', 'pause', 'volumechange'].forEach((name) => video.addEventListener(name, game.redraw));

  // ------------------------------------------------------------------ projects
  let shown = 0;
  const shownProjects = projects.filter(({ id }) => id !== 'stepwise' && id !== 'visionary');
  const work = createPanel({
    id: 'work',
    title: 'My projects',
    width: 0.94,
    height: 0.83,
    draw(ink, width, height) {
      shownProjects.forEach(({ name }, i) => {
        ink.button(name, 28, 24 + i * 92, 300, 78, () => { shown = i; }, { on: i === shown, size: 30, key: `project-${i}` });
      });
      const { name, summary, stack, links = [] } = shownProjects[shown];
      let y = ink.text(name, 366, 72, { size: 46, weight: 760 });
      y = ink.text(summary, 366, y + 4, { size: 30, color: INK.text, width: width - 410, lineHeight: 1.38 });
      if (stack) ink.text(stack, 366, y + 14, { size: 26, color: INK.muted, width: width - 410 });
      const main = links.find((link) => link.main) ?? links[0];
      if (main) ink.button(main.label, 366, height - 122, 360, 84, () => world.openLink(main.url), { on: true, size: 29 });
    },
  });

  // ------------------------------------------------------------------ drawing board
  const board = { lines: [], colour: COLOURS[1], open: null };
  const BOARD = { x: 28, y: 20, width: 844, height: 500 };
  const sketch = createPanel({
    id: 'sketch',
    title: 'Drawing board',
    width: 0.9,
    height: 0.73,
    draw(ink) {
      const { context } = ink;
      context.save();
      context.beginPath();
      context.roundRect(BOARD.x, BOARD.y, BOARD.width, BOARD.height, 18);
      context.fillStyle = 'rgba(5, 10, 16, 0.75)';
      context.fill();
      context.clip();
      context.lineCap = 'round';
      context.lineJoin = 'round';
      board.lines.forEach(({ colour, points }) => {
        context.strokeStyle = colour;
        context.lineWidth = 9;
        context.beginPath();
        points.forEach(([u, v], i) => {
          const x = BOARD.x + u * BOARD.width;
          const y = BOARD.y + v * BOARD.height;
          if (i === 0) context.moveTo(x, y);
          context.lineTo(x, y + (points.length === 1 ? 0.1 : 0));
        });
        context.stroke();
      });
      context.restore();
      if (!board.lines.length) ink.text('Pinch or press, and draw', BOARD.x + BOARD.width / 2, BOARD.y + BOARD.height / 2, { size: 34, color: INK.muted, align: 'center' });
      ink.region(BOARD.x, BOARD.y, BOARD.width, BOARD.height, {
        key: 'board',
        drag(u, v, first) {
          if (first) {
            board.open = { colour: board.colour, points: [] };
            board.lines.push(board.open);
          }
          const last = board.open.points[board.open.points.length - 1];
          const point = [Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))];
          if (!last || Math.hypot(last[0] - point[0], last[1] - point[1]) > 0.004) board.open.points.push(point);
        },
      });
      COLOURS.forEach((colour, i) => {
        const x = 66 + i * 82;
        const over = ink.region(x - 38, 540, 76, 84, { key: colour, press: () => { board.colour = colour; } });
        context.beginPath();
        context.arc(x, 582, colour === board.colour ? 30 : 22, 0, Math.PI * 2);
        context.fillStyle = colour;
        context.fill();
        if (colour === board.colour || over) {
          context.strokeStyle = INK.text;
          context.lineWidth = 4;
          context.stroke();
        }
      });
      ink.button('Undo', 500, 542, 140, 80, () => { board.lines.pop(); });
      ink.button('Clear', 656, 542, 140, 80, () => { board.lines = []; });
    },
  });

  // ------------------------------------------------------------------ clock and weather
  let minute = '';
  const clock = createPanel({
    id: 'clock',
    title: 'Now',
    width: 0.56,
    height: 0.46,
    draw(ink, width) {
      const now = new Date();
      ink.text(`${two(now.getHours())}:${two(now.getMinutes())}`, width / 2, 150, { size: 148, weight: 760, align: 'center' });
      ink.text(now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), width / 2, 216, { size: 34, color: INK.muted, align: 'center' });
      const sky = world.sky();
      ink.text(sky?.known ? `${sky.label}, ${sky.temperature} °C` : 'The sky follows your clock', width / 2, 290, { size: 36, weight: 620, color: INK.accent, align: 'center' });
    },
    tick() {
      const now = `${new Date().getMinutes()}${world.sky()?.label}${world.sky()?.temperature}`;
      if (now === minute) return;
      minute = now;
      clock.redraw();
    },
  });

  // ------------------------------------------------------------------ gearbox
  const { gearbox } = world;
  let picked = null;
  gearbox.onPick = (part) => {
    if (picked === part) return;
    picked = part;
    machine.redraw();
  };
  const machine = createPanel({
    id: 'machine',
    title: 'Planetary gearbox',
    width: 0.66,
    height: 0.74,
    draw(ink, width, height) {
      const wide = width - 76;
      ink.slider('Take apart', gearbox.state.wanted, 38, 54, wide, (value) => { gearbox.state.wanted = value; });
      ink.slider('Speed', gearbox.state.speed, 38, 168, wide, (value) => { gearbox.state.speed = value; });
      const y = ink.text(picked ? picked.name : 'Point at a part', 38, 312, { size: 38, weight: 720, color: INK.accent });
      ink.text(picked ? picked.text : 'Or pull one out with your hand.', 38, y, { size: 30, width: wide, lineHeight: 1.35 });
      ink.text('The output turns 3.7 times slower than the input.', 38, height - 168, { size: 25, color: INK.muted, width: wide });
      ink.button('Put together', 38, height - 108, 260, 82, () => gearbox.assemble());
    },
  });

  // ------------------------------------------------------------------ bar at the bottom
  const windows = [game, work, sketch, clock, machine];
  const names = { game: 'Game', work: 'Projects', sketch: 'Draw', clock: 'Clock', machine: 'Gearbox' };
  const dock = createPanel({
    id: 'dock',
    title: '',
    width: 1.22,
    height: 0.12,
    movable: false,
    draw(ink) {
      windows.forEach((panel, i) => {
        ink.button(names[panel.id], 18 + i * 172, 18, 160, 84, () => world.setOpen(panel, !panel.open), { on: panel.open, size: 29, key: panel.id });
      });
      ink.button('Arrange', 18 + windows.length * 172 + 12, 18, 300, 84, () => world.arrange(), { size: 29 });
    },
  });
  dock.faces = false;

  return {
    windows,
    dock,
    names,
    dispose() {
      video.pause();
      video.removeAttribute('src');
      video.load();
      film.dispose();
      [...windows, dock].forEach((panel) => panel.dispose());
    },
  };
}
