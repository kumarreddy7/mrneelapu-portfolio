import {
  BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, Path, Shape, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gearTurns, TEETH } from './motion';

const SIZE = 0.0046; // Metres of pitch diameter per tooth
const DEPTH = 0.034;
const SHOWN = 1.45; // Larger than life, to see the teeth from a step away
const radiusOf = (teeth) => (teeth * SIZE) / 2;

/** Outline of a gear wheel. `inward` makes the gaps of the ring, which the planets' teeth fit in. */
function outline(teeth, inward = false) {
  const middle = radiusOf(teeth);
  const out = middle + SIZE * (inward ? 0.58 : 0.46);
  const low = middle - SIZE * (inward ? 0.46 : 0.58);
  const points = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const at = i * step;
    // Foot, flank, tip, flank. The flank is a little curved, as on real gears.
    const radii = [low, middle, out];
    const shares = inward ? [0.33, 0.25, 0.19] : [0.31, 0.24, 0.13];
    for (let k = 0; k < 3; k += 1) points.push([at - step * shares[k], radii[k]]);
    for (let k = 2; k >= 0; k -= 1) points.push([at + step * shares[k], radii[k]]);
  }
  return points.map(([angle, radius]) => new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
}

const circle = (radius, x = 0, y = 0) => {
  const path = new Path();
  path.absarc(x, y, radius, 0, Math.PI * 2, true);
  return path;
};

const extrude = (shape, depth, bevel = 0.0011) => {
  const geometry = new ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: 40 });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return geometry;
};

const rod = (radius, length, x = 0, y = 0, z = 0) => {
  const geometry = new CylinderGeometry(radius, radius, length, 40);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(x, y, z);
  return geometry;
};

const merge = (parts) => mergeGeometries(parts.map((part) => {
  const plain = part.index ? part.toNonIndexed() : part;
  const copy = new BufferGeometry();
  ['position', 'normal', 'uv'].forEach((name) => copy.setAttribute(name, plain.attributes[name]));
  return copy;
}));

function wheel(teeth, hole, pockets = 0) {
  const shape = new Shape(outline(teeth));
  shape.holes.push(circle(hole));
  const middle = (radiusOf(teeth) - SIZE + hole) / 2 + 0.0015;
  for (let i = 0; i < pockets; i += 1) {
    const angle = ((i + 0.5) * Math.PI * 2) / pockets;
    shape.holes.push(circle(Math.min(0.0042, (radiusOf(teeth) - hole) * 0.22), Math.cos(angle) * middle, Math.sin(angle) * middle));
  }
  return extrude(shape, DEPTH);
}

/**
 * A planetary gearbox that really turns: the sun gear drives three planets, which roll inside the
 * fixed ring and carry the output shaft round. It can be pulled apart, as a whole or by hand.
 */
export function createGearbox() {
  const group = new Group();
  // Where the machine stands. The parts hang in the room and not in here, so each can be taken away.
  const frame = new Object3D();
  const steel = new MeshStandardMaterial({ color: '#b9c2ca', metalness: 1, roughness: 0.27 });
  const dark = new MeshStandardMaterial({ color: '#4c555f', metalness: 1, roughness: 0.38 });
  const brass = new MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: 0.24 });
  const blue = new MeshStandardMaterial({ color: '#2d5b8c', metalness: 0.35, roughness: 0.4 });
  const materials = [steel, dark, brass, blue];
  const orbit = radiusOf(TEETH.sun) + radiusOf(TEETH.planet);
  const around = [0, 1, 2].map((i) => (i * Math.PI * 2) / 3);
  const outer = radiusOf(TEETH.ring) + 0.017;

  const ring = new Shape();
  ring.absarc(0, 0, outer, 0, Math.PI * 2);
  ring.holes.push(new Path(outline(TEETH.ring, true)));
  for (let i = 0; i < 6; i += 1) ring.holes.push(circle(0.0035, Math.cos((i * Math.PI) / 3) * (outer - 0.0065), Math.sin((i * Math.PI) / 3) * (outer - 0.0065)));

  const plate = new Shape();
  around.forEach((angle) => {
    const tip = [Math.cos(angle) * orbit, Math.sin(angle) * orbit];
    plate.absarc(...tip, 0.0155, angle - 1.15, angle + 1.15);
  });
  plate.closePath();

  const housing = new LatheGeometry([
    [0.022, 0], [outer, 0], [outer, 0.006], [outer - 0.008, 0.014], [0.05, 0.022], [0.032, 0.026], [0.032, 0.05], [0.022, 0.05], [0.022, 0],
  ].map(([x, y]) => new Vector2(x, y)), 72);
  housing.rotateX(-Math.PI / 2);

  const PARTS = [
    { id: 'cover', name: 'Housing', text: 'Holds the bearings and keeps the oil in.', geometry: housing, material: blue, z: -0.021, apart: -0.17 },
    { id: 'carrier', name: 'Planet carrier', text: 'The output. Turns slower and stronger than the input.', geometry: merge([extrude(plate, 0.008), rod(0.0125, 0.075, 0, 0, -0.04), ...around.map((angle) => rod(0.0048, 0.042, Math.cos(angle) * orbit, Math.sin(angle) * orbit, 0.02))]), material: dark, z: -0.0235, apart: -0.085 },
    { id: 'ring', name: 'Ring gear', text: `${TEETH.ring} teeth on the inside. It stands still.`, geometry: extrude(ring, DEPTH + 0.004), material: steel, z: 0, apart: 0 },
    ...around.map((angle, i) => ({ id: `planet-${i}`, name: 'Planet gear', text: `${TEETH.planet} teeth. Rolls between sun and ring.`, geometry: wheel(TEETH.planet, 0.0052, 6), material: brass, z: 0, apart: 0.085, angle })),
    { id: 'sun', name: 'Sun gear', text: `${TEETH.sun} teeth. The motor turns this one.`, geometry: merge([wheel(TEETH.sun, 0.004), rod(0.0105, 0.07, 0, 0, 0.05)]), material: steel, z: 0, apart: 0.175 },
  ];

  const state = { apart: 0, wanted: 0, speed: 0.35, turn: 0 };
  let onPick = () => {};
  const parts = PARTS.map((part) => {
    const mesh = new Mesh(part.geometry, part.material);
    const holder = new Group();
    holder.add(mesh);
    group.add(holder);
    const home = new Vector3();
    holder.scale.setScalar(SHOWN);
    return {
      ...part,
      mesh,
      meshes: [mesh],
      group: holder,
      home,
      faces: false,
      speed: { x: 0, y: 0, z: 0 },
      loose: false,
      at: () => ({ grab: true }),
      setHover(on) {
        mesh.scale.setScalar(on ? 1.045 : 1);
        if (on) onPick(this);
      },
      setLit() {},
      onGrab() {
        this.loose = true;
        onPick(this);
      },
    };
  });

  const place = new Vector3();
  return {
    group,
    frame,
    parts,
    state,
    materials,
    set onPick(call) { onPick = call; },

    /** Everything back in place. */
    assemble() {
      parts.forEach((part) => {
        part.loose = false;
        part.speed = { x: 0, y: 0, z: 0 };
      });
      state.wanted = 0;
    },

    update(seconds, moving) {
      state.apart += (state.wanted - state.apart) * (1 - Math.exp(-5 * seconds));
      if (moving) state.turn += seconds * state.speed * 9 * (1 - Math.min(1, state.apart * 3));
      const turns = gearTurns(state.turn);
      const share = 1 - Math.exp(-7 * seconds);
      parts.forEach((part) => {
        let angle = 0;
        const z = part.z + part.apart * state.apart * 1.15;
        if (part.id === 'sun') angle = turns.sun;
        if (part.id === 'carrier') angle = turns.carrier;
        if (part.angle !== undefined) {
          const way = part.angle + turns.carrier;
          // Half a tooth on, so that teeth meet gaps
          angle = turns.planet + Math.PI + part.angle + (part.angle * TEETH.sun) / TEETH.planet + Math.PI / TEETH.planet;
          const wide = orbit * (1 + state.apart * 0.5);
          part.home.set(Math.cos(way) * wide, Math.sin(way) * wide, z);
        } else {
          part.home.set(0, 0, z);
        }
        part.mesh.rotation.z = angle;
        if (part.loose) return;
        part.home.multiplyScalar(SHOWN).applyQuaternion(frame.quaternion).add(frame.position);
        part.group.position.lerp(part.home, share);
        part.group.quaternion.slerp(frame.quaternion, share);
      });
    },

    /** World place of a part, for its label. */
    placeOf(part) {
      return part.mesh.getWorldPosition(place);
    },
    dispose() {
      parts.forEach((part) => part.geometry.dispose());
      materials.forEach((material) => material.dispose());
    },
  };
}
