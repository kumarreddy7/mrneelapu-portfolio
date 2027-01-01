// Draws the game. The rest of the page uses only what createRenderer returns,
// so the look can change without touching the game code:
//   draw(scene, now), resize(), dispose(), toGround(x, y), directions
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { wrapAngle } from './protocol.js';
import { HALF_DEPTH, HALF_WIDTH, MAX_HEALTH } from './rules.js';
import { BARREL_HEIGHT, createModels } from './models.js';

const PITCH = (62 * Math.PI) / 180;
const FIELD_OF_VIEW = 26;
const MOST_PIXELS = 2;
const LEAST_PIXELS = 0.75;
const BEAM_MS = 240;
const FLASH_MS = 220;
const MOST_BEAMS = 16;
const SPARKS = 90;
const LABEL_PIXELS = 24;
const WHITE = new THREE.Color('#ffffff');

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export function createRenderer(container) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.shadowMap.enabled = true;
  gl.domElement.setAttribute('aria-hidden', 'true');
  container.append(gl.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 200);
  const room = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(gl);
  const environment = generator.fromScene(room, 0.03);
  generator.dispose();
  room.dispose();
  scene.environment = environment.texture;

  const sun = new THREE.DirectionalLight('#fff3e0', 3);
  sun.position.set(-9, 17, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, near: 4, far: 42 });
  scene.add(sun);
  const impactLight = new THREE.PointLight('#ffffff', 0, 5, 1.6);
  scene.add(impactLight);

  const models = createModels();
  scene.add(models.createArena());
  const marker = models.createOwnMarker();
  const serverMarker = models.createServerMarker();
  scene.add(marker.group, serverMarker.group);

  const directions = { right: { x: 1, z: 0 }, up: { x: 0, z: -1 } };
  const fighters = new Map();
  let theme = null;
  let last = 0;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, MOST_PIXELS);
  let unitsPerPixel = 0.03;

  const beams = Array.from({ length: MOST_BEAMS }, () => {
    const beam = { ...models.createBeam(), started: -Infinity };
    beam.group.visible = false;
    beam.flash.visible = false;
    scene.add(beam.group, beam.flash);
    return beam;
  });
  let nextBeam = 0;

  const sparks = {
    speeds: new Float32Array(SPARKS * 3),
    lives: new Float32Array(SPARKS),
    next: 0,
    points: new THREE.Points(
      new THREE.BufferGeometry()
        .setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3).fill(-50), 3)),
      new THREE.PointsMaterial({ color: '#ffc98a', size: 0.07, transparent: true, depthWrite: false, toneMapped: false }),
    ),
  };
  sparks.points.frustumCulled = false;
  scene.add(sparks.points);

  // Puts the camera as close as it can be with the whole arena in view. In a
  // tall window the arena is turned so that its long side runs up the screen.
  function frame() {
    const turned = camera.aspect < 1;
    const up = turned ? { x: 1, z: 0 } : { x: 0, z: -1 };
    directions.up = up;
    directions.right = turned ? { x: 0, z: 1 } : { x: 1, z: 0 };
    const corners = [];
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        for (const y of [0, 0.9]) corners.push(new THREE.Vector3(x * (HALF_WIDTH + 0.45), y, z * (HALF_DEPTH + 0.45)));
      }
    }
    let shift = 0;
    const place = (distance) => {
      camera.position.set(up.x * (shift - Math.cos(PITCH) * distance), Math.sin(PITCH) * distance, up.z * (shift - Math.cos(PITCH) * distance));
      camera.lookAt(up.x * shift, 0, up.z * shift);
      camera.updateMatrixWorld();
      const seen = corners.map((corner) => corner.clone().project(camera));
      const xs = seen.map(({ x }) => Math.abs(x));
      const ys = seen.map(({ y }) => y);
      return { across: Math.max(...xs), top: Math.max(...ys), bottom: Math.min(...ys) };
    };
    let near = 10;
    let far = 150;
    for (let i = 0; i < 24; i++) {
      const distance = (near + far) / 2;
      let seen = place(distance);
      for (let k = 0; k < 4; k++) {
        shift += ((seen.top + seen.bottom) / 2) * distance * Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
        seen = place(distance);
      }
      if (Math.max(seen.across, seen.top, -seen.bottom) > 0.985) near = distance;
      else far = distance;
    }
    place(far);
    unitsPerPixel = (2 * far * Math.tan((FIELD_OF_VIEW * Math.PI) / 360)) / container.clientHeight;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    gl.setPixelRatio(pixelRatio);
    gl.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    frame();
    fighters.forEach((fighter) => { fighter.labelKey = ''; });
  }

  // Lowers the resolution if the device cannot keep up, unless that does not help.
  const pace = { frames: 0, total: 0, before: 0, settled: false };
  function watchPace(passed) {
    if (pace.settled || passed > 250) return;
    pace.frames += 1;
    pace.total += passed;
    if (pace.frames < 60) return;
    const average = pace.total / pace.frames;
    pace.frames = 0;
    pace.total = 0;
    if (pace.before && average > pace.before * 0.9) {
      pixelRatio /= 0.75;
      pace.settled = true;
    } else if (average > 24 && pixelRatio * 0.75 >= LEAST_PIXELS) {
      pace.before = average;
      pixelRatio *= 0.75;
    } else {
      pace.settled = average <= 24 && !pace.before;
      pace.before = 0;
      return;
    }
    resize();
  }

  function applyTheme(next) {
    theme = next;
    scene.background = new THREE.Color(next.background);
    gl.toneMappingExposure = next.light ? 1.1 : 0.95;
    scene.environmentIntensity = next.light ? 0.55 : 0.28;
    sun.intensity = next.light ? 3.4 : 1.9;
    sun.color.set(next.light ? '#fff3e0' : '#dfe8f5');
    for (const material of marker.materials) material.color.set(next.accent);
    for (const material of serverMarker.materials) material.color.set(next.text);
    fighters.forEach((fighter) => { fighter.labelKey = ''; });
  }

  function createLabel() {
    const canvas = document.createElement('canvas');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false, toneMapped: false }));
    sprite.renderOrder = 10;
    return sprite;
  }

  // Name and health, drawn at the size it will have on screen so that it stays sharp.
  function drawLabel(fighter, player, own) {
    const name = own ? 'You' : String(player.id);
    const key = `${name} ${player.health}`;
    if (fighter.labelKey === key) return;
    fighter.labelKey = key;
    const scale = 3;
    const height = LABEL_PIXELS;
    const { map } = fighter.label.material;
    const { image: canvas } = map;
    const context = canvas.getContext('2d');
    const font = `700 ${15 * scale}px ${theme.font}`;
    context.font = font;
    const nameWidth = Math.ceil(context.measureText(name).width / scale);
    const width = nameWidth + 20 + MAX_HEALTH * 8;
    map.dispose(); // The size changes, so the old copy on the GPU cannot be reused.
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.scale(scale, scale);
    context.fillStyle = own ? theme.accent : theme.panel;
    context.beginPath();
    context.moveTo(6, 0);
    context.arcTo(width, 0, width, height, 6);
    context.arcTo(width, height, 0, height, 6);
    context.arcTo(0, height, 0, 0, 6);
    context.arcTo(0, 0, width, 0, 6);
    context.fill();
    const ink = own ? theme.onAccent : theme.text;
    context.fillStyle = ink;
    context.strokeStyle = ink;
    context.lineWidth = 1.25;
    context.font = `700 15px ${theme.font}`;
    context.textBaseline = 'middle';
    context.fillText(name, 7, height / 2 + 1);
    for (let i = 0; i < MAX_HEALTH; i++) {
      const x = nameWidth + 13 + i * 8;
      if (i < player.health) context.fillRect(x, 6, 5, 12);
      else context.strokeRect(x + 0.6, 6.6, 3.8, 10.8);
    }
    map.needsUpdate = true;
    const size = Math.max(unitsPerPixel, 0.02);
    fighter.label.scale.set(width * size, height * size, 1);
  }

  function getFighter(player, own) {
    let fighter = fighters.get(player.id);
    if (fighter && fighter.own !== own) {
      removeFighter(player.id);
      fighter = null;
    }
    if (!fighter) {
      fighter = { ...models.createFighter(player.id, own), own, label: createLabel(), labelKey: '', x: player.x, z: player.z, heading: player.aim, flashed: -Infinity, down: player.alive ? 0 : 1 };
      fighter.root.add(fighter.label);
      fighters.set(player.id, fighter);
      scene.add(fighter.root);
    }
    return fighter;
  }

  function removeFighter(id) {
    const fighter = fighters.get(id);
    fighter.label.material.map.dispose();
    fighter.label.material.dispose();
    fighter.dispose();
    scene.remove(fighter.root);
    fighters.delete(id);
  }

  function drawFighter(player, own, aim, now, dt) {
    const fighter = getFighter(player, own);
    const dx = player.x - fighter.x;
    const dz = player.z - fighter.z;
    const moved = Math.hypot(dx, dz);
    fighter.x = player.x;
    fighter.z = player.z;
    fighter.root.position.set(player.x, 0, player.z);
    if (moved > 1) {
      fighter.heading = aim;
    } else if (moved > 0.004 && dt > 0) {
      // Wheels drive both ways, so turn by the smaller angle.
      let turn = wrapAngle(Math.atan2(dz, dx) - fighter.heading);
      if (Math.abs(turn) > Math.PI / 2) turn = wrapAngle(turn + Math.PI);
      fighter.heading += turn * ease(11, dt);
    }
    fighter.base.rotation.y = -fighter.heading;
    fighter.turret.rotation.y = -aim;

    fighter.down = player.alive ? 0 : Math.min(1, fighter.down + dt * 1.6);
    fighter.body.rotation.set(0.16 * Math.min(1, fighter.down * 4), 0, 0);
    fighter.body.position.y = player.alive ? 0 : -1.1 * Math.max(0, fighter.down - 0.5) * 2;
    fighter.root.visible = fighter.down < 1;
    fighter.contact.visible = player.alive;
    fighter.light.emissiveIntensity = player.alive ? 1.6 : 0;
    fighter.shield.visible = player.alive && player.shield;
    fighter.label.visible = player.alive;
    fighter.label.position.set(directions.up.x * 1.25, 0.9, directions.up.z * 1.25);
    fighter.paint.emissiveIntensity = Math.max(0, 1 - (now - fighter.flashed) / FLASH_MS) * 0.9;
    fighter.light.emissive.set(own ? theme.accent : '#dfe9ee');
    drawLabel(fighter, player, own);
  }

  function startBeam({ from, to, hit }, own, now, calm) {
    const beam = beams[nextBeam];
    nextBeam = (nextBeam + 1) % MOST_BEAMS;
    const angle = Math.atan2(to.z - from.z, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const start = Math.min(0.6, length);
    beam.group.position.set(from.x + Math.cos(angle) * start, BARREL_HEIGHT, from.z + Math.sin(angle) * start);
    beam.group.rotation.y = -angle;
    beam.group.scale.x = Math.max(0.01, length - start);
    beam.flash.position.set(to.x, BARREL_HEIGHT, to.z);
    const colour = own ? theme.accent : '#8fd0ff';
    beam.core.material.color.set(colour).lerp(WHITE, 0.65);
    beam.glow.material.color.set(colour);
    beam.flash.material.color.set(colour);
    beam.started = now;
    const target = fighters.get(hit);
    if (target) target.flashed = now;
    impactLight.position.set(to.x - Math.cos(angle) * 0.3, 0.8, to.z - Math.sin(angle) * 0.3);
    impactLight.color.set(colour);
    impactLight.userData.started = now;
    if (!calm) throwSparks(to, angle, 8);
  }

  function throwSparks({ x, z }, angle, count) {
    const places = sparks.points.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      const k = sparks.next;
      sparks.next = (k + 1) % SPARKS;
      const direction = angle + Math.PI + (Math.random() - 0.5) * 2.4;
      const speed = 1 + Math.random() * 3;
      places.setXYZ(k, x, BARREL_HEIGHT, z);
      sparks.speeds.set([Math.cos(direction) * speed, 1 + Math.random() * 2.5, Math.sin(direction) * speed], k * 3);
      sparks.lives[k] = 0.25 + Math.random() * 0.3;
    }
  }

  function updateEffects(now, dt) {
    for (const beam of beams) {
      const left = 1 - (now - beam.started) / BEAM_MS;
      beam.group.visible = left > 0;
      beam.flash.visible = left > 0;
      if (left <= 0) continue;
      beam.core.material.opacity = left;
      beam.glow.material.opacity = left * left * beam.glow.userData.opacity;
      beam.flash.material.opacity = left;
      beam.flash.scale.setScalar(0.5 + (1 - left) * 0.5);
    }
    impactLight.intensity = 9 * Math.max(0, 1 - (now - (impactLight.userData.started ?? -Infinity)) / BEAM_MS);
    const places = sparks.points.geometry.attributes.position;
    for (let k = 0; k < SPARKS; k++) {
      if (sparks.lives[k] <= 0) continue;
      sparks.lives[k] -= dt;
      if (sparks.lives[k] <= 0) {
        places.setY(k, -50);
        continue;
      }
      sparks.speeds[k * 3 + 1] -= 11 * dt;
      places.setXYZ(k, places.getX(k) + sparks.speeds[k * 3] * dt, Math.max(0.03, places.getY(k) + sparks.speeds[k * 3 + 1] * dt), places.getZ(k) + sparks.speeds[k * 3 + 2] * dt);
    }
    places.needsUpdate = true;
  }

  // scene: { view, aim, theme, calm, showServer }. view comes from Netcode.frame.
  function draw({ view, aim, theme: nextTheme, calm, showServer }, now) {
    const passed = last ? now - last : 0;
    const dt = Math.min(0.1, passed / 1000);
    last = now;
    watchPace(passed);
    if (nextTheme !== theme) applyTheme(nextTheme);

    marker.group.visible = Boolean(view?.me.alive);
    serverMarker.group.visible = Boolean(view?.me.alive && showServer);
    if (view) {
      const present = new Set([view.id, ...view.others.map(({ id }) => id)]);
      for (const id of fighters.keys()) if (!present.has(id)) removeFighter(id);
      drawFighter(view.me, true, aim, now, dt);
      for (const player of view.others) drawFighter(player, false, player.aim, now, dt);
      marker.group.position.x = view.me.x;
      marker.group.position.z = view.me.z;
      marker.aim.rotation.y = -aim;
      serverMarker.group.position.x = view.server.x;
      serverMarker.group.position.z = view.server.z;
      for (const event of view.events) {
        if (event.type === 'beam') startBeam(event, event.shooter === view.id, now, calm);
        if (event.type === 'hit') {
          const target = fighters.get(event.hit);
          if (target) target.flashed = now;
          if (!calm) throwSparks(event.to, Math.atan2(event.to.z - event.from.z, event.to.x - event.from.x), event.killed ? 30 : 12);
        }
      }
    }
    updateEffects(now, dt);
    gl.render(scene, camera);
  }

  // The point on the arena, at barrel height, under a point of the canvas.
  const pointer = new THREE.Vector3();
  function toGround(x, y) {
    pointer.set((x / container.clientWidth) * 2 - 1, 1 - (y / container.clientHeight) * 2, 0.5).unproject(camera).sub(camera.position);
    const distance = (BARREL_HEIGHT - camera.position.y) / pointer.y;
    return { x: camera.position.x + pointer.x * distance, z: camera.position.z + pointer.z * distance };
  }

  function dispose() {
    [...fighters.keys()].forEach(removeFighter);
    scene.traverse((object) => {
      object.geometry?.dispose();
      for (const material of [object.material ?? []].flat()) {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
    });
    environment.dispose();
    gl.dispose();
    gl.domElement.remove();
  }

  resize();
  return { draw, resize, dispose, toGround, directions };
}
