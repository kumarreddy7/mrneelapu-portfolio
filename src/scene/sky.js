import {
  BackSide, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace, TextureLoader,
} from 'three';

const SKIES = {
  light: { top: '#5f93c4', horizon: '#dfe9ee', bottom: '#a9c3d6', cloud: '#ffffff', cloudOpacity: 0.95, sun: '#fff1d8' },
  dark: { top: '#050b16', horizon: '#1b3147', bottom: '#08111d', cloud: '#5b7793', cloudOpacity: 0.5, sun: '#8fb2d8' },
};

// Angle, distance, height, size, picture
const CLOUDS = [
  [0.2, 30, -9, 20, 0], [1.1, 36, -12, 26, 1], [2.0, 31, -8, 19, 2], [2.8, 38, -11, 27, 0], [3.7, 30, -10, 21, 1], [4.5, 35, -9, 24, 2],
  [5.4, 33, -12, 25, 0], [0.7, 44, 3, 21, 2], [2.4, 46, 5, 24, 1], [4.1, 45, 2, 22, 0], [5.8, 46, 5, 23, 1], [1.6, 9, -9, 13, 1], [4.8, 8, -10, 14, 2],
];

/** Sky colours around everything, with cloud pictures between and below the islands. */
export function createSky(renderer) {
  const group = new Group();
  const uniforms = { top: { value: new Color() }, horizon: { value: new Color() }, bottom: { value: new Color() } };
  const dome = new Mesh(
    new SphereGeometry(80, 32, 20),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 top, horizon, bottom; varying vec3 way;
        void main() {
          float height = normalize(way).y;
          vec3 color = mix(horizon, height > 0.0 ? top : bottom, pow(smoothstep(0.0, height > 0.0 ? 0.55 : 0.6, abs(height)), 0.7));
          // A little noise hides colour bands.
          color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -2;
  group.add(dome);

  const loader = new TextureLoader();
  const materials = [1, 2, 3].map((n) => {
    const map = loader.load(`/world/cloud${n}.webp`, () => sky.onChange());
    map.colorSpace = SRGBColorSpace;
    return new SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false });
  });
  CLOUDS.forEach(([angle, distance, height, size, picture]) => {
    const cloud = new Sprite(materials[picture]);
    cloud.position.set(Math.sin(angle) * distance, height, Math.cos(angle) * distance);
    cloud.scale.set(size, size * 0.547, 1);
    cloud.renderOrder = -1;
    group.add(cloud);
  });

  let reflection = null;
  const sky = {
    group,
    onChange() {},
    /** Keeps the sky centred on the camera, so its edge is never reached. */
    follow: (position) => dome.position.copy(position),
    /** Applies a theme and returns the light it gives to shiny things. */
    setTheme(theme) {
      const colors = SKIES[theme];
      uniforms.top.value.set(colors.top);
      uniforms.horizon.value.set(colors.horizon);
      uniforms.bottom.value.set(colors.bottom);
      materials.forEach((material) => {
        material.color.set(colors.cloud);
        material.opacity = colors.cloudOpacity;
      });
      const room = new Scene();
      const shell = dome.clone();
      shell.position.set(0, 0, 0);
      room.add(shell);
      const sun = new Mesh(new SphereGeometry(7, 16, 12), new MeshBasicMaterial({ color: new Color(colors.sun).multiplyScalar(theme === 'light' ? 12 : 3) }));
      sun.position.set(-25, 42, 32);
      room.add(sun);
      const generator = new PMREMGenerator(renderer);
      reflection?.dispose();
      reflection = generator.fromScene(room, 0.03);
      generator.dispose();
      return reflection.texture;
    },
    dispose() {
      reflection?.dispose();
      materials.forEach((material) => { material.map.dispose(); material.dispose(); });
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
