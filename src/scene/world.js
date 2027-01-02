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

/** Where the camera is for each stop: angle around the world, distance from its centre, height, and where it looks. */
function poses() {
  const stops = { start: { angle: -0.5, distance: 25, height: 8.6, lookAt: 0, lookHeight: -0.7 } };
  STATIONS.forEach(({ id }, i) => {
    stops[id] = { angle: i * STEP + 0.24, islandAngle: i * STEP, distance: RING + 9.4, height: 4.9, lookAt: RING, lookHeight: 0.95 };
  });
  stops.skills = { angle: (STATIONS.length - 1.5) * STEP, distance: 29, height: 15, lookAt: 0, lookHeight: -0.6 };
  return stops;
}

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const islandMatrix = (i) => new Matrix4().makeRotationY(i * STEP).multiply(new Matrix4().makeTranslation(0, 0, RING));
const bridgeMatrix = (i) => new Matrix4().makeRotationY((i + 0.5) * STEP).multiply(new Matrix4().makeTranslation(0, 0.02, RING * Math.cos(STEP / 2)));

/**
 * Draws the world into `canvas`.
 * getView() returns { stop, next, blend, split } for the current scroll position.
 */
export function createWorld(canvas, { getView, onHover, onPick, still }) {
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
  let spin = 0; // Of the headset, after a click
  let turned = 0;
  let look = null; // The sky as it is drawn now
  let wantedLook = null;
  let calm = false; // The simple view: islands can be picked, and nothing else reacts
  let background = new Color();
  const tint = new Color();
  const sideways = new Vector3();
  const target = new Vector3();

  function wantedPose(view) {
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
    if (!pose || still) {
      pose = wanted;
    } else {
      const ease = 1 - Math.exp(-seconds * 4);
      Object.keys(wanted).forEach((key) => { pose[key] = mix(pose[key], wanted[key], ease); });
    }
    pointer.easedX = mix(pointer.easedX, pointer.x, 1 - Math.exp(-seconds * 3));
    pointer.easedY = mix(pointer.easedY, pointer.y, 1 - Math.exp(-seconds * 3));

    // The part of the picture not covered by text decides how far back to stand.
    const clearWidth = view.split ? width * 0.52 : width;
    const back = Math.min(1.75, Math.max(1, 1.2 / (clearWidth / height)));
    target.set(pose.x, pose.y, pose.z);
    if (turn.from === null) {
      turn.angle += turn.speed * seconds;
      turn.speed *= Math.exp(-seconds * 2.5);
      if (view.blend > 0 && view.blend < 1) turn.angle *= Math.exp(-seconds * 3);
      if (Math.abs(turn.speed) < 0.002) turn.speed = 0;
    }
    const angle = pose.angle + turn.angle + pointer.easedX * 0.07;
    camera.position.set(Math.sin(angle) * pose.distance, pose.height - pointer.easedY * 0.5, Math.cos(angle) * pose.distance);
    camera.position.sub(target).multiplyScalar(back).add(target);
    camera.lookAt(target);
    camera.setViewOffset(width, height, view.split ? -width * 0.23 : 0, 0, width, height);
    sun.target.position.copy(target);
    sun.position.set(-4.3, 7.2, 5.5).applyAxisAngle(new Vector3(0, 1, 0), pose.angle - 0.24).add(target);

    // Full detail only for the island being visited, and only where it shows.
    const stop = STATIONS.findIndex(({ id }) => id === (view.blend > 0.5 ? view.next : view.stop));
    if (stop >= 0 && clearWidth * renderer.getPixelRatio() > 620) added[stop].sharpen();
    return turn.speed !== 0 || Object.keys(wanted).some((key) => Math.abs(wanted[key] - pose[key]) > 0.002);
  }

  /** Moves the sky towards the hour and weather asked for, and lights everything by it. */
  function drawSky(seconds) {
    if (!wantedLook) return false;
    look = look && !still ? ease(look, wantedLook, 1 - Math.exp(-seconds * 1.6)) : wantedLook;
    const settling = Math.abs(look.light - wantedLook.light) + Math.abs(look.cover - wantedLook.cover) + Math.abs(look.fog - wantedLook.fog) + Math.abs(look.calm - wantedLook.calm) > 0.004;
    const facing = Math.atan2(target.x - camera.position.x, target.z - camera.position.z);
    const flash = sky.update(look, camera.position, facing, seconds, idleMotion);
    sideways.set(-Math.cos(facing), 0, Math.sin(facing)); // To the right in the picture
    islands.setWeather(look, seconds, idleMotion);
    [...life.objects, ...fall.objects].forEach((object) => { object.visible = !calm; });
    if (!calm) {
      life.update(look, idleMotion ? seconds : 0, height * renderer.getPixelRatio());
      fall.update(look, target, idleMotion ? seconds : 0, height * renderer.getPixelRatio(), sideways);
    }

    tint.setRGB(...look.tint, SRGBColorSpace).multiplyScalar(1 + flash * 0.8);
    islands.setTint(tint);
    sun.intensity = (look.day ? 3 : 1.9) * (1 - look.cover * 0.35) * (1 + flash);
    scene.fog.color.setRGB(...look.horizon, SRGBColorSpace).lerp(background, mix(0.55, 1, look.calm));
    scene.fog.near = mix(26, 11, look.fog);
    scene.fog.far = mix(84, 44, look.fog);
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
    calm = next.calm === 1;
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
    if (!calm && ray.ray.distanceToPoint(headset.group.position) < 1.5) return HEADSET;
    if (!ray.ray.intersectPlane(floor, hit)) return null;
    return STATIONS.find((_, i) => Math.hypot(hit.x - Math.sin(i * STEP) * RING, hit.z - Math.cos(i * STEP) * RING) < ISLAND) || null;
  }
  function setHovered(station) {
    if (station === hovered) return;
    added[STATIONS.indexOf(hovered)]?.setGlow(false);
    hovered = station;
    if (!calm) added[STATIONS.indexOf(station)]?.setGlow(true);
    canvas.style.cursor = station ? 'pointer' : '';
    onHover(station && mouse && { label: station.label, x: mouse.clientX, y: mouse.clientY });
    request();
  }
  const handlers = {
    pointerdown(event) {
      turn.moved = 0;
      if (event.button || calm) return;
      turn.from = event.clientX;
      turn.at = performance.now();
      turn.moved = 0;
      turn.speed = 0;
    },
    pointermove(event) {
      if (turn.from !== null) {
        const step = (turn.from - event.clientX) * (event.pointerType === 'touch' ? 0.005 : 0.0035);
        const now = performance.now();
        turn.moved += Math.abs(event.clientX - turn.from);
        turn.from = event.clientX;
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
    pointerup() {
      if (performance.now() - turn.at > 120) turn.speed = 0; // Held still before letting go
      turn.speed = Math.max(-2, Math.min(2, still ? 0 : turn.speed));
      turn.from = null;
      canvas.style.cursor = hovered ? 'pointer' : '';
      request();
    },
    pointercancel() {
      turn.from = null;
    },
    pointerleave() {
      mouse = null;
      setHovered(null);
      request();
    },
    click(event) {
      if (turn.moved > DRAG_PIXELS) return;
      const station = islandAt(event);
      if (station === HEADSET) spin = 9;
      else if (station) onPick(station.id);
      else if (!calm) life.scare();
    },
  };
  Object.entries(handlers).forEach(([name, handler]) => canvas.addEventListener(name, handler));
  window.addEventListener('scroll', request, { passive: true });
  document.addEventListener('visibilitychange', request);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    setTheme,
    setLook,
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
