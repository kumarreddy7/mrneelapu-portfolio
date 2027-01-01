import {
  BoxGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Matrix4, Mesh,
  Quaternion, RingGeometry, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PALETTE = {
  coral: '#ff6f4f',
  sun: '#ffc93c',
  teal: '#1f7a78',
  ink: '#143f45',
  paper: '#f4f6ef',
  grey: '#9fb3b1',
  rock: '#3b6f70',
  skin: '#c98b62',
  sky: '#7cc7e8',
  leaf: '#4fae6b',
};

/**
 * Collects simple coloured shapes and merges them into one mesh, so a whole
 * scene costs one or two draw calls.
 */
export function createBuilder() {
  const solid = [];
  const glowing = [];
  let base = new Matrix4();

  function add(geometry, color, position = [0, 0, 0], { rotate = [0, 0, 0], scale = 1, glow = false } = {}) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    const size = Array.isArray(scale) ? new Vector3(...scale) : new Vector3(scale, scale, scale);
    part.applyMatrix4(new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotate)), size));
    part.applyMatrix4(base);
    const { r, g, b } = new Color(PALETTE[color] || color);
    const count = part.attributes.position.count;
    part.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
    part.deleteAttribute('uv');
    (glow ? glowing : solid).push(part);
  }

  return {
    /** Everything added until the next call is placed with this matrix. */
    at(matrix) {
      base = matrix;
    },
    box: (w, h, d, color, position, options) => add(new BoxGeometry(w, h, d), color, position, options),
    cylinder: (top, bottom, height, color, position, options = {}) =>
      add(new CylinderGeometry(top, bottom, height, options.sides || 16), color, position, options),
    cone: (radius, height, color, position, options = {}) =>
      add(new ConeGeometry(radius, height, options.sides || 12), color, position, options),
    ball: (radius, color, position, options) => add(new SphereGeometry(radius, 14, 10), color, position, options),
    capsule: (radius, length, color, position, options) => add(new CapsuleGeometry(radius, length, 4, 10), color, position, options),
    ring: (inner, outer, color, position, options) => add(new RingGeometry(inner, outer, 48), color, position, { rotate: [-Math.PI / 2, 0, 0], ...options }),
    torus: (radius, tube, color, position, options) => add(new TorusGeometry(radius, tube, 8, 32), color, position, options),
    /** Returns the finished meshes. */
    build(solidMaterial, glowMaterial) {
      return [[solid, solidMaterial], [glowing, glowMaterial]]
        .filter(([parts]) => parts.length)
        .map(([parts, material]) => new Mesh(mergeGeometries(parts), material));
    },
  };
}
