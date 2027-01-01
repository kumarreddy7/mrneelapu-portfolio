import { BufferAttribute, BufferGeometry, Color, LineSegments, Points, ShaderMaterial, Vector3 } from 'three';

const DROPS = 1300;
const FLAKES = 900;
const SIZE = new Vector3(26, 17, 26);

// Every drop has a fixed place in a box. The graphics chip moves it down by time and puts it back on
// top, so the processor has nothing to do per drop.
const FALL = `
  uniform float time; uniform vec3 centre, size, drift; uniform float speed;
  vec3 falling(vec3 seat, float pace) {
    vec3 moved = seat * size + drift * time * pace - vec3(0.0, time * speed * pace, 0.0);
    return mod(moved - centre, size) + centre - size * 0.5;
  }`;

function build(count, perItem, material, Type) {
  const seats = new Float32Array(count * perItem * 3);
  const ends = new Float32Array(count * perItem);
  const paces = new Float32Array(count * perItem);
  for (let i = 0; i < count; i += 1) {
    const seat = [Math.random(), Math.random(), Math.random()];
    const pace = 0.8 + Math.random() * 0.4;
    for (let k = 0; k < perItem; k += 1) {
      seats.set(seat, (i * perItem + k) * 3);
      ends[i * perItem + k] = k;
      paces[i * perItem + k] = pace;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(seats, 3));
  geometry.setAttribute('end', new BufferAttribute(ends, 1));
  geometry.setAttribute('pace', new BufferAttribute(paces, 1));
  const object = new Type(geometry, material);
  object.frustumCulled = false; // Its real place is only known on the graphics chip
  object.visible = false;
  object.renderOrder = 3;
  return object;
}

const uniforms = (speed) => ({
  time: { value: 0 }, centre: { value: new Vector3() }, size: { value: SIZE }, drift: { value: new Vector3() }, speed: { value: speed },
  color: { value: new Color() }, opacity: { value: 0 }, scale: { value: 1 },
});

/** Rain and snow around the place the camera looks at. */
export function createPrecipitation() {
  const rain = build(DROPS, 2, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: uniforms(15),
    vertexShader: `attribute float end, pace; varying float fade; ${FALL}
      void main() {
        vec3 place = falling(position, pace);
        place += end * normalize(vec3(drift.x, -speed, drift.z)) * 0.55;
        fade = 1.0 - end * 0.85;
        gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
      }`,
    fragmentShader: `uniform vec3 color; uniform float opacity; varying float fade;
      void main() { gl_FragColor = vec4(color, opacity * fade);
        #include <colorspace_fragment>
      }`,
  }), LineSegments);

  const snow = build(FLAKES, 1, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: uniforms(1.15),
    vertexShader: `attribute float end, pace; uniform float scale; ${FALL}
      void main() {
        vec3 place = falling(position, pace);
        place.x += sin(time * pace * 1.3 + position.y * 40.0) * 0.3;
        place.z += cos(time * pace + position.x * 40.0) * 0.3;
        vec4 seen = viewMatrix * vec4(place, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = clamp(scale * (0.05 + 0.05 * pace) / -seen.z, 1.5, 14.0);
      }`,
    fragmentShader: `uniform vec3 color; uniform float opacity;
      void main() {
        float round = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(color, opacity * round);
        #include <colorspace_fragment>
      }`,
  }), Points);

  return {
    objects: [rain, snow],
    /** `view` is where the camera looks, `pixels` the height of the picture. */
    update(look, view, seconds, pixels, sideways) {
      [[rain, look.rain, DROPS, 2], [snow, look.snow, FLAKES, 1]].forEach(([object, amount, count, perItem]) => {
        object.visible = amount > 0.02;
        if (!object.visible) return;
        const values = object.material.uniforms;
        values.time.value += seconds;
        values.centre.value.copy(view);
        values.drift.value.copy(sideways).multiplyScalar(object === rain ? 1 + look.wind * 5 : 0.3 + look.wind * 2);
        values.scale.value = pixels * 1.7;
        object.geometry.setDrawRange(0, Math.round(count * Math.min(1, amount)) * perItem);
        const bright = look.day ? 0.95 : 0.62;
        values.color.value.setRGB(bright * 0.93, bright * 0.97, bright);
        values.opacity.value = object === rain ? 0.2 + amount * 0.22 : 0.9;
      });
    },
    dispose() {
      [rain, snow].forEach((object) => object.material.dispose());
    },
  };
}
