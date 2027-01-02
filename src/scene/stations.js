const clamp = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);

const BAR_A_X = -0.93;
const BAR_B_X = -0.18;

/** Lifts a bar, carries it to the other slot and lowers it. Later it goes back. */
function swapBars(object, time, start, distance, aside) {
  const beat = (time % 12) / 6;
  const there = smooth(clamp(((beat % 1) * 6 - 2.3) / 1.2));
  const up = smooth(clamp(((beat % 1) * 6 - 1.2) / 1)) - smooth(clamp(((beat % 1) * 6 - 3.7) / 1));
  object.position.x = start.position.x + distance * (beat < 1 ? there : 1 - there);
  object.position.y = start.position.y + up * 0.62; // Clears the bars in between
  object.position.z = start.position.z + smooth(clamp(up * 4 - 3)) * aside; // So the two pass side by side
}

const TUBE = { left: -0.86, right: 0.9, leftEnd: 1.5, rightEnd: 1.42, top: 2.62, bend: 0.52 };

/** Places the capsule along the tube: up, round a bend, across, round a bend, down. */
function followTube(object, part) {
  const { left, right, leftEnd, rightEnd, top, bend } = TUBE;
  const arc = (Math.PI / 2) * bend;
  const lengths = [top - bend - leftEnd, arc, right - left - bend * 2, arc, top - bend - rightEnd];
  let along = part * lengths.reduce((sum, length) => sum + length, 0);
  let piece = 0;
  while (piece < 4 && along > lengths[piece]) {
    along -= lengths[piece];
    piece += 1;
  }
  const turn = along / bend;
  const [x, y, angle] = [
    () => [left, leftEnd + along, Math.PI / 2],
    () => [left + bend * (1 - Math.cos(turn)), top - bend * (1 - Math.sin(turn)), Math.PI / 2 - turn],
    () => [left + bend + along, top, 0],
    () => [right - bend * (1 - Math.sin(turn)), top - bend * (1 - Math.cos(turn)), -turn],
    () => [right, top - bend - along, -Math.PI / 2],
  ][piece]();
  object.position.x = x;
  object.position.y = y;
  object.rotation.z = angle;
}

/**
 * The islands, in page order. Each id matches a data-stop in the page and the
 * files public/world/<id>.glb, <id>-day.webp and <id>-night.webp.
 *
 * With `hd` there is a finer model too, <id>-hd.glb with its own pictures, for visits from close by.
 * Its number goes up with every new bake, so that no browser mixes an old model with new pictures.
 * `from` is where visitors on foot arrive, if the usual place in front has something in the way.
 * `rim` is explained in walkMap.js.
 * `moving` animates objects by their name in the .glb. Positions in `glows` and
 * paths are in the island's own space: +Z faces the camera, 1 unit is 1 metre.
 */
export const STATIONS = [
  { id: 'wehire', label: 'HiringHat', hd: 2, from: [-0.75, 2.25] },
  {
    id: 'field-assist',
    label: 'Field Assist',
    hd: 1,
    moving: { propeller: (object, time) => { object.rotation.z = -time * 1.4; } },
  },
  {
    id: 'aura',
    label: 'Aura Protocol',
    hd: 1,
    moving: Object.fromEntries(['robot_a', 'robot_b'].map((name, i) => [name, (object, time) => {
      const angle = time * 0.42 + i * Math.PI + Math.sin(time * 0.8 + i * 2) * 0.3;
      object.position.x = Math.cos(angle) * 1.35;
      object.position.z = -Math.sin(angle) * 1.35;
      object.rotation.y = angle + Math.PI / 2;
    }])),
  },
  {
    id: 'stepwise',
    label: 'Stepwise',
    hd: 1,
    moving: {
      bar_a: (object, time, start) => swapBars(object, time, start, BAR_B_X - BAR_A_X, 0.09),
      bar_b: (object, time, start) => swapBars(object, time, start, BAR_A_X - BAR_B_X, -0.09),
    },
  },
  {
    id: 'tas-shooting',
    label: 'Botuga',
    hd: 1,
    moving: {
      target: (object, time, start) => {
        // Falls back when hit, then stands up again.
        const beat = time % 5;
        const down = smooth(clamp((beat - 2.5) / 0.25)) - smooth(clamp((beat - 4) / 0.7));
        object.rotation.x = start.rotation.x - down * 1.35;
      },
    },
  },
  // The terrace of the workspace in real size, made smaller and turned to show its front
  {
    id: 'visionary',
    label: 'Visionary XR',
    rim: true,
    fit: { scale: 0.58, turn: Math.PI, raise: 0 },
    glows: [[-1.54, 0.14, 1.52, 0.5, '#ff9c48'], [1.36, 0.12, -0.58, 0.4, '#ff9c48'], [-0.46, 0.39, -0.95, 0.6, '#ffc080']],
  },
  {
    id: 'repair-guide',
    label: 'Repair Guide MR',
    hd: 1,
    glows: [[-0.16, 2.85, -0.01, 1.1, '#ffb870']],
    moving: {
      wrench: (object, time, start) => {
        // Tightens with one slow swing, then goes back for the next.
        const beat = time % 4;
        object.rotation.y = start.rotation.y - (smooth(clamp(beat / 1.6)) - smooth(clamp((beat - 2.2) / 1.2))) * 0.9;
      },
    },
  },
  {
    id: 'quick-drop',
    label: 'Quick Drop',
    hd: 1,
    moving: {
      capsule: (object, time) => {
        // Waits at one end, flies through the tube, waits, and comes back.
        const beat = (time % 9) / 4.5;
        const trip = smooth(clamp((beat % 1) * 4.5 / 1.9));
        followTube(object, beat < 1 ? trip : 1 - trip);
      },
    },
  },
  {
    id: 'next',
    label: 'Building next',
    hd: 1,
    rim: true,
    moving: { hook: (object, time) => { object.rotation.z = Math.sin(time * 1.1) * 0.07; } },
  },
  {
    id: 'spatial-grid',
    label: 'Spatial Grid',
    hd: 1,
    moving: { valve: (object, time, start) => { object.rotation.z = start.rotation.z + Math.sin(time * 0.5) * 1.1; } },
  },
  { id: 'freelance', label: 'Freelance', hd: 1 },
  { id: 'indium', label: 'Indium, CSR2', hd: 1 },
  { id: 'golive', label: 'GoLive Games', hd: 1 },
  {
    id: 'colour-moon',
    label: 'Colour Moon',
    hd: 1,
    moving: {
      dice: (object, time, start) => {
        // Rests, then hops once and lands on another side.
        const beat = time / 3.2;
        const t = Math.min(1, (beat % 1) * 3.2 / 0.9);
        const turns = Math.floor(beat) + t * t * (3 - 2 * t);
        object.position.y = start.position.y + Math.sin(Math.min(1, t) * Math.PI) * 0.75;
        object.rotation.reorder('YXZ'); // Tumbles along its own side, whichever way it is turned
        object.rotation.x = turns * (Math.PI / 2);
      },
    },
  },
  { id: 'contact', label: 'Contact', hd: 1 },
];
