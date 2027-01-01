// Every model in the game. renderer.js only places and lights them, so a model
// can be replaced here without touching anything else.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HALF_DEPTH, HALF_WIDTH, RADIUS, WALLS } from './rules.js';
import { createSurfaces } from './surfaces.js';

export const BARREL_HEIGHT = 0.53;
const WALL_HEIGHT = 1;
const OWN_PAINT = '#d8d9d4';
const PAINTS = ['#59604a', '#8c7a58', '#3d4349', '#6e3b2e', '#485c6e', '#6b6a63', '#37493f'];

const moved = (geometry, x, y, z, rotation = [0, 0, 0]) => {
  geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
  geometry.translate(x, y, z);
  return geometry;
};
const block = (width, height, depth, bevel, x, y, z, rotation) => moved(new RoundedBoxGeometry(width, height, depth, 3, bevel), x, y, z, rotation);
const rod = (radius, length, x, y, z, axis = 'x', end = radius) => {
  const turn = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] }[axis];
  return moved(new THREE.CylinderGeometry(end, radius, length, 24), x, y, z, turn);
};
const join = (parts) => {
  const merged = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  parts.forEach((part) => part.dispose());
  return merged;
};

// Lays a texture over a shape at one scale, whatever the size of its faces.
function projectTexture(geometry, unitsPerRepeat) {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const u = nx > ny && nx > nz ? position.getZ(i) : position.getX(i);
    const v = ny > nx && ny > nz ? position.getZ(i) : position.getY(i);
    uv.setXY(i, u / unitsPerRepeat, v / unitsPerRepeat);
  }
  return geometry;
}

const SHIELD_SHADER = {
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vec4 place = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vView = normalize(-place.xyz);
      gl_Position = projectionMatrix * place;
    }`,
  fragmentShader: `
    uniform vec3 colour;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      float edge = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);
      gl_FragColor = vec4(colour, 0.06 + edge * 0.7);
    }`,
};

export function createModels() {
  const surfaces = createSurfaces();
  const shared = {
    concrete: new THREE.MeshStandardMaterial({
      map: surfaces.concrete, normalMap: surfaces.concreteNormal, roughnessMap: surfaces.concreteRoughness, roughness: 1, color: '#d6d6d2',
    }),
    steel: new THREE.MeshStandardMaterial({ color: '#8d9194', metalness: 1, roughness: 0.8, roughnessMap: surfaces.paintRoughness }),
    darkSteel: new THREE.MeshStandardMaterial({ color: '#34383b', metalness: 0.85, roughness: 0.55 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: 0.92 }),
    glass: new THREE.MeshStandardMaterial({ color: '#0a1116', metalness: 0.2, roughness: 0.06 }),
  };

  const wheels = [];
  const hubs = [];
  for (const x of [-0.25, 0, 0.25]) {
    for (const side of [-1, 1]) {
      wheels.push(rod(0.115, 0.1, x, 0.115, side * 0.29, 'z'));
      hubs.push(rod(0.055, 0.108, x, 0.115, side * 0.29, 'z'));
    }
  }
  const fins = Array.from({ length: 5 }, (_, i) => block(0.02, 0.09, 0.2, 0.004, -0.2 - i * 0.032, 0.53, 0));
  const geometry = {
    hull: join([
      block(0.74, 0.15, 0.44, 0.04, 0, 0.23, 0),
      block(0.66, 0.04, 0.68, 0.015, 0, 0.255, 0), // Mudguards
      block(0.16, 0.1, 0.4, 0.03, 0.31, 0.27, 0, [0, 0, -0.5]),
    ]),
    hullSteel: join([...hubs, block(0.05, 0.05, 0.5, 0.012, 0.4, 0.17, 0), block(0.05, 0.05, 0.5, 0.012, -0.4, 0.17, 0), rod(0.19, 0.05, -0.02, 0.325, 0, 'y')]),
    hullRubber: join(wheels),
    hullLight: join([block(0.02, 0.03, 0.08, 0.005, 0.405, 0.25, 0.15), block(0.02, 0.03, 0.08, 0.005, 0.405, 0.25, -0.15)]),
    turret: join([
      block(0.36, 0.17, 0.3, 0.045, 0, 0.44, 0),
      block(0.2, 0.06, 0.2, 0.02, -0.02, 0.55, 0),
      block(0.22, 0.11, 0.07, 0.025, 0.04, 0.45, 0.19),
      block(0.22, 0.11, 0.07, 0.025, 0.04, 0.45, -0.19),
    ]),
    turretSteel: join([rod(0.03, 0.4, 0.34, 0.45, 0), rod(0.05, 0.1, 0.2, 0.45, 0, 'x', 0.04), ...fins]),
    turretDark: join([rod(0.046, 0.11, 0.5, 0.45, 0), rod(0.045, 0.06, 0.06, 0.6, 0.05), rod(0.006, 0.34, -0.13, 0.68, -0.1, 'y')]),
    turretGlass: join([rod(0.036, 0.064, 0.062, 0.6, 0.05), block(0.012, 0.035, 0.05, 0.004, 0.153, 0.45, 0.19), block(0.012, 0.035, 0.05, 0.004, 0.153, 0.45, -0.19)]),
    turretLight: block(0.16, 0.012, 0.03, 0.004, -0.02, 0.583, -0.07),
    shield: new THREE.SphereGeometry(0.72, 32, 20),
    contact: new THREE.PlaneGeometry(1.3, 1.2).rotateX(-Math.PI / 2),
  };
  const contactMaterial = new THREE.MeshBasicMaterial({ map: surfaces.contact, transparent: true, depthWrite: false });

  const createArena = () => {
    const arena = new THREE.Group();
    const add = (shape, material, { casts = true } = {}) => {
      const mesh = new THREE.Mesh(shape, material);
      mesh.castShadow = casts;
      mesh.receiveShadow = true;
      arena.add(mesh);
      return mesh;
    };

    const detail = surfaces.concreteNormal.clone();
    detail.repeat.set(7, 5);
    const roughness = surfaces.concreteRoughness.clone();
    roughness.repeat.set(3, 2);
    add(
      new THREE.PlaneGeometry(HALF_WIDTH * 2, HALF_DEPTH * 2).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: surfaces.floor, normalMap: detail, normalScale: new THREE.Vector2(0.5, 0.5), roughnessMap: roughness, roughness: 0.95 }),
      { casts: false },
    );

    const outside = surfaces.concreteNormal.clone();
    outside.repeat.set(16, 14);
    const ground = add(
      new THREE.PlaneGeometry(64, 56).rotateX(-Math.PI / 2).translate(0, -0.02, 0),
      new THREE.MeshStandardMaterial({ color: '#3b3c3c', normalMap: outside, roughness: 0.97, alphaMap: surfaces.fade, transparent: true }),
      { casts: false },
    );
    ground.renderOrder = -1;

    const concrete = [];
    const steel = [];
    const dark = [];
    for (const { x, z, halfX, halfZ } of WALLS) {
      concrete.push(block(halfX * 2, WALL_HEIGHT - 0.06, halfZ * 2, 0.045, x, WALL_HEIGHT / 2 + 0.03, z));
      dark.push(block(halfX * 2 - 0.08, 0.1, halfZ * 2 - 0.08, 0.01, x, 0.05, z));
      // Steel angles protect the upright edges.
      for (const sideX of [-1, 1]) {
        for (const sideZ of [-1, 1]) {
          const cornerX = x + sideX * (halfX - 0.06);
          const cornerZ = z + sideZ * (halfZ - 0.06);
          steel.push(block(0.14, WALL_HEIGHT - 0.04, 0.14, 0.02, cornerX, WALL_HEIGHT / 2 + 0.045, cornerZ));
        }
      }
    }
    // A service unit on the centre block gives it a clear shape from above.
    dark.push(block(1.5, 0.28, 1.1, 0.03, 0, WALL_HEIGHT + 0.14, 0));
    for (let i = 0; i < 9; i++) steel.push(block(0.05, 0.05, 0.9, 0.012, -0.56 + i * 0.14, WALL_HEIGHT + 0.29, 0));

    const edge = 0.35;
    for (const side of [-1, 1]) {
      concrete.push(block(HALF_WIDTH * 2 + edge * 2, 0.4, edge, 0.04, 0, 0.18, side * (HALF_DEPTH + edge / 2)));
      concrete.push(block(edge, 0.4, HALF_DEPTH * 2, 0.04, side * (HALF_WIDTH + edge / 2), 0.18, 0));
      steel.push(rod(0.035, HALF_WIDTH * 2 + 0.3, 0, 0.56, side * (HALF_DEPTH + edge / 2)));
      steel.push(rod(0.035, HALF_DEPTH * 2 + 0.3, side * (HALF_WIDTH + edge / 2), 0.56, 0, 'z'));
      for (let i = 0; i <= 12; i++) dark.push(block(0.07, 0.22, 0.07, 0.01, i * 2 - 12, 0.46, side * (HALF_DEPTH + edge / 2)));
      for (let i = 0; i <= 8; i++) dark.push(block(0.07, 0.22, 0.07, 0.01, side * (HALF_WIDTH + edge / 2), 0.46, i * 2 - 8));
    }
    add(projectTexture(join(concrete), 2.6), shared.concrete);
    add(projectTexture(join(steel), 1.2), shared.steel);
    add(join(dark), shared.darkSteel);
    return arena;
  };

  // A small wheeled robot with a turret. It points along +X.
  const createFighter = (number, own) => {
    const paint = new THREE.MeshStandardMaterial({
      color: own ? OWN_PAINT : PAINTS[number % PAINTS.length], metalness: 0.15, roughness: 1, roughnessMap: surfaces.paintRoughness, emissive: '#ffffff', emissiveIntensity: 0,
    });
    const light = new THREE.MeshStandardMaterial({ color: '#111111', emissive: '#dfe9ee', emissiveIntensity: 1.6 });
    const mesh = (shape, material) => {
      const result = new THREE.Mesh(shape, material);
      result.castShadow = true;
      result.receiveShadow = true;
      return result;
    };
    const root = new THREE.Group();
    const base = new THREE.Group();
    const turret = new THREE.Group();
    base.add(mesh(geometry.hull, paint), mesh(geometry.hullSteel, shared.steel), mesh(geometry.hullRubber, shared.rubber), mesh(geometry.hullLight, light));
    turret.add(mesh(geometry.turret, paint), mesh(geometry.turretSteel, shared.steel), mesh(geometry.turretDark, shared.darkSteel), mesh(geometry.turretGlass, shared.glass), mesh(geometry.turretLight, light));
    const contact = new THREE.Mesh(geometry.contact, contactMaterial);
    contact.position.y = 0.012;
    const shield = new THREE.Mesh(
      geometry.shield,
      new THREE.ShaderMaterial({ ...SHIELD_SHADER, uniforms: { colour: { value: new THREE.Color('#bfe3f5') } }, transparent: true, depthWrite: false }),
    );
    shield.position.y = 0.3;
    const body = new THREE.Group();
    body.add(base, turret);
    body.scale.setScalar(1.12);
    root.add(body, contact, shield);
    return {
      root, body, base, turret, contact, shield, paint, light,
      dispose() {
        paint.dispose();
        light.dispose();
        shield.material.dispose();
      },
    };
  };

  const flat = (shape, options) => new THREE.Mesh(shape.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...options }));

  // Shows which robot is the player's, and where it is aiming.
  const createOwnMarker = () => {
    const group = new THREE.Group();
    const ring = flat(new THREE.RingGeometry(RADIUS + 0.18, RADIUS + 0.27, 64), {});
    const aim = flat(new THREE.PlaneGeometry(2.4, 0.05).translate(2.05, 0, 0), { opacity: 0.55 });
    group.add(ring, aim);
    group.position.y = 0.03;
    return { group, aim, materials: [ring.material, aim.material] };
  };

  // Where the server last said the player was.
  const createServerMarker = () => {
    const group = new THREE.Group();
    const disc = flat(new THREE.CircleGeometry(RADIUS, 48), { opacity: 0.3 });
    const ring = flat(new THREE.RingGeometry(RADIUS - 0.05, RADIUS, 48), {});
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(RADIUS, RADIUS, 0.7, 48, 1, true).translate(0, 0.35, 0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    );
    group.add(disc, ring, post);
    group.position.y = 0.035;
    return { group, materials: [disc.material, ring.material, post.material] };
  };

  // A beam one unit long, from 0 along +X.
  const createBeam = () => {
    const glowing = (radius, opacity) => {
      const mesh = new THREE.Mesh(
        rod(radius, 1, 0.5, 0, 0),
        new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, toneMapped: false }),
      );
      mesh.userData.opacity = opacity;
      return mesh;
    };
    const core = glowing(0.022, 1);
    const glow = glowing(0.07, 0.6);
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: surfaces.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    const group = new THREE.Group();
    group.add(core, glow);
    return { group, core, glow, flash };
  };

  return { createArena, createFighter, createOwnMarker, createServerMarker, createBeam };
}
