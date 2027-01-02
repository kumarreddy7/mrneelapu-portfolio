import { CanvasTexture, Group, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace } from 'three';

export const PIXELS = 1000; // Of the drawing, for each metre of a window
const BAR = 76;
const CORNER = 64;
const FONT = "'Archivo Variable', 'Segoe UI', Roboto, Arial, sans-serif";

export const INK = { text: '#eef4f8', muted: '#a5bcd0', accent: '#ffb454', onAccent: '#2b1700', line: 'rgba(160, 190, 215, 0.28)', fill: 'rgba(160, 190, 215, 0.13)', hover: 'rgba(160, 190, 215, 0.28)' };

const rounded = (context, x, y, width, height, radius) => {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
};

/** Drawing tools for the inside of a window. Everything drawn as a button also reacts as one. */
function createInk(context, regions, hovered) {
  const ink = {
    context,
    font(size, weight = 500) {
      context.font = `${weight} ${size}px ${FONT}`;
    },
    text(words, x, y, { size = 36, weight = 500, color = INK.text, width = Infinity, lineHeight = 1.32, align = 'left' } = {}) {
      ink.font(size, weight);
      context.fillStyle = color;
      context.textAlign = align;
      context.textBaseline = 'alphabetic';
      let line = '';
      let row = y;
      String(words).split(' ').forEach((word) => {
        const longer = line ? `${line} ${word}` : word;
        if (line && context.measureText(longer).width > width) {
          context.fillText(line, x, row);
          row += size * lineHeight;
          line = word;
        } else {
          line = longer;
        }
      });
      context.fillText(line, x, row);
      return row + size * lineHeight; // Where the next text goes
    },
    /** `press` runs on a click or a pinch. `drag` also runs while it is held, with 0 to 1 across. */
    region(x, y, width, height, action) {
      const region = { x, y, width, height, ...action };
      regions.push(region);
      return hovered?.key !== undefined && hovered.key === region.key;
    },
    button(label, x, y, width, height, press, { on = false, size = 32, key = label } = {}) {
      const over = ink.region(x, y, width, height, { key, press });
      rounded(context, x, y, width, height, Math.min(18, height / 2));
      context.fillStyle = on ? INK.accent : over ? INK.hover : INK.fill;
      context.fill();
      context.strokeStyle = over ? INK.text : INK.line;
      context.lineWidth = over ? 3 : 2;
      context.stroke();
      ink.font(size, 640);
      context.fillStyle = on ? INK.onAccent : INK.text;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(label, x + width / 2, y + height / 2 + 2, width - 16);
    },
    slider(label, value, x, y, width, drag, key = label) {
      ink.text(label, x, y, { size: 30, weight: 600 });
      const at = y + 44;
      const over = ink.region(x - 10, y + 8, width + 20, 72, { key, drag: (u) => drag(Math.min(1, Math.max(0, (u * (width + 20) - 10) / width))) });
      rounded(context, x, at - 5, width, 10, 5);
      context.fillStyle = INK.line;
      context.fill();
      rounded(context, x, at - 5, Math.max(10, width * value), 10, 5);
      context.fillStyle = INK.accent;
      context.fill();
      context.beginPath();
      context.arc(x + width * value, at, over ? 23 : 19, 0, Math.PI * 2);
      context.fillStyle = INK.text;
      context.fill();
    },
  };
  return ink;
}

/**
 * A floating window. `draw(ink, width, height)` paints the inside, in pixels below the title bar.
 * `picture` is an optional second layer, such as a video: { texture, x, y, width, height }.
 */
export function createPanel({ id, title, width, height, draw, closable = true, movable = true, picture = null, tick = null }) {
  const group = new Group();
  const canvas = document.createElement('canvas');
  const pixelsWide = Math.round(width * PIXELS);
  const pixelsHigh = Math.round(height * PIXELS);
  const sharp = 1.5;
  canvas.width = pixelsWide * sharp;
  canvas.height = pixelsHigh * sharp;
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;

  const surface = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  // A soft shadow, so that a window stands off from what is behind it
  const shadow = new Mesh(new PlaneGeometry(width * 1.3, height * 1.42), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { lit: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float lit; varying vec2 at;
      void main() {
        vec2 away = max(abs(at) - vec2(0.72, 0.66), 0.0) / vec2(0.28, 0.34);
        float soft = pow(max(0.0, 1.0 - length(away)), 2.2);
        gl_FragColor = vec4(vec3(1.0, 0.70, 0.33) * lit, soft * mix(0.34, 0.5, lit));
      }`,
  }));
  shadow.position.set(0, -height * 0.02, -0.012);
  group.add(shadow, surface);

  let film = null;
  if (picture) {
    film = new Mesh(new PlaneGeometry(picture.width / PIXELS, picture.height / PIXELS), new MeshBasicMaterial({ map: picture.texture, toneMapped: false, fog: false, transparent: true, depthWrite: false }));
    film.position.set((picture.x + picture.width / 2 - pixelsWide / 2) / PIXELS, (pixelsHigh / 2 - BAR - picture.y - picture.height / 2) / PIXELS, 0.002);
    film.raycast = () => {};
    group.add(film);
  }

  // All parts of all windows in one group, so that they are drawn by distance: shadow, glass, picture
  [shadow, surface, film].forEach((mesh) => { if (mesh) mesh.renderOrder = 10; });

  let regions = [];
  let hovered = null;
  let dirty = true;
  const panel = {
    id,
    title,
    group,
    width,
    height,
    faces: true,
    movable,
    speed: { x: 0, y: 0, z: 0 },
    target: null,
    open: true,
    onClose() {},

    redraw() {
      dirty = true;
    },

    paint() {
      if (!dirty) return;
      dirty = false;
      regions = [];
      context.setTransform(sharp, 0, 0, sharp, 0, 0);
      context.clearRect(0, 0, pixelsWide, pixelsHigh);
      rounded(context, 2, 2, pixelsWide - 4, pixelsHigh - 4, 30);
      const glass = context.createLinearGradient(0, 0, 0, pixelsHigh);
      glass.addColorStop(0, 'rgba(24, 38, 52, 0.93)');
      glass.addColorStop(1, 'rgba(12, 20, 29, 0.93)');
      context.fillStyle = glass;
      context.fill();
      context.strokeStyle = hovered?.grab ? INK.accent : 'rgba(190, 215, 235, 0.4)';
      context.lineWidth = 3;
      context.stroke();

      const ink = createInk(context, regions, hovered);
      const top = title ? BAR : 0;
      if (title) {
        ink.text(title, 34, 51, { size: 34, weight: 720 });
        context.fillStyle = INK.line;
        context.fillRect(28, BAR - 2, pixelsWide - 56, 2);
      }
      if (title && closable) ink.button('×', pixelsWide - 78, 12, 54, 54, () => panel.onClose(), { size: 44, key: 'close' });
      context.save();
      context.translate(0, top);
      const before = regions.length;
      draw(ink, pixelsWide, pixelsHigh - top);
      regions.slice(before).forEach((region) => { region.y += top; });
      context.restore();
      if (movable) {
        // A corner to pull with one hand or the mouse
        const over = ink.region(pixelsWide - CORNER, pixelsHigh - CORNER, CORNER, CORNER, { key: 'size', resize: true });
        context.strokeStyle = over ? INK.accent : INK.muted;
        context.lineWidth = 5;
        context.lineCap = 'round';
        context.beginPath();
        context.arc(pixelsWide - 38, pixelsHigh - 38, 20, 0.12, Math.PI / 2 - 0.12);
        context.stroke();
      }
      texture.needsUpdate = true;
    },

    /** What lies at a hit of the pointing ray: a region, or the window itself to grab. */
    at(hit) {
      if (!hit.uv) return null;
      const x = hit.uv.x * pixelsWide;
      const y = (1 - hit.uv.y) * pixelsHigh;
      for (let i = regions.length - 1; i >= 0; i -= 1) {
        const region = regions[i];
        if (x >= region.x && x <= region.x + region.width && y >= region.y && y <= region.y + region.height) {
          return { region, u: (x - region.x) / region.width, v: (y - region.y) / region.height };
        }
      }
      return movable ? { grab: true } : {};
    },

    /** Also while a region is held and the ray has left it. */
    within(region, hit) {
      return { u: (hit.uv.x * pixelsWide - region.x) / region.width, v: ((1 - hit.uv.y) * pixelsHigh - region.y) / region.height };
    },

    setHover(next) {
      const key = next?.region?.key ?? (next?.grab ? 'grab' : null);
      if (key === (hovered?.key ?? null)) return;
      hovered = key === null ? null : { key, grab: key === 'grab' };
      dirty = true;
    },

    setLit(on) {
      shadow.material.uniforms.lit.value = on ? 1 : 0;
    },

    tick,
    surface,

    dispose() {
      texture.dispose();
      [surface, shadow, film].forEach((mesh) => { mesh?.geometry.dispose(); mesh?.material.dispose(); });
    },
  };
  return panel;
}
