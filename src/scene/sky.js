import {
  BackSide, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace, TextureLoader, Vector3,
} from 'three';
import { moonPhase } from './skyState';

// Light for shiny things, one for each set of island pictures
const ROOMS = {
  light: { top: '#5f93c4', horizon: '#dfe9ee', bottom: '#a9c3d6', sun: '#fff1d8' },
  dark: { top: '#050b16', horizon: '#1b3147', bottom: '#08111d', sun: '#8fb2d8' },
};

// Angle, distance, height, size, picture
const CLOUDS = [
  [0.2, 30, -9, 20, 0], [1.1, 36, -12, 26, 1], [2.0, 31, -8, 19, 2], [2.8, 38, -11, 27, 0], [3.7, 30, -10, 21, 1], [4.5, 35, -9, 24, 2],
  [5.4, 33, -12, 25, 0], [0.7, 44, 3, 21, 2], [2.4, 46, 5, 24, 1], [4.1, 45, 2, 22, 0], [5.8, 46, 5, 23, 1], [1.6, 9, -9, 13, 1], [4.8, 8, -10, 14, 2],
];
// Only there when it is cloudy
const MORE_CLOUDS = [
  [0.45, 40, -3, 24, 1], [1.5, 43, -1, 25, 0], [2.6, 41, -4, 26, 2], [3.4, 44, 0, 24, 1], [4.8, 42, -3, 25, 0], [5.5, 43, -1, 26, 2], [0.1, 47, 7, 27, 0], [3.1, 47, 8, 27, 2],
];

// The islands float high up and the camera looks down at them, so the horizon lies far below its
// usual place. Without this, sun, moon and stars would always be above the picture.
const FROM_ABOVE = { lowHorizon: 0.4, arcHeight: 0.245, arcWidth: 0.19 };

const SKY_FRAGMENT = `
  uniform float lowHorizon;
  uniform vec3 top, horizon, bottom, cloud, glow, sun;
  uniform float cover, stars, flash, time, day, phase, mist, calm;
  varying vec3 way;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float clouds(vec2 p) {
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < 4; i++) { sum += noise(p) * size; p = p * 2.07 + vec2(17.1, 9.3); size *= 0.5; }
    return sum;
  }

  void main() {
    vec3 d = normalize(way);
    float height = d.y + lowHorizon;
    float up = max(height, 0.0);
    vec3 color = mix(horizon, height > 0.0 ? top : bottom, pow(smoothstep(0.0, height > 0.0 ? 0.5 : 0.4, abs(height)), 0.75));

    // Stars stay with the sky and twinkle a little.
    vec2 grid = vec2(atan(d.x, d.z) * 42.0, height * 90.0);
    vec2 cell = floor(grid);
    float chance = hash(cell);
    vec2 inside = fract(grid) - 0.5 - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6;
    float star = step(0.955, chance) * smoothstep(0.13, 0.02, length(inside)) * (0.65 + 0.35 * sin(time * 2.0 + chance * 400.0));
    color += star * stars * smoothstep(0.02, 0.2, height) * vec3(0.85, 0.92, 1.0);

    // Sun, or the moon in tonight's real phase
    float apart = acos(clamp(dot(d, sun), -1.0, 1.0));
    float clear = 1.0 - cover * 0.85;
    color += glow * (exp(-apart * 9.0) * mix(0.4, 0.3, day) + exp(-apart * 30.0) * 0.5 * day) * clear;
    float radius = mix(0.030, 0.027, day);
    float disc = smoothstep(radius, radius * 0.88, apart);
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), sun));
    vec2 face = vec2(dot(d - sun, side), dot(d - sun, cross(sun, side))) / radius;
    float edge = sqrt(max(0.0, 1.0 - face.y * face.y)) * cos(phase * 6.28318);
    float lit = phase < 0.5 ? smoothstep(-0.12, 0.12, -face.x - edge) : smoothstep(-0.12, 0.12, face.x - edge);
    float seas = 0.8 + 0.2 * noise(face * 2.2 + 4.0);
    vec3 moon = mix(color * 1.25, vec3(0.93, 0.95, 1.0) * seas, lit);
    color = mix(color, mix(moon, vec3(1.0, 0.985, 0.94), day), disc * clear * (1.0 - calm));

    // High clouds on a flat layer, drifting with the wind
    float body = clouds(d.xz / (up + 0.3) * 2.1 + vec2(time, time * 0.35));
    float thick = smoothstep(0.62 - cover * 0.42, 0.86 - cover * 0.3, body) * smoothstep(-0.02, 0.2, height);
    vec3 lightSide = cloud * (0.8 + 0.3 * smoothstep(0.35, 0.75, body)) + glow * exp(-apart * 5.0) * 0.35;
    color = mix(color, lightSide, thick * (0.3 + 0.5 * cover) * (1.0 - calm));

    color = mix(color, horizon, mist * 0.75);
    color += flash * vec3(0.55, 0.62, 0.8) * (0.25 + thick);
    // A little noise hides colour bands.
    color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    gl_FragColor = vec4(color, 1.0);
  }`;

/**
 * Sky, sun, moon, stars and clouds around everything. Colours come from skyState.js. The options set
 * where the horizon is and how far the sun travels, for a place seen from another height.
 */
export function createSky(renderer, { lowHorizon, arcHeight, arcWidth } = FROM_ABOVE) {
  const group = new Group();
  const colour = () => ({ value: new Vector3() });
  const number = () => ({ value: 0 });
  const uniforms = {
    top: colour(), horizon: colour(), bottom: colour(), cloud: colour(), glow: colour(), sun: colour(),
    cover: number(), stars: number(), flash: number(), time: number(), day: number(), mist: number(), calm: number(), phase: { value: moonPhase() }, lowHorizon: { value: lowHorizon },
  };
  const dome = new Mesh(new SphereGeometry(80, 48, 32), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: SKY_FRAGMENT,
  }));
  dome.renderOrder = -2;
  group.add(dome);

  const loader = new TextureLoader();
  const pictures = [1, 2, 3].map((n) => {
    const map = loader.load(`/world/cloud${n}.webp`, () => sky.onChange());
    map.colorSpace = SRGBColorSpace;
    return map;
  });
  const material = (map) => new SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false });
  const usual = pictures.map(material);
  const extra = pictures.map(material);
  const clouds = [...CLOUDS.map((place) => [place, usual]), ...MORE_CLOUDS.map((place) => [place, extra])].map(([[angle, distance, height, size, picture], set], i) => {
    const sprite = new Sprite(set[picture]);
    sprite.scale.set(size, size * 0.547, 1);
    sprite.renderOrder = -1;
    group.add(sprite);
    return { sprite, angle, distance, height, pace: 0.7 + ((i * 0.37) % 0.6) };
  });

  let reflection = null;
  let drift = 0;
  let nextFlash = 4;
  let flashAge = 99;
  const sky = {
    group,
    onChange() {},

    /**
     * `facing` is the direction the camera looks, in radians. Sun and moon keep their place in the
     * picture, so they are in view at every island.
     */
    update(look, camera, facing, seconds, moving) {
      dome.position.copy(camera);
      ['top', 'horizon', 'bottom', 'cloud', 'glow'].forEach((name) => uniforms[name].value.fromArray(look[name]));
      uniforms.cover.value = look.cover;
      uniforms.stars.value = look.stars;
      uniforms.day.value = look.day ? 1 : 0;
      uniforms.mist.value = look.fog;
      uniforms.calm.value = look.calm;
      uniforms.lowHorizon.value = lowHorizon * (1 - look.calm);
      if (moving) {
        uniforms.time.value += seconds * (0.01 + look.wind * 0.05);
        drift += seconds * (0.0035 + look.wind * 0.016) * (1 - look.calm);
      }

      const angle = facing + (0.5 - look.along) * 2 * arcWidth;
      const y = look.height * arcHeight - lowHorizon + 0.02;
      const flat = Math.sqrt(1 - y * y);
      uniforms.sun.value.set(Math.sin(angle) * flat, y, Math.cos(angle) * flat);

      // Lightning: two soft pulses, never a fast flicker, which is dangerous for some people
      if (moving && look.thunder > 0.5) {
        nextFlash -= seconds;
        flashAge += seconds;
        if (nextFlash < 0) {
          flashAge = 0;
          nextFlash = 6 + Math.random() * 9;
        }
      } else {
        flashAge = 99;
      }
      const pulse = (since, fade) => (since < 0 ? 0 : Math.min(1, since * 14) * Math.exp(-since * fade));
      const flash = pulse(flashAge, 8) * 0.55 + pulse(flashAge - 0.45, 4);
      uniforms.flash.value = flash;

      clouds.forEach(({ sprite, angle: start, distance, height, pace }) => {
        const at = start + drift * pace;
        sprite.position.set(Math.sin(at) * distance, height, Math.cos(at) * distance);
      });
      const shade = look.cloud.map((value) => Math.min(1, value + flash * 0.35));
      usual.forEach((one) => { one.color.setRGB(...shade, SRGBColorSpace); one.opacity = (look.day ? 0.95 : 0.55) * (1 - look.fog * 0.5); });
      extra.forEach((one) => { one.color.setRGB(...shade, SRGBColorSpace); one.opacity = Math.max(0, look.cover - 0.45) * 1.5; });
      return flash;
    },

    /** The light that shiny things mirror, for the day or the night pictures. */
    reflectionFor(theme) {
      const colors = ROOMS[theme];
      const room = new Scene();
      const shell = new Mesh(new SphereGeometry(80, 32, 20), new ShaderMaterial({
        side: BackSide,
        uniforms: { top: { value: new Color(colors.top) }, horizon: { value: new Color(colors.horizon) }, bottom: { value: new Color(colors.bottom) } },
        vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 top, horizon, bottom; varying vec3 way;
          void main() { float h = normalize(way).y; gl_FragColor = vec4(mix(horizon, h > 0.0 ? top : bottom, smoothstep(0.0, 0.55, abs(h))), 1.0); }`,
      }));
      const lamp = new Mesh(new SphereGeometry(7, 16, 12), new MeshBasicMaterial({ color: new Color(colors.sun).multiplyScalar(theme === 'light' ? 12 : 3) }));
      lamp.position.set(-25, 42, 32);
      room.add(shell, lamp);
      const generator = new PMREMGenerator(renderer);
      reflection?.dispose();
      reflection = generator.fromScene(room, 0.03);
      generator.dispose();
      [shell, lamp].forEach((object) => { object.geometry.dispose(); object.material.dispose(); });
      return reflection.texture;
    },

    dispose() {
      reflection?.dispose();
      pictures.forEach((map) => map.dispose());
      [...usual, ...extra, dome.material].forEach((one) => one.dispose());
    },
  };
  return sky;
}

/** Soft round picture, used for lamp glow and for shadows under moving things. */
export function softDot(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const fade = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, `rgba(${color}, 1)`);
  fade.addColorStop(0.25, `rgba(${color}, 0.45)`);
  fade.addColorStop(1, `rgba(${color}, 0)`);
  context.fillStyle = fade;
  context.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
