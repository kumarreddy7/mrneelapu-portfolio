import {
  AdditiveBlending, Color, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createWeatherLight } from './bakedMaterial';
import { createPictureLoader } from './pictures';
import { softDot } from './sky';

const FOLDER = '/world/';
const MAX_SHARP = 3;
const MAX_FINE = 2; // Each needs about 90 MB of graphics memory
const LIFT = 0.12;
const FADE_SECONDS = 2.5; // From the day to the night picture

/**
 * Loads models whose light was worked out in advance and stored in a picture,
 * one for day and one for night. They need no lights in the browser, so they
 * look real and still run on a phone. Parts that move keep normal materials.
 */
export function createIslandLoader({ renderer, anisotropy, onChange, fine = false }) {
  const models = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const pictures = createPictureLoader(renderer, { anisotropy, strong: fine });
  const shadowPicture = softDot('0, 0, 0');
  const glowPicture = softDot('255, 255, 255');
  const items = [];
  let theme = 'light';
  let environment = null;
  const tint = new Color(1, 1, 1);
  const weather = createWeatherLight();
  let lamps = 0;

  /** Resolves once the island shows the picture that fits the theme, also when the theme changes meanwhile. */
  function loadPicture(item, sharp) {
    const file = `${item.id}-${theme === 'light' ? 'day' : 'night'}${sharp ? '' : '-small'}.webp${item.bake}`;
    if (item.picture === file) {
      item.wanted = null;
      return null;
    }
    if (item.wanted !== file) {
      item.wanted = file;
      item.pending = bringPicture(item, file, sharp).catch((error) => {
        if (item.wanted === file) item.wanted = null; // So that it is tried again
        throw error;
      });
    }
    return item.pending;
  }

  async function bringPicture(item, file, sharp) {
    const texture = await pictures.load(FOLDER + file, sharp);
    if (item.wanted !== file) {
      texture.dispose();
      return item.wanted ? item.pending : null;
    }
    const old = item.material.map;
    item.from.fromMap.value?.dispose();
    item.from.fromMap.value = null;
    item.from.fromShare.value = 0;
    if (old && item.hour !== theme) {
      item.from.fromMap.value = old;
      item.from.fromShare.value = 1;
    } else {
      old?.dispose();
    }
    item.hour = theme;
    item.material.map = texture;
    if (!old) item.material.needsUpdate = true;
    item.picture = file;
    item.wanted = null;
  }

  // The graphics card can forget everything, for example after sleep. Strips cannot be sent again from memory.
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    items.forEach((item) => {
      if (!item.material.map?.isDataTexture) return;
      item.picture = null;
      item.from.fromShare.value = 0;
      loadPicture(item, item.sharp)?.then(onChange).catch(() => {});
    });
  });

  const loader = {
    setTheme(next, reflection) {
      theme = next;
      environment = reflection;
      const reload = items.map((item) => {
        item.lit.forEach((material) => {
          material.envMap = environment;
          material.envMapIntensity = theme === 'light' ? 1 : 1.6;
        });
        return item.picture || item.wanted ? loadPicture(item, item.sharp) : null;
      });
      return Promise.all(reload);
    },

    /** Colours the light of the baked pictures: warm in the evening, dull in the rain. */
    setTint(color) {
      tint.copy(color);
    },

    /** Cloud shadows, wet ground and snow. Lamps come on at dusk, and by day in a storm. */
    setWeather(look, seconds, moving) {
      weather.update(look, seconds, moving);
      lamps = Math.min(1, Math.max(0, 0.5 - look.light * 5));
    },

    /** Returns a Group that fills in when its files arrive. */
    add({ id, moving = {}, glows = [], copies = null, fit = null, hd = 0, bake = '' }) {
      const group = new Group();
      const item = { id, bake, lastUsed: 0, ...weather.material(), hour: theme, lit: [], glows: [], parts: [], age: null, sharp: false, group, glow: 0, base: 0, rush: 0, extra: 0, lifts: id !== 'headset' };
      const load = async () => {
        const [model] = await Promise.all([models.loadAsync(`${FOLDER}${id}.glb${bake}`), loadPicture(item, item.sharp)]);
        model.scene.updateMatrixWorld(true);
        model.scene.traverse((object) => {
          if (!object.isMesh) return;
          if (object.name.startsWith('baked')) {
            // Thin leaves are seen from both sides
            item.material.side = object.material.side;
            object.material = item.material;
          } else {
            object.material.envMap = environment;
            item.lit.push(object.material);
            if (object.material.transparent) {
              // Glass is drawn last and never hides what is inside it.
              object.material.depthWrite = false;
              object.renderOrder = 2;
            }
          }
        });
        Object.entries(moving).forEach(([name, update]) => {
          const object = model.scene.getObjectByName(name);
          if (!object) return;
          item.parts.push({ object, update, start: { position: object.position.clone(), rotation: object.rotation.clone() } });
          if (name.startsWith('robot')) {
            const shadow = new Mesh(new PlaneGeometry(1.25, 0.95), new MeshBasicMaterial({ map: shadowPicture, transparent: true, opacity: 0.7, depthWrite: false }));
            shadow.rotation.x = -Math.PI / 2;
            shadow.position.y = 0.012;
            object.add(shadow);
          }
        });
        glows.forEach(([x, y, z, size, color]) => {
          const glow = new Sprite(new SpriteMaterial({ map: glowPicture, color, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
          glow.position.set(x, y, z);
          glow.scale.setScalar(size);
          group.add(glow);
          item.glows.push(glow);
        });
        if (copies) copies.forEach((matrix) => { const copy = model.scene.clone(); copy.applyMatrix4(matrix); group.add(copy); });
        else group.add(model.scene);
        if (fit) {
          model.scene.scale.setScalar(fit.scale);
          model.scene.rotation.y = fit.turn;
          model.scene.position.y = fit.raise;
        }
        item.scene = model.scene;
        item.age = 0;
        onChange();
      };
      items.push(item);
      item.coarsen = () => {
        const { item: finer } = item.fine;
        group.remove(finer.group);
        finer.scene.traverse((object) => object.geometry?.dispose());
        finer.material.map?.dispose();
        finer.material.dispose();
        items.splice(items.indexOf(finer), 1);
        item.fine = null;
        item.scene.visible = true;
      };
      return {
        item,
        group,
        load,
        /**
         * Brings in a finer model with its own pictures, for a visit from close by. Only on devices
         * that can take it. It hangs inside the usual island, which is hidden meanwhile.
         */
        async refine() {
          if (!fine || !hd || !item.scene) return;
          item.fineUsed = performance.now();
          if (item.fine) return;
          const island = loader.add({ id: `${id}-hd`, moving, bake: `?v=${hd}` });
          item.fine = island;
          island.item.isFine = true;
          island.item.sharp = true;
          island.item.lifts = false;
          try {
            await island.load();
          } catch (error) {
            console.warn('The finer island did not load.', error);
            return; // And is not asked for again
          }
          island.item.extra = item.extra;
          island.item.age = 1;
          island.item.material.opacity = 1;
          island.item.material.transparent = false;
          island.item.material.needsUpdate = true;
          group.add(island.group);
          item.scene.visible = false;
          const open = items.filter((other) => other.fine?.item.scene && other.scene && !other.scene.visible).sort((a, b) => a.fineUsed - b.fineUsed);
          open.slice(0, -MAX_FINE).forEach((other) => other.coarsen());
          onChange();
        },
        /** Lifts and lights the island under the pointer. */
        setGlow(on) {
          item.glow = on ? 1 : 0;
          if (item.fine) item.fine.item.glow = item.glow;
        },
        /** What moves here runs fast for a moment, and the island lights up. */
        react() {
          item.rush = 1;
          if (item.fine) item.fine.item.rush = 1;
          onChange();
        },
        /** Corners of everything that stands still, in the space of the island, for walkMap.js. Null while it loads. */
        triangles() {
          if (!item.scene) return null;
          const corners = [];
          const corner = new Vector3();
          const space = new Matrix4();
          group.updateMatrixWorld(true);
          const back = group.matrixWorld.clone().invert();
          item.scene.updateMatrixWorld(true);
          item.scene.traverse((object) => {
            if (!object.isMesh || moving[object.name]) return;
            space.multiplyMatrices(back, object.matrixWorld);
            const { position } = object.geometry.attributes;
            const { index } = object.geometry;
            for (let i = 0; i < (index ?? position).count; i += 1) {
              corner.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(space);
              corners.push(corner.x, corner.y, corner.z);
            }
          });
          return Float32Array.from(corners);
        },
        /** Swaps in the detailed picture. Only a few are kept, to save memory. */
        sharpen() {
          if (item.age === null) return;
          item.lastUsed = performance.now();
          if (item.sharp) return;
          item.sharp = true;
          loadPicture(item, true)?.then(onChange).catch(() => {});
          const sharp = items.filter((other) => other.sharp && !other.isFine).sort((a, b) => a.lastUsed - b.lastUsed);
          sharp.slice(0, -MAX_SHARP).forEach((other) => { other.sharp = false; loadPicture(other, false)?.catch(() => {}); });
        },
      };
    },

    /** Fades new islands in and moves their parts. Returns true while fading. */
    update(time, seconds, animate) {
      let fading = false;
      items.forEach((item) => {
        if (item.age === null) return;
        if (item.age < 1) {
          item.age = Math.min(1, item.age + seconds * 2);
          item.material.opacity = item.age;
          if (item.age === 1) item.material.transparent = false;
          item.material.needsUpdate = item.age === 1;
          fading = true;
        }
        if (item.from.fromShare.value > 0) {
          item.from.fromShare.value = animate ? Math.max(0, item.from.fromShare.value - seconds / FADE_SECONDS) : 0;
          if (item.from.fromShare.value === 0) {
            item.from.fromMap.value.dispose();
            item.from.fromMap.value = null;
          }
          fading = true;
        }
        item.glows.forEach((glow) => {
          glow.visible = lamps > 0.01;
          glow.material.opacity = lamps * 0.55;
        });
        const step = (item.glow - item.base) * (1 - Math.exp(-seconds * 7));
        if (Math.abs(step) > 0.0004) fading = true;
        item.base += step;
        if (item.lifts && (item.base > 0.001 || step)) item.group.position.y = item.base * LIFT;
        if (item.rush > 0) {
          item.rush = Math.max(0, item.rush - seconds / 2.6);
          item.extra += seconds * 7 * item.rush;
          fading = true;
        }
        item.material.color.copy(tint).multiplyScalar(1 + item.base * 0.14 + item.rush * 0.3);
        if (animate) item.parts.forEach(({ object, update, start }) => update(object, time + item.extra, start));
      });
      return fading;
    },

    dispose() {
      items.forEach((item) => { item.from.fromMap.value?.dispose(); item.material.map?.dispose(); item.material.dispose(); });
      shadowPicture.dispose();
      glowPicture.dispose();
    },
  };
  return loader;
}
