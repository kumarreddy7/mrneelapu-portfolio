// Concrete, asphalt and paint textures, made at start so nothing has to be downloaded.
import * as THREE from 'three';
import { HALF_DEPTH, HALF_WIDTH, WALLS } from './rules.js';

function createRandom(seed) {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

// Smooth noise that repeats at the edges, from 0 to 1.
function noise(size, seed, layers) {
  const random = createRandom(seed);
  const out = new Float32Array(size * size);
  let total = 0;
  for (const { cells, strength } of layers) {
    const grid = Float32Array.from({ length: cells * cells }, random);
    total += strength;
    for (let y = 0; y < size; y++) {
      const v = (y / size) * cells;
      const row = Math.floor(v);
      const fy = (v - row) ** 2 * (3 - 2 * (v - row));
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells;
        const column = Math.floor(u);
        const fx = (u - column) ** 2 * (3 - 2 * (u - column));
        const next = (column + 1) % cells;
        const top = row * cells;
        const bottom = ((row + 1) % cells) * cells;
        const a = grid[top + column] + (grid[top + next] - grid[top + column]) * fx;
        const b = grid[bottom + column] + (grid[bottom + next] - grid[bottom + column]) * fx;
        out[y * size + x] += (a + (b - a) * fy) * strength;
      }
    }
  }
  return out.map((value) => value / total);
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function paint(width, height, colour) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const [r, g, b] = colour(i % width, Math.floor(i / width));
    image.data.set([r, g, b, 255], i * 4);
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function texture(canvas, { colour = false, repeat = false } = {}) {
  const result = new THREE.CanvasTexture(canvas);
  if (colour) result.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    result.wrapS = THREE.RepeatWrapping;
    result.wrapT = THREE.RepeatWrapping;
  }
  result.anisotropy = 8;
  return result;
}

// Slopes of a height field, as a normal map.
function normals(height, size, strength) {
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  return paint(size, size, (x, y) => {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
    const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const length = Math.sqrt(dx * dx + dy * dy + 1);
    return [127.5 * (dx / length + 1), 127.5 * (dy / length + 1), 127.5 * (1 / length + 1)];
  });
}

export function createSurfaces() {
  const size = 512;
  const rough = noise(size, 11, [{ cells: 4, strength: 2 }, { cells: 16, strength: 1.4 }, { cells: 64, strength: 1 }, { cells: 256, strength: 1.2 }]);
  const pits = noise(size, 23, [{ cells: 128, strength: 1 }, { cells: 64, strength: 0.5 }]);
  const height = rough.map((value, i) => value * 0.5 - Math.max(0, pits[i] - 0.76) * 3);

  const concrete = paint(size, size, (x, y) => {
    const i = y * size + x;
    const shade = 128 + (rough[i] - 0.5) * 84 - Math.max(0, pits[i] - 0.76) * 260;
    return [shade, shade * 0.985, shade * 0.95];
  });
  const roughness = paint(size, size, (x, y) => {
    const value = 205 + (0.5 - rough[y * size + x]) * 130;
    return [value, value, value];
  });
  const wear = noise(size, 5, [{ cells: 8, strength: 1 }, { cells: 32, strength: 1 }, { cells: 128, strength: 1.3 }]);

  return {
    concrete: texture(concrete, { colour: true, repeat: true }),
    concreteNormal: texture(normals(height, size, 5), { repeat: true }),
    concreteRoughness: texture(roughness, { repeat: true }),
    paintRoughness: texture(
      paint(size, size, (x, y) => {
        const value = 105 + Math.max(0, wear[y * size + x] - 0.42) * 420;
        return [value, value, value];
      }),
      { repeat: true },
    ),
    floor: texture(paintFloor(concrete, wear, size), { colour: true }),
    fade: texture(radial('#fff', 0.45, '#000', '#000')),
    glow: texture(radial('rgba(255,255,255,1)', 0, 'rgba(255,255,255,0.25)', 'rgba(255,255,255,0)')),
    contact: texture(radial('rgba(0,0,0,0.75)', 0.35, 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0)')),
  };
}

function radial(centre, hold, middle, edge) {
  const canvas = createCanvas(256, 256);
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 127);
  gradient.addColorStop(0, centre);
  if (hold > 0) gradient.addColorStop(hold, centre);
  gradient.addColorStop(hold + (1 - hold) * 0.5, hold > 0.4 ? '#555' : middle);
  gradient.addColorStop(1, edge);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return canvas;
}

// The whole floor in one picture: slabs, joints, worn lines, tyre marks, and
// the soft shade where walls meet the ground.
function paintFloor(concrete, wear, wearSize) {
  const scale = 72;
  const width = HALF_WIDTH * 2 * scale;
  const depth = HALF_DEPTH * 2 * scale;
  const canvas = createCanvas(width, depth);
  const context = canvas.getContext('2d');
  const random = createRandom(77);
  const slab = 4 * scale;
  for (let x = 0; x < width; x += slab) {
    for (let y = 0; y < depth; y += slab) {
      context.save();
      context.beginPath();
      context.rect(x, y, slab, slab);
      context.clip();
      context.translate(-random() * 200, -random() * 200);
      context.drawImage(concrete, x, y, 512, 512);
      context.restore();
      context.fillStyle = `rgba(${random() < 0.5 ? '0,0,0' : '255,250,240'},${random() * 0.09})`;
      context.fillRect(x, y, slab, slab);
    }
  }

  const toX = (x) => (x + HALF_WIDTH) * scale;
  const toY = (z) => (z + HALF_DEPTH) * scale;

  const lines = createCanvas(width, depth);
  const marks = lines.getContext('2d');
  marks.strokeStyle = '#d9d4c6';
  marks.lineWidth = 0.1 * scale;
  marks.strokeRect(0.9 * scale, 0.9 * scale, width - 1.8 * scale, depth - 1.8 * scale);
  marks.beginPath();
  marks.arc(width / 2, depth / 2, 3.1 * scale, 0, 7);
  marks.stroke();
  const pixels = marks.getImageData(0, 0, width, depth);
  for (let i = 3; i < pixels.data.length; i += 4) {
    if (pixels.data[i] === 0) continue;
    const at = (i - 3) / 4;
    const worn = wear[(Math.floor(at / width) % wearSize) * wearSize + ((at % width) % wearSize)];
    pixels.data[i] *= Math.max(0, Math.min(0.75, (0.6 - worn) * 5));
  }
  marks.putImageData(pixels, 0, 0);
  context.drawImage(lines, 0, 0);

  context.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = random() * width;
    const y = random() * depth;
    const turn = random() * 7;
    const radius = (1 + random() * 4) * scale;
    context.strokeStyle = `rgba(20,20,20,${0.05 + random() * 0.09})`;
    context.lineWidth = 0.09 * scale;
    for (const gap of [0, 0.5 * scale]) {
      context.beginPath();
      context.arc(x, y, radius + gap, turn, turn + 0.5 + random() * 0.8);
      context.stroke();
    }
  }

  context.strokeStyle = 'rgba(18,17,16,0.8)';
  context.lineWidth = 2.5;
  for (let x = slab; x < width; x += slab) {
    context.strokeRect(x, -5, 0, depth + 10);
  }
  for (let y = slab; y < depth; y += slab) {
    context.strokeRect(-5, y, width + 10, 0);
  }

  // Canvas shadows blur in every browser. The shape itself is drawn off the picture.
  context.fillStyle = '#000';
  context.shadowOffsetX = width * 2;
  for (const [blur, alpha] of [[0.8, 0.55], [0.25, 0.6]]) {
    context.shadowColor = `rgba(0,0,0,${alpha})`;
    context.shadowBlur = blur * scale;
    for (const wall of WALLS) {
      context.fillRect(toX(wall.x - wall.halfX) - width * 2, toY(wall.z - wall.halfZ), wall.halfX * 2 * scale, wall.halfZ * 2 * scale);
    }
    for (const [x, y, w, h] of [[-50, -50, width + 100, 50], [-50, depth, width + 100, 50], [-50, 0, 50, depth], [width, 0, 50, depth]]) {
      context.fillRect(x - width * 2, y, w, h);
    }
  }
  return canvas;
}
