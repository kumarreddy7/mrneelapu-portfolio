// A tiny software renderer on a 2D canvas: flat shading, far faces drawn first.
// It needs no WebGL, so it also works on old phones.

const START = { yaw: -0.62, pitch: 0.36 };
const ENTRY_TURN = 1.5;
const ENTRY_MS = 1100;
const CAMERA_DISTANCE = 7.5;
const LIGHT = normalize([-0.35, 0.8, 0.55]);

const AXES = [
  { direction: [1, 0, 0], color: '--axis-x', label: 'X' },
  { direction: [0, 1, 0], color: '--axis-y', label: 'Y' },
  { direction: [0, 0, 1], color: '--axis-z', label: 'Z' },
];

function normalize(v) {
  const length = Math.hypot(...v);
  return v.map((n) => n / length);
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Outline of a rounded rectangle at depth z, counterclockwise seen from the front. */
function roundedOutline(width, height, radius, z, [x0, y0] = [0, 0], steps = 5) {
  const points = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], corner) => {
    for (let i = 0; i <= steps; i += 1) {
      const angle = ((corner + i / steps) * Math.PI) / 2;
      points.push([
        x0 + sx * (width / 2 - radius) + Math.cos(angle) * radius,
        y0 + sy * (height / 2 - radius) + Math.sin(angle) * radius,
        z,
      ]);
    }
  });
  return points;
}

/** Quads joining each outline to the next one, then a cap on each end. */
function loft(outlines, shade, capShade) {
  const faces = [];
  outlines.slice(1).forEach((front, index) => {
    const back = outlines[index];
    front.forEach((_, i) => {
      const next = (i + 1) % front.length;
      faces.push({ points: [back[i], back[next], front[next], front[i]], shade });
    });
  });
  faces.push({ points: outlines[outlines.length - 1], shade: capShade, outlined: true });
  faces.push({ points: [...outlines[0]].reverse(), shade: capShade });
  return faces;
}

/** A strap: two edges running side by side, visible from both sides. */
function strap(edge, steps, shade) {
  return Array.from({ length: steps }, (_, i) => {
    const [a, b] = edge(i / steps);
    const [c, d] = edge((i + 1) / steps);
    return { points: [a, b, d, c], shade, twoSided: true };
  });
}

const HEADSET = [
  // `onTop` pulls a face forward in the drawing order. The cameras sit on the front plate.
  // Soft face cushion, body, then the front plate
  ...loft([roundedOutline(1.86, 1.0, 0.42, -0.34), roundedOutline(1.94, 1.06, 0.42, -0.02)], 2, 2),
  ...loft(
    [
      roundedOutline(2.1, 1.16, 0.46, 0),
      roundedOutline(2.16, 1.2, 0.48, 0.34),
      roundedOutline(2.08, 1.12, 0.46, 0.58),
      roundedOutline(1.9, 0.96, 0.42, 0.7),
    ],
    0,
    0,
  ),
  ...[-0.6, 0, 0.6].map((x) => ({ points: roundedOutline(0.24, 0.56, 0.12, 0.715, [x, 0]), shade: 2, outlined: true, onTop: 1 })),
  // Strap around the head
  ...strap((t) => {
    const angle = Math.PI * t;
    const x = Math.cos(angle) * 1.04;
    const z = -0.05 - Math.sin(angle) * 1.75;
    const half = 0.13 + Math.sin(angle) * 0.08;
    return [[x, -half, z], [x, half, z]];
  }, 20, 1),
  // Strap over the top
  ...strap((t) => {
    const angle = Math.PI * t;
    const z = -0.86 + Math.cos(angle) * 0.92;
    const y = 0.5 - t * 0.34 + Math.sin(angle) * 0.62;
    return [[-0.14, y, z], [0.14, y, z]];
  }, 14, 1),
];

export function createHeadsetScene(canvas) {
  const context = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let { yaw, pitch } = START;
  let velocity = 0;
  let drag = null;
  let frame = 0;
  let entryStart = still ? null : performance.now();
  let width = 0;
  let height = 0;
  let colors = {};

  function rotate([x, y, z]) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  }

  function project([x, y, z]) {
    const scale = (Math.min(width / 4.6, height / 3.9) * CAMERA_DISTANCE) / (CAMERA_DISTANCE - z);
    return [width / 2 + x * scale, height * 0.52 - y * scale];
  }

  function drawFloor() {
    context.strokeStyle = colors.grid;
    context.lineWidth = 1;
    context.beginPath();
    for (let i = -3; i <= 3; i += 1) {
      for (const line of [[[i, -1.1, -3], [i, -1.1, 3]], [[-3, -1.1, i], [3, -1.1, i]]]) {
        context.moveTo(...project(rotate(line[0])));
        context.lineTo(...project(rotate(line[1])));
      }
    }
    context.stroke();
  }

  function drawHeadset() {
    const faces = [];
    HEADSET.forEach(({ points: original, shade, twoSided, outlined, onTop = 0 }) => {
      const points = original.map(rotate);
      const middle = [0, 1, 2].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / points.length);
      const toCamera = [-middle[0], -middle[1], CAMERA_DISTANCE - middle[2]];
      const third = points[Math.floor(points.length / 2)];
      let normal = normalize(cross(sub(points[1], points[0]), sub(third, points[0])));
      if (dot(normal, toCamera) <= 0) {
        if (!twoSided) return;
        normal = normal.map((n) => -n);
      }
      faces.push({ points, outlined, shade, depth: Math.hypot(...toCamera) - onTop, light: Math.max(0, dot(normal, LIGHT)) });
    });
    faces.sort((a, b) => b.depth - a.depth);
    context.lineJoin = 'round';
    context.lineWidth = 1;
    faces.forEach(({ points, light, shade, outlined }) => {
      const [dark, bright] = colors.shades[shade];
      const tone = `rgb(${dark.map((value, i) => Math.round(value + (bright[i] - value) * light)).join(',')})`;
      context.beginPath();
      points.forEach((point, i) => context[i ? 'lineTo' : 'moveTo'](...project(point)));
      context.closePath();
      context.fillStyle = tone;
      context.fill();
      // The stroke hides hairline gaps between neighbouring faces.
      context.strokeStyle = outlined ? colors.edge : tone;
      context.stroke();
    });
  }

  function drawAxes() {
    const origin = project(rotate([0, 0, 0]));
    AXES.map((axis) => ({ ...axis, end: rotate(axis.direction.map((n) => n * 1.9)) }))
      .sort((a, b) => a.end[2] - b.end[2])
      .forEach(({ end, color, label }) => {
        const tip = project(end);
        const angle = Math.atan2(tip[1] - origin[1], tip[0] - origin[0]);
        const length = Math.hypot(tip[0] - origin[0], tip[1] - origin[1]);
        const head = Math.min(13, length * 0.4);
        context.strokeStyle = colors[color];
        context.fillStyle = colors[color];
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(...origin);
        context.lineTo(tip[0] - Math.cos(angle) * head, tip[1] - Math.sin(angle) * head);
        context.stroke();
        context.beginPath();
        context.moveTo(...tip);
        for (const side of [-1, 1]) {
          const a = angle + Math.PI + side * 0.42;
          context.lineTo(tip[0] + Math.cos(a) * head * 1.15, tip[1] + Math.sin(a) * head * 1.15);
        }
        context.closePath();
        context.fill();
        context.font = '600 13px "Archivo Variable", sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(label, tip[0] + Math.cos(angle) * 14, tip[1] + Math.sin(angle) * 14);
      });
  }

  function draw() {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    drawFloor();
    drawHeadset();
    drawAxes();
  }

  function tick(now) {
    frame = 0;
    if (entryStart !== null) {
      const t = Math.min(1, (now - entryStart) / ENTRY_MS);
      yaw = START.yaw - ENTRY_TURN * (1 - t) ** 3;
      if (t === 1) entryStart = null;
    } else if (!drag && Math.abs(velocity) > 0.0005) {
      yaw += velocity;
      velocity *= 0.94;
    }
    draw();
    if (entryStart !== null || (!drag && Math.abs(velocity) > 0.0005)) requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function turn(dx, dy) {
    yaw += dx;
    pitch = Math.max(-0.5, Math.min(1.1, pitch + dy));
    requestDraw();
  }

  function readColors() {
    const style = getComputedStyle(document.documentElement);
    const read = (name) => style.getPropertyValue(name).trim();
    const rgb = (name) => read(name).split(',').map(Number);
    colors = {
      grid: read('--scene-grid'),
      edge: read('--scene-edge'),
      shades: [0, 1, 2].map((i) => [rgb(`--scene-${i}-dark`), rgb(`--scene-${i}-light`)]),
      ...Object.fromEntries(AXES.map(({ color }) => [color, read(color)])),
    };
    requestDraw();
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 2.5);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    requestDraw();
  }

  const handlers = {
    pointerdown(event) {
      entryStart = null;
      velocity = 0;
      drag = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    },
    pointermove(event) {
      if (!drag) return;
      const dx = (event.clientX - drag.x) * 0.01;
      const dy = (event.clientY - drag.y) * 0.01;
      drag = { x: event.clientX, y: event.clientY };
      velocity = still ? 0 : dx;
      turn(dx, dy);
    },
    pointerup() {
      drag = null;
      requestDraw();
    },
    pointercancel() {
      drag = null;
      velocity = 0;
    },
    keydown(event) {
      const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[event.key];
      if (!step) return;
      event.preventDefault();
      entryStart = null;
      velocity = 0;
      turn(...step);
    },
  };
  Object.entries(handlers).forEach(([name, handler]) => canvas.addEventListener(name, handler));

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  readColors();

  return {
    readColors,
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      Object.entries(handlers).forEach(([name, handler]) => canvas.removeEventListener(name, handler));
    },
  };
}
