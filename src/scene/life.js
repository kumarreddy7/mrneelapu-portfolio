import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, Points, ShaderMaterial } from 'three';

const BIRDS = 16;
const FIREFLIES = 90;
const SPLASHES = 42; // On each island

const fill = (count, each, make) => {
  const values = new Float32Array(count * each);
  for (let i = 0; i < count; i += 1) values.set(make(i), i * each);
  return new BufferAttribute(values, each);
};
const some = (low, high) => low + Math.random() * (high - low);

/** Birds: two wings each. The graphics chip flies them round the islands and flaps the wings. */
function createBirds() {
  const seats = [];
  const corners = [];
  for (let i = 0; i < BIRDS; i += 1) {
    const flock = i < BIRDS * 0.6 ? 0 : 2.6;
    const seat = [flock + some(-0.3, 0.3), some(-1.6, 1.6), some(-0.7, 0.7), Math.random() * 6.28];
    // Along the flight, to the side, and how much the corner flaps
    [[0.16, 0, 0], [-0.14, 0, 0], [-0.06, 0.42, 1], [0.16, 0, 0], [-0.06, -0.42, 1], [-0.14, 0, 0]].forEach((corner) => {
      seats.push(...seat);
      corners.push(...corner);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  geometry.setAttribute('seat', new BufferAttribute(new Float32Array(seats), 4));
  return new Mesh(geometry, new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    uniforms: { time: { value: 0 }, rise: { value: 0 }, color: { value: new Color() }, opacity: { value: 0 } },
    vertexShader: `attribute vec4 seat; uniform float time, rise;
      void main() {
        float angle = time * 0.13 + seat.x;
        float radius = 15.5 + seat.y + sin(time * 0.31 + seat.x * 3.0) * 2.0 + rise * 3.0;
        vec3 middle = vec3(sin(angle) * radius, 4.3 + seat.z + sin(time * 0.5 + seat.w) * 0.35 + rise * 3.5, cos(angle) * radius);
        vec3 ahead = vec3(cos(angle), 0.0, -sin(angle)), side = vec3(sin(angle), 0.0, cos(angle));
        float beat = sin(time * (8.0 + rise * 6.0) + seat.w) * (0.55 + 0.45 * sin(time * 0.7 + seat.w));
        vec3 at = middle + ahead * position.x + side * position.y * (1.0 - 0.25 * abs(beat)) + vec3(0.0, position.z * beat * 0.26, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: 'uniform vec3 color; uniform float opacity; void main() { gl_FragColor = vec4(color, opacity);\n#include <colorspace_fragment>\n}',
  }));
}

/** Fireflies over the grass. `places` are the middles of the islands. */
function createFireflies(places) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', fill(FIREFLIES, 3, (i) => {
    const middle = places[i % places.length];
    const angle = some(0, 6.28);
    const away = some(0.8, 2.7);
    return [middle.x + Math.sin(angle) * away, some(0.3, 1.8), middle.z + Math.cos(angle) * away];
  }));
  geometry.setAttribute('pace', fill(FIREFLIES, 1, () => [Math.random()]));
  return new Points(geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { time: { value: 0 }, scale: { value: 1 }, opacity: { value: 0 } },
    vertexShader: `attribute float pace; uniform float time, scale; varying float shine;
      void main() {
        float t = time * (0.35 + pace * 0.3) + pace * 60.0;
        vec3 at = position + vec3(sin(t) + sin(t * 1.7), sin(t * 1.3) * 0.5, cos(t * 0.9) + sin(t * 2.1) * 0.5) * 0.35;
        shine = pow(0.5 + 0.5 * sin(time * (1.1 + pace) + pace * 90.0), 3.0);
        vec4 seen = viewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = clamp(scale * 0.11 / -seen.z, 2.0, 22.0);
      }`,
    fragmentShader: `uniform float opacity; varying float shine;
      void main() {
        float away = length(gl_PointCoord - 0.5) * 2.0;
        float glow = exp(-away * away * 5.0) * (1.0 - smoothstep(0.8, 1.0, away));
        gl_FragColor = vec4(vec3(1.0, 0.9, 0.35) * glow * shine * opacity, 1.0);
      }`,
  }));
}

/** Small rings where drops hit the islands. */
function createSplashes(places) {
  const count = SPLASHES * places.length;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', fill(count, 3, (i) => [places[i % places.length].x, 0.07, places[i % places.length].z]));
  geometry.setAttribute('pace', fill(count, 1, () => [Math.random()]));
  return new Points(geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, scale: { value: 1 }, opacity: { value: 0 }, color: { value: new Color() } },
    vertexShader: `attribute float pace; uniform float time, scale; varying float age;
      float pick(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        float beat = time * (1.6 + pace) + pace * 77.0;
        age = fract(beat);
        float turn = floor(beat) + pace * 131.0; // A new place for every drop
        float angle = pick(turn) * 6.2832, away = sqrt(pick(turn + 3.7)) * 2.35;
        vec4 seen = viewMatrix * vec4(position + vec3(sin(angle) * away, 0.0, cos(angle) * away), 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = clamp(scale * (0.05 + age * 0.17) / -seen.z, 2.0, 40.0);
      }`,
    fragmentShader: `uniform vec3 color; uniform float opacity; varying float age;
      void main() {
        vec2 at = (gl_PointCoord - 0.5) * vec2(2.0, 4.4); // Seen from the side, a ring is flat
        float away = length(at);
        float ring = smoothstep(0.55, 0.8, away) * (1.0 - smoothstep(0.85, 1.0, away));
        gl_FragColor = vec4(color, ring * (1.0 - age) * opacity);\n#include <colorspace_fragment>
      }`,
  }));
}

/** What lives in the weather: birds by day, fireflies on calm nights, splashes in the rain. */
export function createLife(places) {
  const birds = createBirds();
  const fireflies = createFireflies(places);
  const splashes = createSplashes(places);
  const objects = [birds, fireflies, splashes];
  objects.forEach((object, i) => {
    object.frustumCulled = false; // Their real places are only known on the graphics chip
    object.visible = false;
    object.renderOrder = 3 + i;
  });
  let fright = 0;

  return {
    objects,
    /** The birds fly up. */
    scare() {
      fright = 1;
    },
    update(look, seconds, pixels) {
      fright *= Math.exp(-seconds * 0.5);
      const calm = Math.max(0, 1 - look.rain * 2 - look.snow * 1.5 - look.thunder) * (1 - look.fog * 0.8);
      const strengths = [look.day ? calm : 0, look.day ? 0 : calm * Math.min(1, -look.light * 6), look.rain];
      objects.forEach((object, i) => {
        object.visible = strengths[i] > 0.03;
        const { time, scale, opacity } = object.material.uniforms;
        time.value += seconds * (i === 0 ? 1 + fright * 1.5 : 1);
        if (scale) scale.value = pixels * 1.7;
        opacity.value = strengths[i] * [0.85, 1, 0.6][i];
      });
      birds.material.uniforms.rise.value = fright;
      birds.material.uniforms.color.value.setRGB(0.05, 0.07, 0.09);
      const bright = look.day ? 0.9 : 0.55;
      splashes.material.uniforms.color.value.setRGB(bright, bright, bright);
    },
    dispose() {
      objects.forEach((object) => object.material.dispose());
    },
  };
}
