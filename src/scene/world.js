import {
  Color, DirectionalLight, Fog, Matrix4, Plane, PerspectiveCamera, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { createIslandLoader } from './islands';
import { createLife } from './life';
import { createPrecipitation } from './precipitation';
import { createSky } from './sky';
import { ease } from './skyState';
import { STATIONS } from './stations';

const RING = 14;
const ISLAND = 2.9;
const STEP = (Math.PI * 2) / STATIONS.length;
const QUALITY = [1.75, 1.25, 1, 0.75];
const HEADSET_HEIGHT = 2.5;
const DRAG_PIXELS = 6;
const HEADSET = { label: 'Spin me' };
const TURN_LIMIT = 0.95; // The backs of the islands are not modelled, so a visit stays in front of them

/** Where the camera is for each stop: angle around the world, distance from its centre, height, and where it looks. */
function poses() {
  const stops = { start: { angle: -0.5, distance: 25, height: 8.6, lookAt: 0, lookHeight: -0.7 } };
  STATIONS.forEach(({ id }, i) => {
    stops[id] = { angle: i * STEP + 0.24, islandAngle: i * STEP, distance: RING + 9.4, height: 4.9, lookAt: RING, lookHeight: 0.95 };
  });
  stops.skills = { angle: (STATIONS.length - 1.5) * STEP, distance: 29, height: 15, lookAt: 0, lookHeight: -0.6 };
  stops.all = { angle: -0.5, distance: 37, height: 17, lookAt: 0, lookHeight: -2.4 };
  return stops;
}

const UP = new Vector3(0, 1, 0);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const islandMatrix = (i) => new Matrix4().makeRotationY(i * STEP).multiply(new Matrix4().makeTranslation(0, 0, RING));
const bridgeMatrix = (i) => new Matrix4().makeRotationY((i + 0.5) * STEP).multiply(new Matrix4().makeTranslation(0, 0.02, RING * Math.cos(STEP / 2)));

/**
 * Draws the world into `canvas`.
 * getView() returns { stop, next, blend, split } for the current scroll position, or { explore, picked }
 * when the world has the whole screen. getLabels() returns the elements with the names of the islands.
 */
export function createWorld(canvas, { getView, getLabels, onHover, onPick, still }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.5, 140);
  const stops = poses();
  const sky = createSky(renderer);
  const fall = createPrecipitation();
  const life = createLife(STATIONS.map((_, i) => new Vector3(Math.sin(i * STEP) * RING, 0, Math.cos(i * STEP) * RING)));
  const islands = createIslandLoader({ anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), onChange: () => request() });
  // Lights only the parts that move. It turns with the camera, because each
  // island was lit from the same side as seen from its front.
  const sun = new DirectionalLight();
  scene.add(sky.group, ...fall.objects, ...life.objects, sun, sun.target);
  scene.fog = new Fog('#000', 26, 84);

  const headset = islands.add({ id: 'headset' });
  headset.group.position.y = HEADSET_HEIGHT;
  headset.group.scale.setScalar(1.45);
  scene.add(headset.group);
  const added = STATIONS.map((station, i) => {
    const island = islands.add(station);
    island.group.applyMatrix4(islandMatrix(i));
    scene.add(island.group);
    return island;
  });
  const bridges = islands.add({ id: 'bridge', copies: STATIONS.map((_, i) => bridgeMatrix(i)) });
  scene.add(bridges.group);

  // Nearest islands load first, two at a time. With data saving on, only those close by.
  const waiting = added.map((island, i) => ({ island, angle: i * STEP }));
  const savesData = Boolean(navigator.connection?.saveData);
  let loading = 0;
  function loadNearest() {
    while (loading < 2 && waiting.length) {
      const away = ({ angle }) => Math.abs(Math.atan2(Math.sin(angle - (pose?.angle ?? -0.5)), Math.cos(angle - (pose?.angle ?? -0.5))));
      waiting.sort((a, b) => away(a) - away(b));
      if (savesData && away(waiting[0]) > STEP * 1.5) return;
      const { island } = waiting.shift();
      loading += 1;
      island.load().catch((error) => console.warn('An island did not load.', error)).finally(() => {
        loading -= 1;
        loadNearest();
      });
    }
  }
  Promise.allSettled([headset.load(), bridges.load()]).then(loadNearest);
  sky.onChange = () => request();

  let width = 0;
  let height = 0;
  let quality = 0;
  let frame = 0;
  let previous = 0;
  let slowFrames = 0;
  let measured = 0;
  let idleMotion = !still;
  let pose = null;
  let hovered = null;
  let mouse = null; // Where it rests over the world, in page pixels
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  // Turned by dragging. It swings on a little after letting go, and back when the page is scrolled.
  const turn = { angle: 0, speed: 0, from: null, moved: 0 };
  // On the whole screen visitors can also come closer, and look from higher or lower
  const free = { zoom: 1, lift: 0, at: 0, pinch: 0 };
  const fingers = new Map();
  let spin = 0; // Of the headset, after a click
  let turned = 0;
  let look = null; // The sky as it is drawn now
  let wantedLook = null;
  let background = new Color();
  const tint = new Color();
  const sideways = new Vector3();
  const target = new Vector3();
  const spot = new Vector3();

  function wantedPose(view) {
    if (view.explore) view = { stop: view.picked ?? 'all', next: view.picked ?? 'all', blend: 0 };
    const a = stops[view.stop] || stops.start;
    const b = stops[view.next] || a;
    const t = smooth(view.blend);
    const look = (p) => {
      const angle = p.islandAngle ?? p.angle;
      return [Math.sin(angle) * p.lookAt, p.lookHeight, Math.cos(angle) * p.lookAt];
    };
    const from = look(a);
    const to = look(b);
    return {
      angle: mix(a.angle, b.angle, t),
      distance: mix(a.distance, b.distance, t) + Math.sin(t * Math.PI) * 2.4,
      height: mix(a.height, b.height, t) + Math.sin(t * Math.PI) * 1.2,
      x: mix(from[0], to[0], t),
      y: mix(from[1], to[1], t),
      z: mix(from[2], to[2], t),
    };
  }

  function placeCamera(seconds) {
    const view = getView();
    const wanted = wantedPose(view);
    // The short way round
    if (pose) wanted.angle += Math.round((pose.angle - wanted.angle) / (Math.PI * 2)) * Math.PI * 2;
    if (!pose || still) {
      pose = wanted;
    } else {
      const ease = 1 - Math.exp(-seconds * (view.explore ? 2.6 : 4));
      Object.keys(wanted).forEach((key) => { pose[key] = mix(pose[key], wanted[key], ease); });
    }
    pointer.easedX = mix(pointer.easedX, pointer.x, 1 - Math.exp(-seconds * 3));
    pointer.easedY = mix(pointer.easedY, pointer.y, 1 - Math.exp(-seconds * 3));

    // The part of the picture not covered by text decides how far back to stand.
    const upright = width < height;
    const card = Boolean(view.explore && view.picked); // At the left, or at the bottom of an upright screen
    const clearWidth = view.split ? width * 0.52 : card && !upright ? width * 0.66 : width;
    const clearHeight = card && upright ? height * 0.55 : height;
    const back = Math.min(card ? 2.6 : view.explore ? 1.15 : 1.75, Math.max(1, 1.2 / (clearWidth / clearHeight))) * (card && upright ? 1.5 : 1) * (view.explore ? free.zoom : 1);
    target.set(pose.x, pose.y, pose.z);
    if (turn.from === null) {
      turn.angle += turn.speed * seconds;
      turn.speed *= Math.exp(-seconds * 2.5);
      if (card) turn.angle = Math.max(-TURN_LIMIT, Math.min(TURN_LIMIT, turn.angle));
      else if (view.explore && idleMotion && performance.now() - free.at > 5000) turn.angle += seconds * 0.035; // Drifts on by itself
      if (view.blend > 0 && view.blend < 1) turn.angle *= Math.exp(-seconds * 3);
      if (Math.abs(turn.speed) < 0.002) turn.speed = 0;
    }
    const angle = pose.angle + turn.angle + pointer.easedX * 0.07;
    camera.position.set(Math.sin(angle) * pose.distance, pose.height - pointer.easedY * 0.5 + (view.explore ? free.lift * (card ? 0.4 : 1) : 0), Math.cos(angle) * pose.distance);
    if (card) {
      // Round the island, and not round the whole world
      const near = pose.angle + pointer.easedX * 0.07;
      camera.position.x = Math.sin(near) * pose.distance;
      camera.position.z = Math.cos(near) * pose.distance;
      camera.position.sub(target).applyAxisAngle(UP, turn.angle).add(target);
    }
    camera.position.sub(target).multiplyScalar(back).add(target);
    camera.lookAt(target);
    camera.setViewOffset(width, height, view.split ? -width * 0.23 : card && !upright ? -width * 0.15 : 0, card && upright ? height * 0.2 : 0, width, height);
    sun.target.position.copy(target);
    sun.position.set(-4.3, 7.2, 5.5).applyAxisAngle(UP, pose.angle - 0.24).add(target);

    // Full detail only for the island being visited, and only where it shows.
    const stop = STATIONS.findIndex(({ id }) => id === ((view.explore ? view.picked : view.blend > 0.5 ? view.next : view.stop)));
    if (stop >= 0 && clearWidth * renderer.getPixelRatio() > 620) added[stop].sharpen();
    return turn.speed !== 0 || Object.keys(wanted).some((key) => Math.abs(wanted[key] - pose[key]) > 0.002);
  }

  /** Moves the sky towards the hour and weather asked for, and lights everything by it. */
  function drawSky(seconds) {
    if (!wantedLook) return false;
    look = look && !still ? ease(look, wantedLook, 1 - Math.exp(-seconds * 1.6)) : wantedLook;
    const settling = Math.abs(look.light - wantedLook.light) + Math.abs(look.cover - wantedLook.cover) + Math.abs(look.fog - wantedLook.fog) > 0.004;
    const facing = Math.atan2(target.x - camera.position.x, target.z - camera.position.z);
    const flash = sky.update(look, camera.position, facing, seconds, idleMotion);
    sideways.set(-Math.cos(facing), 0, Math.sin(facing)); // To the right in the picture
    islands.setWeather(look, seconds, idleMotion);
    life.update(look, idleMotion ? seconds : 0, height * renderer.getPixelRatio());
    fall.update(look, target, idleMotion ? seconds : 0, height * renderer.getPixelRatio(), sideways);

    tint.setRGB(...look.tint, SRGBColorSpace).multiplyScalar(1 + flash * 0.8);
    islands.setTint(tint);
    sun.intensity = (look.day ? 3 : 1.9) * (1 - look.cover * 0.35) * (1 + flash);
    scene.fog.color.setRGB(...look.horizon, SRGBColorSpace).lerp(background, 0.55);
    const far = getView().explore ? 16 : 0; // All islands at once are seen from further away
    scene.fog.near = mix(26, 11, look.fog) + far;
    scene.fog.far = mix(84, 44, look.fog) + far * 2;
    return settling;
  }

  function watchSpeed(milliseconds) {
    measured += 1;
    if (milliseconds > 34) slowFrames += 1;
    if (measured < 45) return;
    if (slowFrames > 22) {
      if (quality < QUALITY.length - 1) {
        quality += 1;
        resize();
      } else {
        idleMotion = false;
      }
    }
    measured = 0;
    slowFrames = 0;
  }

  function draw(now) {
    frame = 0;
    if (!width || !height) return;
    const gap = previous ? now - previous : 16;
    const seconds = Math.min(gap, 100) / 1000;
    if (previous && gap < 400) watchSpeed(gap);
    const travelling = placeCamera(seconds);
    if (travelling && savesData) loadNearest();
    const time = still ? 1 : now / 1000;
    const fading = islands.update(time, seconds, idleMotion || !previous);
    if (idleMotion) {
      headset.group.position.y = HEADSET_HEIGHT + Math.sin(time * 0.8) * 0.12;
      spin *= Math.exp(-seconds * 1.1);
      turned += spin * seconds;
      headset.group.rotation.y = time * 0.18 - 0.6 + turned;
    }
    const settling = drawSky(seconds);
    renderer.render(scene, camera);
    placeLabels();
    // Scrolling moves the islands under a mouse that stays still
    if (mouse && turn.from === null) setHovered(islandAt(mouse));
    previous = now;
    if (document.hidden) {
      previous = 0;
    } else if (idleMotion || travelling || fading || settling) {
      request();
    } else {
      previous = 0;
    }
  }

  /** Moves the names along with their islands. Those at the back fade out, so they do not pile up. */
  function placeLabels() {
    const labels = getLabels();
    if (!labels || getView().picked) return;
    STATIONS.forEach((_, i) => {
      spot.set(Math.sin(i * STEP) * RING, 3.1, Math.cos(i * STEP) * RING);
      const away = spot.distanceTo(camera.position);
      spot.project(camera);
      const shown = spot.z < 1 && Math.abs(spot.x) < (width < 600 ? 0.8 : 1) && Math.abs(spot.y) < 1.05 && away < camera.position.length() + 3;
      labels[i].style.visibility = shown ? '' : 'hidden';
      labels[i].style.transform = `translate(-50%, -100%) translate(${((spot.x + 1) / 2) * width}px, ${((1 - spot.y) / 2) * height}px)`;
    });
  }

  /** The visitor flew somewhere else, opened the whole screen or left it. */
  function visit() {
    if (pose) pose.angle += turn.angle;
    Object.assign(turn, { angle: 0, speed: 0 });
    Object.assign(free, { zoom: 1, lift: 0, at: performance.now() });
    setHovered(null);
    request();
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[quality]));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    request();
  }

  function setTheme(theme) {
    background = new Color(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
    // At night every island has its own warm lamps
    sun.color.set(theme === 'light' ? '#ffeed1' : '#ffd3a1');
    islands.setTheme(theme, sky.reflectionFor(theme)).then(request).catch(() => {});
    request();
  }

  /** Takes what lookOf() in skyState.js returns. The world changes to it slowly. */
  function setLook(next) {
    wantedLook = next;
    request();
  }

  // Islands can be picked by pointing at them
  const ray = new Raycaster();
  const floor = new Plane(new Vector3(0, 1, 0), -0.3);
  const hit = new Vector3();
  function islandAt(event) {
    const box = canvas.getBoundingClientRect();
    const point = new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(point, camera);
    if (ray.ray.distanceToPoint(headset.group.position) < 1.5) return HEADSET;
    if (!ray.ray.intersectPlane(floor, hit)) return null;
    return STATIONS.find((_, i) => Math.hypot(hit.x - Math.sin(i * STEP) * RING, hit.z - Math.cos(i * STEP) * RING) < ISLAND) || null;
  }
  function setHovered(station) {
    if (station === hovered) return;
    added[STATIONS.indexOf(hovered)]?.setGlow(false);
    hovered = station;
    added[STATIONS.indexOf(station)]?.setGlow(true);
    canvas.style.cursor = station ? 'pointer' : '';
    onHover(station && mouse && { label: station.label, x: mouse.clientX, y: mouse.clientY });
    request();
  }
  const spread = () => {
    const [a, b] = fingers.values();
    return Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  };
  function zoomBy(factor) {
    free.zoom = Math.max(0.65, Math.min(1.4, free.zoom * factor));
    free.at = performance.now();
    request();
  }
  const handlers = {
    pointerdown(event) {
      if (event.button) return;
      free.at = performance.now();
      fingers.set(event.pointerId, event);
      if (fingers.size === 2) free.pinch = spread();
      turn.from = event.clientX;
      turn.fromY = event.clientY;
      turn.at = performance.now();
      turn.moved = 0;
      turn.speed = 0;
    },
    pointermove(event) {
      const { explore } = getView();
      if (fingers.has(event.pointerId)) fingers.set(event.pointerId, event);
      if (fingers.size === 2) {
        turn.moved = DRAG_PIXELS + 1; // Not a click
        if (explore) zoomBy(free.pinch / spread());
        free.pinch = spread();
        return;
      }
      if (turn.from !== null) {
        const step = (turn.from - event.clientX) * (event.pointerType === 'touch' ? 0.005 : 0.0035);
        const now = performance.now();
        turn.moved += Math.abs(event.clientX - turn.from);
        turn.from = event.clientX;
        if (explore) {
          free.at = now;
          turn.moved += Math.abs(event.clientY - turn.fromY);
          free.lift = Math.max(-13, Math.min(16, free.lift + (event.clientY - turn.fromY) * 0.045));
          turn.fromY = event.clientY;
        }
        if (turn.moved > DRAG_PIXELS) {
          if (!canvas.hasPointerCapture(event.pointerId)) canvas.setPointerCapture(event.pointerId);
          turn.angle += step;
          turn.speed = mix(turn.speed, step / Math.max(0.008, (now - turn.at) / 1000), 0.4);
          setHovered(null);
          canvas.style.cursor = 'grabbing';
        }
        turn.at = now;
        request();
        if (turn.moved > DRAG_PIXELS) return;
      }
      if (event.pointerType === 'touch') return;
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
      mouse = { clientX: event.clientX, clientY: event.clientY };
      const station = islandAt(mouse);
      setHovered(station);
      onHover(station && { label: station.label, x: event.clientX, y: event.clientY });
      if (!still) request();
    },
    pointerup(event) {
      fingers.delete(event.pointerId);
      if (fingers.size) {
        // One finger of two was lifted. The other one goes on turning.
        const [left] = fingers.values();
        Object.assign(turn, { from: left.clientX, fromY: left.clientY, speed: 0 });
        return;
      }
      if (performance.now() - turn.at > 120) turn.speed = 0; // Held still before letting go
      turn.speed = Math.max(-2, Math.min(2, still ? 0 : turn.speed));
      turn.from = null;
      canvas.style.cursor = hovered ? 'pointer' : '';
      request();
    },
    pointercancel(event) {
      fingers.delete(event.pointerId);
      turn.from = null;
    },
    pointerleave() {
      mouse = null;
      setHovered(null);
      request();
    },
    wheel(event) {
      if (!getView().explore) return; // The page scrolls
      event.preventDefault();
      zoomBy(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.0022));
    },
    click(event) {
      if (turn.moved > DRAG_PIXELS) return;
      const station = islandAt(event);
      if (station === HEADSET) spin = 9;
      else if (station) onPick(station.id);
      else life.scare();
    },
  };
  Object.entries(handlers).forEach(([name, handler]) => canvas.addEventListener(name, handler, { passive: name !== 'wheel' }));
  window.addEventListener('scroll', request, { passive: true });
  document.addEventListener('visibilitychange', request);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    setTheme,
    setLook,
    visit,
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', request);
      document.removeEventListener('visibilitychange', request);
      Object.entries(handlers).forEach(([name, handler]) => canvas.removeEventListener(name, handler));
      scene.traverse((object) => object.geometry?.dispose());
      islands.dispose();
      sky.dispose();
      fall.dispose();
      life.dispose();
      renderer.dispose();
    },
  };
}
