import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, Matrix4, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera,
  PointLight, Raycaster, Plane, Scene, Vector2, Vector3, WebGLRenderer, PCFShadowMap,
} from 'three';
import { createBuilder } from './builder';
import { headset, MOVING, STATIONS } from './stations';

const RING = 9;
const ISLAND = 2.75;
const STEP = (Math.PI * 2) / STATIONS.length;
const QUALITY = [1.75, 1.25, 1, 0.75];

const LIGHTING = {
  light: { sky: '#ffffff', ground: '#6fb0ac', ambient: 2.0, sun: '#fff3d6', sunPower: 2.5, lamp: 0 },
  dark: { sky: '#7fb9d6', ground: '#123236', ambient: 0.95, sun: '#9fd0ff', sunPower: 0.9, lamp: 38 },
};

/** Where the camera is for each stop: angle around the world, distance from its centre, height, and where it looks. */
function poses() {
  const stops = { start: { angle: -0.55, distance: 20.5, height: 10.5, lookAt: 0, lookHeight: -0.3 } };
  STATIONS.forEach(({ id }, i) => {
    stops[id] = { angle: i * STEP + 0.3, islandAngle: i * STEP, distance: RING + 8.2, height: 5, lookAt: RING, lookHeight: 1.05 };
  });
  // The mast is taller than the other models
  Object.assign(stops.contact, { distance: RING + 10, height: 5.6, lookHeight: 1.6 });
  stops.skills = { angle: (STATIONS.length - 1.5) * STEP, distance: 23, height: 15, lookAt: 0, lookHeight: -0.8 };
  return stops;
}

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const islandMatrix = (i) => new Matrix4().makeRotationY(i * STEP).multiply(new Matrix4().makeTranslation(0, 0, RING));

/**
 * Draws the world into `canvas`.
 * getView() returns { stop, next, blend, split } for the current scroll position.
 */
export function createWorld(canvas, { getView, onHover, onPick, still }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.5, 90);
  const solid = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const glow = new MeshBasicMaterial({ vertexColors: true });
  const stops = poses();

  const hemisphere = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.position.set(-11, 20, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  sun.shadow.normalBias = 0.05;
  // A warm lamp that travels with the camera at night
  const lamp = new PointLight('#ffd9a0', 0, 16, 1.6);
  scene.add(hemisphere, sun, lamp);

  // Everything that never moves, merged into two meshes
  const ground = createBuilder();
  STATIONS.forEach(({ top, model }, i) => {
    ground.at(islandMatrix(i));
    ground.cylinder(ISLAND, ISLAND - 0.15, 0.3, top, [0, -0.15, 0], { sides: 40 });
    ground.cylinder(ISLAND - 0.15, ISLAND - 0.7, 0.7, 'rock', [0, -0.65, 0], { sides: 11 });
    ground.cone(ISLAND - 0.72, 1.7 + (i % 3) * 0.45, 'rock', [0, -1.85 - (i % 3) * 0.22, 0], { rotate: [Math.PI, i, 0], sides: 9 });
    model(ground);
    // Bridge to the next island
    ground.at(new Matrix4().makeRotationY((i + 0.5) * STEP).multiply(new Matrix4().makeTranslation(0, 0, RING * Math.cos(STEP / 2))));
    for (let plank = -3; plank <= 3; plank += 1) ground.box(0.24, 0.08, 0.8, 'paper', [plank * 0.3, -0.06, 0]);
    [-0.4, 0.4].forEach((side) => {
      ground.box(1.8, 0.06, 0.06, 'coral', [0, 0.3, side]);
      [-0.85, 0, 0.85].forEach((x) => ground.box(0.06, 0.34, 0.06, 'coral', [x, 0.13, side]));
    });
  });
  ground.at(new Matrix4());
  ground.cylinder(2.2, 1.9, 0.5, 'teal', [0, -0.25, 0], { sides: 32 });
  ground.cone(1.9, 2.2, 'rock', [0, -1.6, 0], { rotate: [Math.PI, 0, 0], sides: 9 });
  ground.cylinder(1.3, 1.5, 0.25, 'coral', [0, 0.12, 0], { sides: 32 });
  ground.build(solid, glow).forEach((mesh) => {
    mesh.castShadow = mesh.material === solid;
    mesh.receiveShadow = mesh.material === solid;
    scene.add(mesh);
  });

  // Parts that move
  const moving = [];
  function addMoving(parent, { position, model, update }) {
    const object = new Group();
    object.position.set(...position);
    const parts = createBuilder();
    model(parts);
    object.add(...parts.build(solid, glow));
    parent.add(object);
    moving.push({ object, update });
  }
  STATIONS.forEach(({ id }, i) => {
    const island = new Group();
    island.applyMatrix4(islandMatrix(i));
    (MOVING[id] || []).forEach((part) => addMoving(island, part));
    scene.add(island);
  });
  addMoving(scene, {
    position: [0, 3.1, 0],
    model: headset,
    update: (object, time) => {
      object.position.y = 3.1 + Math.sin(time * 0.9) * 0.16;
      object.rotation.y = time * 0.25 - 0.5;
    },
  });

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
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  const target = new Vector3();

  function wantedPose() {
    const { stop, next, blend } = getView();
    const a = stops[stop] || stops.start;
    const b = stops[next] || a;
    const t = smooth(blend);
    const look = (p) => {
      const angle = p.islandAngle ?? p.angle;
      return [Math.sin(angle) * p.lookAt, p.lookHeight, Math.cos(angle) * p.lookAt];
    };
    const from = look(a);
    const to = look(b);
    return {
      angle: mix(a.angle, b.angle, t),
      distance: mix(a.distance, b.distance, t) + Math.sin(t * Math.PI) * 2.2,
      height: mix(a.height, b.height, t) + Math.sin(t * Math.PI) * 1.2,
      x: mix(from[0], to[0], t),
      y: mix(from[1], to[1], t),
      z: mix(from[2], to[2], t),
    };
  }

  function placeCamera(seconds) {
    const wanted = wantedPose();
    if (!pose || still) {
      pose = wanted;
    } else {
      const ease = 1 - Math.exp(-seconds * 4.5);
      Object.keys(wanted).forEach((key) => { pose[key] = mix(pose[key], wanted[key], ease); });
    }
    pointer.easedX = mix(pointer.easedX, pointer.x, 1 - Math.exp(-seconds * 3));
    pointer.easedY = mix(pointer.easedY, pointer.y, 1 - Math.exp(-seconds * 3));

    // The part of the picture not covered by text decides how far back to stand.
    const { split } = getView();
    const clearWidth = split ? width * 0.52 : width;
    const back = Math.min(1.75, Math.max(1, 1.22 / (clearWidth / height)));
    target.set(pose.x, pose.y, pose.z);
    const angle = pose.angle + pointer.easedX * 0.09;
    camera.position.set(Math.sin(angle) * pose.distance, pose.height - pointer.easedY * 0.7, Math.cos(angle) * pose.distance);
    camera.position.sub(target).multiplyScalar(back).add(target);
    camera.lookAt(target);
    camera.setViewOffset(width, height, split ? -width * 0.23 : 0, 0, width, height);
    lamp.position.set(pose.x * 1.12, pose.y + 3.4, pose.z * 1.12);
    return Object.keys(wanted).some((key) => Math.abs(wanted[key] - pose[key]) > 0.002);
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
    if (idleMotion || !previous) moving.forEach(({ object, update }) => update(object, now / 1000));
    renderer.render(scene, camera);
    previous = now;
    if (document.hidden) {
      previous = 0;
    } else if (idleMotion || travelling) {
      request();
    } else {
      previous = 1;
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
    const setting = LIGHTING[theme];
    const background = new Color(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
    scene.background = background;
    scene.fog = new Fog(background, 24, 62);
    hemisphere.color.set(setting.sky);
    hemisphere.groundColor.set(setting.ground);
    hemisphere.intensity = setting.ambient;
    sun.color.set(setting.sun);
    sun.intensity = setting.sunPower;
    lamp.intensity = setting.lamp;
    renderer.shadowMap.needsUpdate = true;
    request();
  }

  // Islands can be picked by pointing at them
  const ray = new Raycaster();
  const floor = new Plane(new Vector3(0, 1, 0), -0.4);
  const hit = new Vector3();
  function islandAt(event) {
    const box = canvas.getBoundingClientRect();
    const point = new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(point, camera);
    if (!ray.ray.intersectPlane(floor, hit)) return null;
    return STATIONS.find((_, i) => Math.hypot(hit.x - Math.sin(i * STEP) * RING, hit.z - Math.cos(i * STEP) * RING) < ISLAND) || null;
  }
  const handlers = {
    pointermove(event) {
      if (event.pointerType === 'touch') return;
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
      const station = islandAt(event);
      if (station !== hovered) {
        hovered = station;
        canvas.style.cursor = station ? 'pointer' : '';
      }
      onHover(station && { label: station.label, x: event.clientX, y: event.clientY });
      if (!still) request();
    },
    pointerleave() {
      hovered = null;
      onHover(null);
    },
    click(event) {
      const station = islandAt(event);
      if (station) onPick(station.id);
    },
  };
  Object.entries(handlers).forEach(([name, handler]) => canvas.addEventListener(name, handler));
  window.addEventListener('scroll', request, { passive: true });
  document.addEventListener('visibilitychange', request);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  // The sun never moves, so its shadows are drawn once per theme.
  renderer.shadowMap.autoUpdate = false;
  resize();

  return {
    setTheme,
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', request);
      document.removeEventListener('visibilitychange', request);
      Object.entries(handlers).forEach(([name, handler]) => canvas.removeEventListener(name, handler));
      scene.traverse((object) => object.geometry?.dispose());
      solid.dispose();
      glow.dispose();
      renderer.dispose();
    },
  };
}
