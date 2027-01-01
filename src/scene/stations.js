import { Matrix4 } from 'three';

// Each island stands for one stop on the page. +Z faces the camera, y = 0 is the ground.

const circle = (count, radius, place) => {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    place(Math.sin(angle) * radius, Math.cos(angle) * radius, angle, i);
  }
};

function person(b, [x, y, z], color, turn = 0) {
  b.capsule(0.17, 0.42, color, [x, y + 0.5, z]);
  b.ball(0.16, 'skin', [x, y + 1.02, z]);
  b.capsule(0.055, 0.34, color, [x + Math.cos(turn) * 0.22, y + 0.62, z + Math.sin(turn) * 0.22], { rotate: [0.5, 0, 0] });
  b.capsule(0.055, 0.34, color, [x - Math.cos(turn) * 0.22, y + 0.62, z - Math.sin(turn) * 0.22], { rotate: [0.5, 0, 0] });
}

// Field Assist: an aircraft engine on a stand, with its manual
function engine(b) {
  b.box(0.18, 1.5, 0.18, 'ink', [-0.62, 0.7, -0.5], { rotate: [0, 0, -0.22] });
  b.box(0.18, 1.5, 0.18, 'ink', [0.62, 0.7, -0.5], { rotate: [0, 0, 0.22] });
  b.box(1.9, 0.14, 0.9, 'ink', [0, 0.07, -0.4]);
  b.cylinder(0.5, 0.56, 0.9, 'grey', [0, 1.55, -0.25], { rotate: [Math.PI / 2, 0, 0] });
  circle(7, 0.82, (x, y, angle) => {
    b.cylinder(0.2, 0.2, 0.5, 'paper', [x * 0.9, 1.55 + y * 0.9, -0.1], { rotate: [0, 0, -angle] });
    [0.62, 0.74, 0.86, 0.98].forEach((r) => {
      b.cylinder(0.27, 0.27, 0.05, 'grey', [(x / 0.82) * r, 1.55 + (y / 0.82) * r, -0.1], { rotate: [0, 0, -angle] });
    });
    b.cylinder(0.17, 0.2, 0.14, 'coral', [(x / 0.82) * 1.1, 1.55 + (y / 0.82) * 1.1, -0.1], { rotate: [0, 0, -angle] });
  });
  b.cylinder(0.22, 0.32, 0.4, 'sun', [0, 1.55, 0.38], { rotate: [Math.PI / 2, 0, 0] });
  // Manual on a stand
  b.cylinder(0.06, 0.06, 0.7, 'ink', [1.55, 0.35, 1.1]);
  b.box(0.42, 0.05, 0.56, 'paper', [1.35, 0.78, 1.1], { rotate: [0.5, 0, 0.16] });
  b.box(0.42, 0.05, 0.56, 'paper', [1.76, 0.78, 1.1], { rotate: [0.5, 0, -0.16] });
  b.box(0.28, 0.02, 0.07, 'sun', [1.76, 0.84, 1.02], { rotate: [0.5, 0, -0.16], glow: true });
  // Tool chest
  b.box(0.8, 0.62, 0.5, 'coral', [-1.6, 0.31, 0.9], { rotate: [0, 0.5, 0] });
  b.box(0.66, 0.05, 0.03, 'paper', [-1.48, 0.42, 1.14], { rotate: [0, 0.5, 0] });
  b.box(0.66, 0.05, 0.03, 'paper', [-1.48, 0.2, 1.14], { rotate: [0, 0.5, 0] });
}

// Planned projects: an arena with a game server in the middle
function arena(b) {
  b.cylinder(2.15, 2.15, 0.1, 'ink', [0, 0.05, 0], { sides: 8 });
  circle(8, 2.0, (x, z, angle, i) => {
    b.box(1.3, 0.42, 0.14, i % 2 ? 'coral' : 'paper', [x, 0.3, z], { rotate: [0, angle, 0] });
  });
  b.box(0.8, 1.7, 0.8, 'teal', [0, 0.95, 0]);
  [0.5, 0.85, 1.2, 1.55].forEach((y, i) => {
    b.box(0.62, 0.16, 0.04, 'ink', [0, y, 0.41]);
    b.box(0.1, 0.07, 0.04, i % 2 ? 'sun' : 'leaf', [-0.2, y, 0.44], { glow: true });
    b.box(0.1, 0.07, 0.04, 'leaf', [0, y, 0.44], { glow: true });
  });
  b.cylinder(0.03, 0.03, 0.6, 'paper', [0.25, 2.1, 0]);
  b.ball(0.09, 'coral', [0.25, 2.42, 0], { glow: true });
}

// Spatial Grid: VR training on a virtual valve
function training(b) {
  b.box(3.3, 0.06, 3.3, 'ink', [0, 0.03, 0]);
  for (let i = -2; i <= 2; i += 1) {
    b.box(3.1, 0.02, 0.03, 'sky', [0, 0.07, i * 0.7], { glow: true });
    b.box(0.03, 0.02, 3.1, 'sky', [i * 0.7, 0.07, 0], { glow: true });
  }
  person(b, [-0.75, 0.06, 0.35], 'coral');
  b.box(0.34, 0.2, 0.2, 'paper', [-0.66, 1.12, 0.28], { rotate: [0, -1.2, 0] });
  b.box(0.1, 0.1, 0.16, 'paper', [-0.36, 0.86, 0.5]);
  b.box(0.1, 0.1, 0.16, 'paper', [-0.36, 0.86, 0.08]);
  // Pipe with the valve the trainee is turning
  b.cylinder(0.17, 0.17, 1.5, 'sky', [0.95, 0.8, 0]);
  b.cylinder(0.17, 0.17, 0.9, 'sky', [0.95, 1.5, -0.42], { rotate: [Math.PI / 2, 0, 0] });
  b.cylinder(0.24, 0.24, 0.12, 'paper', [0.95, 0.35, 0]);
  b.cylinder(0.24, 0.24, 0.12, 'paper', [0.95, 1.2, 0]);
}

// Freelance: a classroom with code on the board
function classroom(b) {
  b.box(3.0, 1.7, 0.12, 'ink', [0, 1.35, -1.2]);
  b.box(0.12, 0.6, 0.12, 'grey', [-1.2, 0.3, -1.2]);
  b.box(0.12, 0.6, 0.12, 'grey', [1.2, 0.3, -1.2]);
  [[0, 0.9, 'coral'], [0.25, 1.4, 'paper'], [0.25, 1.0, 'sun'], [0.5, 1.2, 'sky'], [0.25, 0.6, 'paper'], [0, 0.4, 'coral']].forEach(
    ([indent, width, color], i) => {
      b.box(width, 0.09, 0.03, color, [-1.2 + indent + width / 2, 1.98 - i * 0.24, -1.12], { glow: true });
    },
  );
  person(b, [1.55, 0, -0.55], 'sun');
  [-0.95, 0, 0.95].forEach((x, i) => {
    b.box(0.74, 0.06, 0.46, 'paper', [x, 0.56, 0.45]);
    b.box(0.06, 0.54, 0.4, 'grey', [x - 0.3, 0.27, 0.45]);
    b.box(0.06, 0.54, 0.4, 'grey', [x + 0.3, 0.27, 0.45]);
    b.box(0.34, 0.24, 0.03, 'teal', [x, 0.72, 0.34], { rotate: [-0.25, 0, 0] });
    b.capsule(0.15, 0.3, ['coral', 'teal', 'leaf'][i], [x, 0.5, 1.05]);
    b.ball(0.14, 'skin', [x, 0.93, 1.05]);
  });
}

// Indium, CSR2: a race track
function track(b) {
  b.ring(1.2, 2.25, 'ink', [0, 0.03, 0]);
  b.ring(0, 1.2, 'leaf', [0, 0.02, 0]);
  circle(28, 2.3, (x, z, angle, i) => b.box(0.5, 0.1, 0.14, i % 2 ? 'coral' : 'paper', [x, 0.05, z], { rotate: [0, angle, 0] }));
  circle(16, 1.72, (x, z, angle) => b.box(0.24, 0.02, 0.05, 'paper', [x, 0.045, z], { rotate: [0, angle, 0] }));
  // Start gate
  b.box(0.12, 1.5, 0.12, 'paper', [-1.1, 0.75, 0]);
  b.box(0.12, 1.5, 0.12, 'paper', [-2.38, 0.75, 0]);
  b.box(1.4, 0.3, 0.1, 'ink', [-1.74, 1.5, 0]);
  for (let i = 0; i < 7; i += 1) b.box(0.18, 0.13, 0.12, 'paper', [-2.32 + i * 0.193, i % 2 ? 1.57 : 1.43, 0]);
  // Podium
  b.box(0.42, 0.55, 0.42, 'sun', [0.1, 0.28, -0.2]);
  b.box(0.42, 0.38, 0.42, 'paper', [-0.33, 0.19, -0.2]);
  b.box(0.42, 0.26, 0.42, 'coral', [0.53, 0.13, -0.2]);
}

// GoLive Games: an arcade cabinet
function arcade(b) {
  b.box(1.15, 1.0, 0.95, 'coral', [0, 0.5, -0.2]);
  b.box(1.15, 1.25, 0.7, 'coral', [0, 1.6, -0.34]);
  b.box(1.15, 0.34, 0.9, 'sun', [0, 2.3, -0.24]);
  b.box(0.95, 0.72, 0.05, 'ink', [0, 1.62, 0.03], { rotate: [-0.12, 0, 0] });
  // Space-shooter screen
  [-0.27, 0, 0.27].forEach((x) => b.box(0.13, 0.1, 0.03, 'leaf', [x, 1.82, 0.05], { glow: true }));
  b.box(0.04, 0.12, 0.03, 'sun', [0.02, 1.58, 0.07], { glow: true });
  b.box(0.18, 0.08, 0.03, 'sky', [0.02, 1.4, 0.09], { glow: true });
  b.box(1.15, 0.1, 0.5, 'ink', [0, 1.05, 0.28], { rotate: [0.22, 0, 0] });
  b.cylinder(0.025, 0.025, 0.2, 'paper', [-0.3, 1.18, 0.3]);
  b.ball(0.065, 'sun', [-0.3, 1.3, 0.3]);
  b.cylinder(0.06, 0.06, 0.05, 'paper', [0.15, 1.11, 0.3]);
  b.cylinder(0.06, 0.06, 0.05, 'leaf', [0.33, 1.11, 0.3]);
  b.box(0.2, 0.16, 0.04, 'ink', [0, 0.55, 0.29]);
  // Stool and a second cabinet behind
  b.cylinder(0.24, 0.24, 0.08, 'paper', [0.1, 0.55, 1.15]);
  b.cylinder(0.05, 0.05, 0.52, 'grey', [0.1, 0.27, 1.15]);
  b.box(0.9, 1.9, 0.8, 'teal', [-1.5, 0.95, -0.7], { rotate: [0, 0.45, 0] });
  b.box(0.68, 0.52, 0.05, 'sky', [-1.31, 1.4, -0.32], { rotate: [0, 0.45, 0], glow: true });
}

// Colour Moon: a Ludo board
function board(b) {
  b.box(3.3, 0.16, 3.3, 'paper', [0, 0.08, 0]);
  [[-1, -1, 'coral'], [1, -1, 'leaf'], [1, 1, 'sun'], [-1, 1, 'sky']].forEach(([sx, sz, color]) => {
    b.box(1.2, 0.05, 1.2, color, [sx * 0.98, 0.18, sz * 0.98]);
    b.box(0.74, 0.03, 0.74, 'paper', [sx * 0.98, 0.215, sz * 0.98]);
    [[-1, -1], [1, 1]].forEach(([px, pz]) => {
      b.cone(0.13, 0.38, color, [sx * 0.98 + px * 0.18, 0.42, sz * 0.98 + pz * 0.18]);
      b.ball(0.1, color, [sx * 0.98 + px * 0.18, 0.64, sz * 0.98 + pz * 0.18]);
    });
  });
  for (let i = -5; i <= 5; i += 1) {
    if (Math.abs(i) > 1) {
      b.box(0.2, 0.03, 0.2, i < 0 ? 'coral' : 'sun', [i * 0.28, 0.17, 0]);
      b.box(0.2, 0.03, 0.2, i < 0 ? 'leaf' : 'sky', [0, 0.17, i * 0.28]);
    }
  }
  b.box(0.5, 0.06, 0.5, 'ink', [0, 0.18, 0], { rotate: [0, Math.PI / 4, 0] });
}

// Contact: a radio mast
function mast(b) {
  b.cylinder(0.9, 1.1, 0.3, 'teal', [0, 0.15, 0], { sides: 8 });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z]) => {
    b.cylinder(0.045, 0.06, 2.9, 'paper', [x * 0.24, 1.6, z * 0.24], { rotate: [-z * 0.12, 0, x * 0.12] });
  });
  [0.8, 1.4, 2.0].forEach((y, i) => b.box(0.75 - i * 0.16, 0.05, 0.75 - i * 0.16, 'coral', [0, y, 0]));
  b.cylinder(0.05, 0.05, 0.8, 'paper', [0, 3.3, 0]);
  b.ball(0.15, 'coral', [0, 3.75, 0], { glow: true });
  // Letterbox
  b.box(0.1, 0.8, 0.1, 'ink', [1.5, 0.4, 0.9]);
  b.box(0.42, 0.36, 0.62, 'sun', [1.5, 0.95, 0.9]);
  b.cylinder(0.21, 0.21, 0.62, 'sun', [1.5, 1.13, 0.9], { rotate: [Math.PI / 2, 0, 0] });
  b.box(0.26, 0.04, 0.02, 'ink', [1.5, 1.05, 1.22]);
  b.box(0.04, 0.3, 0.12, 'coral', [1.74, 1.3, 0.78]);
}

/** In page order. The ids match the data-stop attributes in the page. */
export const STATIONS = [
  { id: 'field-assist', label: 'Field Assist', top: 'paper', model: engine },
  { id: 'next', label: 'Building next', top: 'sun', model: arena },
  { id: 'spatial-grid', label: 'Spatial Grid', top: 'paper', model: training },
  { id: 'freelance', label: 'Freelance', top: 'leaf', model: classroom },
  { id: 'indium', label: 'Indium, CSR2', top: 'sun', model: track },
  { id: 'golive', label: 'GoLive Games', top: 'paper', model: arcade },
  { id: 'colour-moon', label: 'Colour Moon', top: 'teal', model: board },
  { id: 'contact', label: 'Contact', top: 'leaf', model: mast },
];

/** Parts that move on their own. Each returns meshes' builder calls plus an update. */
export const MOVING = {
  'field-assist': [{
    position: [0, 1.55, 0.5],
    model(b) {
      circle(3, 0.78, (x, y, angle) => {
        b.box(0.24, 1.3, 0.05, 'ink', [x, y, 0], { rotate: [0.18, 0, -angle] });
        b.box(0.24, 0.18, 0.055, 'sun', [x * 1.75, y * 1.75, 0], { rotate: [0.18, 0, -angle] });
      });
      b.cone(0.18, 0.36, 'coral', [0, 0, 0.2], { rotate: [Math.PI / 2, 0, 0] });
    },
    update: (object, time) => { object.rotation.z = -time * 1.6; },
  }],
  next: [0, 1].map((side) => ({
    position: [0, 0.1, 0],
    model(b) {
      b.box(0.44, 0.2, 0.56, side ? 'sun' : 'coral', [1.3, 0.2, 0]);
      b.cylinder(0.14, 0.17, 0.16, 'paper', [1.3, 0.38, 0]);
      b.cylinder(0.04, 0.04, 0.4, 'paper', [1.3, 0.4, 0.26], { rotate: [Math.PI / 2, 0, 0] });
    },
    update: (object, time) => { object.rotation.y = -time * 0.5 + side * Math.PI + Math.sin(time * 0.9 + side * 2) * 0.35; },
  })),
  'spatial-grid': [{
    position: [0.72, 0.8, 0],
    model(b) {
      b.torus(0.34, 0.05, 'coral', [0, 0, 0], { rotate: [0, Math.PI / 2, 0] });
      b.box(0.05, 0.62, 0.06, 'coral', [0, 0, 0]);
      b.box(0.05, 0.06, 0.62, 'coral', [0, 0, 0]);
    },
    update: (object, time) => { object.rotation.x = Math.sin(time * 0.8) * 1.4; },
  }],
  indium: [{
    position: [0, 0.03, 0],
    model(b) {
      b.box(0.36, 0.14, 0.78, 'coral', [1.72, 0.17, 0]);
      b.box(0.3, 0.13, 0.36, 'paper', [1.72, 0.3, 0.05]);
      b.box(0.38, 0.05, 0.1, 'ink', [1.72, 0.3, 0.36]);
      b.box(0.28, 0.04, 0.02, 'sun', [1.72, 0.18, -0.4], { glow: true });
      [[-0.18, -0.24], [0.18, -0.24], [-0.18, 0.24], [0.18, 0.24]].forEach(([x, z]) => {
        b.cylinder(0.1, 0.1, 0.08, 'ink', [1.72 + x, 0.1, z], { rotate: [0, 0, Math.PI / 2] });
      });
    },
    update: (object, time) => { object.rotation.y = time * 0.9; },
  }],
  golive: [{
    position: [0, 2.9, -0.2],
    model(b) {
      circle(6, 0.55, (x, z, angle, i) => b.box(0.12, 0.12, 0.12, ['sun', 'coral', 'sky'][i % 3], [x, Math.sin(angle * 2) * 0.16, z], { glow: true }));
    },
    update: (object, time) => {
      object.rotation.y = time * 0.7;
      object.position.y = 2.9 + Math.sin(time * 1.6) * 0.1;
    },
  }],
  'colour-moon': [{
    position: [0, 0.62, 0],
    model(b) {
      b.box(0.46, 0.46, 0.46, 'paper');
      b.ball(0.06, 'ink', [0, 0.22, 0]);
      [-1, 1].forEach((s) => b.ball(0.05, 'ink', [s * 0.12, s * 0.12, 0.22]));
      [-1, 0, 1].forEach((s) => b.ball(0.05, 'ink', [0.22, s * 0.13, s * 0.13]));
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([y, z]) => b.ball(0.05, 'ink', [-0.22, y * 0.12, z * 0.12]));
    },
    update: (object, time) => {
      const hop = Math.abs(Math.sin(time * 1.1));
      object.position.y = 0.5 + hop * 0.5;
      object.rotation.y = time * 0.6;
      object.rotation.x = hop * 0.5;
    },
  }],
  contact: [{
    position: [0, 3.75, 0],
    model(b) {
      b.torus(0.5, 0.025, 'sun', [0, 0, 0], { rotate: [Math.PI / 2, 0, 0], glow: true });
      b.torus(0.9, 0.025, 'sun', [0, 0, 0], { rotate: [Math.PI / 2, 0, 0], glow: true });
    },
    update: (object, time) => {
      const size = 0.7 + ((time * 0.5) % 1) * 0.7;
      object.scale.set(size, size, size);
    },
  }],
};

/** The big headset in the middle of the world. */
export function headset(b) {
  b.at(new Matrix4().makeScale(1.45, 1.45, 1.45));
  b.box(2.1, 1.16, 0.7, 'paper', [0, 0, 0.1]);
  b.cylinder(0.58, 0.58, 0.7, 'paper', [-1.05, 0, 0.1], { rotate: [Math.PI / 2, 0, 0], sides: 20 });
  b.cylinder(0.58, 0.58, 0.7, 'paper', [1.05, 0, 0.1], { rotate: [Math.PI / 2, 0, 0], sides: 20 });
  b.box(2.0, 0.9, 0.3, 'ink', [0, 0, -0.35]);
  [-0.85, 0, 0.85].forEach((x) => b.capsule(0.15, 0.32, 'ink', [x, 0, 0.4], { scale: [1, 1, 0.5] }));
  b.torus(1.42, 0.15, 'coral', [0, 0, -1.25], { rotate: [Math.PI / 2, 0, 0], scale: [1, 0.92, 1] });
}
