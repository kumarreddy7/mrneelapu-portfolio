import { Color, DirectionalLight, Euler, Fog, Group, HemisphereLight, Mesh, NeutralToneMapping, Object3D, PCFShadowMap, PMREMGenerator, Quaternion, RingGeometry, SphereGeometry, Vector3 } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { facing } from '../visionary/interaction';
import { createStage } from '../visionary/stage';
import { createPanels } from './panels';
import { STEPS } from './procedure';
import { createArrow, createBench, createCable, createElbow, createHall, createMaterials, createPlug, createSwitch, createTools, SEAT, TOOLS, TRAY } from './workshop';

const at = Object.fromEntries(STEPS.map((step, i) => [step.id, i]));
const turned = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z));
const PLACE = new Vector3(0, 0.86, -0.98);

/**
 * Steps where a tool turns about the plug: start of the handle, and how far it has to go. Short enough
 * that a pointing hand reaches the end without a stretched arm.
 */
const TURNS = {
  'loosen-lead': { y: 0.076, handle: 0.076, from: -1.85, sweep: 0.85 },
  'break-loose': { y: -0.006, handle: 0.125, from: -1.85, sweep: 0.85 },
  torque: { y: -0.006, handle: 0.125, from: -0.6, sweep: -0.8 },
};
const LIFTED = 0.06; // How far the lead and the plug go up and down
const LEFT = new Set(['loosen-lead', 'break-loose']);

/** The workshop in `canvas`: bench, cylinder, tools and the rules of each step. */
export function createRoom(canvas, { repair, ask, onChange, still }) {
  const materials = createMaterials();
  const bench = new Group(); // Stands on the floor and can be moved in the visitor's own room
  bench.position.copy(PLACE);
  const plug = createPlug(materials, true);
  const fresh = createPlug(materials, false);
  const elbow = createElbow(materials);
  const cable = createCable(materials);
  const tools = createTools(materials);
  const magneto = createSwitch(materials);
  const arrow = createArrow(materials);
  const hall = createHall();

  const spot = new Vector3();
  const way = new Vector3();
  const other = new Vector3();
  let parts = [];
  let time = 0;
  let sound = null;

  const stage = createStage(canvas, {
    fov: 50,
    across: 54,
    pitch: -0.43,
    eyes: 1.56,
    things: () => [...panels.all.filter((panel) => panel.group.visible), ...parts.filter((part) => part.usable())],
    before(seconds) {
      time += seconds;
    },
    after(seconds) {
      parts.forEach((part) => part.update(seconds));
      cable.update(bench.worldToLocal(elbow.group.localToWorld(spot.copy(elbow.exit))).clone());
      showHints();
      panels.all.forEach((panel) => {
        panel.group.visible = panelShown(panel);
        if (panel.group.visible) panel.paint();
      });
    },
    entering(ownRoom) {
      hall.group.visible = !ownRoom;
      if (ownRoom) scene.background = null;
    },
    entered: () => placePanels(),
    left() {
      hall.group.visible = true;
      scene.background = backdrop;
      bench.position.copy(PLACE);
      bench.quaternion.identity();
      placePanels();
      onChange();
    },
  });
  const { renderer, scene, head } = stage;
  const backdrop = new Color('#20282e');
  const panels = createPanels({ repair, ask, choose, help, restart });
  // On a screen the page shows the steps. Webcam hands cannot press its buttons, so choices also hang in the room.
  const panelShown = (panel) => stage.presenting || (stage.handsOn && panel.id === 'guide' && Boolean(repair.current?.choices || repair.done));
  scene.background = backdrop;
  scene.fog = new Fog(backdrop, 2.6, 7.5);
  if (canvas.clientWidth > 900) { // Beside the text card
    stage.view.yaw = 0.14;
    stage.view.wantedYaw = 0.14;
  }
  scene.add(hall.group, bench, ...panels.all.map((panel) => panel.group));
  bench.add(createBench(materials), cable.mesh, magneto.group);
  magneto.group.position.set(0.46, 0, -0.14);
  magneto.group.rotation.y = -0.35;

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  const maker = new PMREMGenerator(renderer);
  const reflections = maker.fromScene(new RoomEnvironment(), 0.03);
  maker.dispose();
  scene.environment = reflections.texture;
  const lamp = new DirectionalLight('#fff1dd', 2.4);
  lamp.position.set(-1.1, 3.2, 0.9);
  lamp.target.position.set(0, 0.9, -0.95);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, near: 1, far: 5 });
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.004;
  lamp.shadow.radius = 5;
  const sky = new HemisphereLight('#dce9f5', '#5c5247', 0.5);
  scene.add(lamp, lamp.target, sky);

  // Hints: a ring round the part to take, and one where it goes
  const ring = () => {
    const mesh = new Mesh(new RingGeometry(0.86, 1, 48), materials.mark);
    mesh.raycast = () => {};
    mesh.renderOrder = 8;
    scene.add(mesh);
    return mesh;
  };
  const from = ring();
  const to = ring();
  arrow.group.rotation.x = 0.55; // Towards the viewer, or it would be a thin line
  bench.add(arrow.group);

  // ------------------------------------------------------------------ parts

  const step = () => repair.current?.id ?? 'done';
  const after = (id) => repair.state.step > at[id];
  const isNow = (...ids) => ids.includes(step());
  const inWorld = (local) => bench.localToWorld(local.clone());

  /** How far a part is from a goal as the viewer sees it. The depth of a pointing ray is hard to judge. */
  function apart(place, goal) {
    way.copy(goal).sub(head);
    const depth = way.length();
    other.copy(place).sub(head);
    if (other.distanceTo(way) > 0.75) return Infinity;
    way.divideScalar(depth);
    return other.addScaledVector(way, -other.dot(way)).length();
  }

  function moved() {
    onChange();
    panels.redraw();
  }
  /** Tells the page about progress, but not on every frame. */
  let told = 0;
  function progressed() {
    if (Math.abs(repair.state.progress - told) < 0.02) return;
    told = repair.state.progress;
    moved();
  }
  function finish(done) {
    if (done) {
      tick(520);
      parts.forEach((part) => { part.mounted = false; part.angle = null; part.rolled = 0; });
    }
    moved();
  }
  function choose(id) {
    finish(repair.choose(id));
  }
  function help() {
    repair.help();
    finish(true);
  }
  function restart() {
    repair.restart();
    finish(true);
  }

  /** A short click, such as that of a torque wrench. */
  function tick(pitch = 1900) {
    try {
      sound ??= new AudioContext();
      const wave = sound.createOscillator();
      const loud = sound.createGain();
      wave.type = 'triangle';
      wave.frequency.value = pitch;
      loud.gain.setValueAtTime(0.16, sound.currentTime);
      loud.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + 0.06);
      wave.connect(loud).connect(sound.destination);
      wave.start();
      wave.stop(sound.currentTime + 0.07);
    } catch {
      // No sound on this device
    }
  }

  /**
   * Something that can be taken. `home()` says where it rests in this step: { at, turn, size } on the
   * bench. `goal()` is where it is wanted. `act` runs while it is held.
   */
  function addPart(id, object, { home, goal = () => null, wanted = () => false, act = () => {}, drop = () => {}, shown = () => true, mount = null, zones = [] }) {
    const group = new Group();
    const body = new Group(); // Moves towards the goal in depth, without disturbing the hand
    body.add(object);
    group.add(body);
    scene.add(group);
    const meshes = [];
    object.traverse((child) => { if (child.isMesh) meshes.push(child); });
    // Thin things are hard to hit, above all with a finger or a hand, so they can be taken from a little beside too
    zones.forEach(([x, y, z, radius]) => {
      const zone = new Mesh(new SphereGeometry(radius, 12, 8).translate(x, y, z));
      zone.visible = false;
      object.add(zone);
      meshes.push(zone);
    });
    const grip = new Object3D();
    scene.add(grip);
    const part = {
      id,
      object,
      meshes,
      faces: false,
      held: false,
      mounted: false,
      angle: null,
      rolled: 0,
      falling: null,
      speed: { x: 0, y: 0, z: 0 },
      // On the plug the hand moves the handle, and the handle turns the tool
      get group() { return part.mounted ? grip : group; },
      place: group,
      usable: () => shown() && wanted() && !part.falling,
      at: () => ({ grab: true }),
      setHover(on) { body.scale.setScalar(on && !part.held ? 1.05 : 1); },
      setLit() {},
      onGrab() {
        part.held = true;
        part.before = null;
      },
      onDrop() {
        part.held = false;
        part.speed = { x: 0, y: 0, z: 0 };
        drop(part);
      },
      goal,
      update(seconds) {
        group.visible = shown();
        if (!group.visible) return;
        if (part.held && !wanted()) part.held = false; // The step ended in the hand
        body.position.set(0, 0, 0);
        if (part.falling) {
          fall(part, seconds);
          return;
        }
        if (part.mounted) {
          mount(part, seconds);
          return;
        }
        if (part.held) {
          act(part, seconds);
          const aim = part.mounted ? null : goal();
          if (aim) {
            const near = Math.max(0, 1 - apart(group.position, aim) / 0.14);
            way.copy(group.position).sub(head);
            const depth = way.length();
            way.multiplyScalar(((aim.distanceTo(head) - depth) / depth) * near);
            body.position.copy(way.applyQuaternion(group.quaternion.clone().invert())).divideScalar(group.scale.x);
          }
          return;
        }
        const rest = home();
        const share = part.ready ? 1 - Math.exp(-7 * seconds) : 1;
        part.ready = true;
        group.position.lerp(inWorld(rest.at), share);
        group.quaternion.slerp(bench.quaternion.clone().multiply(rest.turn ?? turned(0, 0, 0)), share);
        group.scale.lerp(way.setScalar(rest.size ?? 1), share);
      },
      grip,
    };
    parts.push(part);
    return part;
  }

  function fall(part, seconds) {
    const drop = part.falling;
    drop.speed += 9.8 * seconds;
    part.place.position.y = Math.max(drop.floor, part.place.position.y - drop.speed * seconds);
    part.place.rotation.z += seconds * 3 * (part.place.position.y > drop.floor ? 1 : 0);
    drop.wait -= seconds;
    if (drop.wait > 0) return;
    part.falling = null;
  }

  /** Puts a held tool on the plug once it is close, and lets the hand turn it from there. */
  function toolOn(part) {
    const turn = TURNS[step()];
    if (!turn || apart(part.place.position, part.goal()) > 0.06) return;
    part.mounted = true;
    part.angle = turn.from;
    part.last = null;
    part.settle = 0.3;
    part.grip.position.copy(part.place.position);
    tick(900);
  }

  function turnTool(part, seconds) {
    const turn = TURNS[step()];
    if (!turn) return;
    const end = turn.from + turn.sweep;
    part.place.position.copy(inWorld(other.set(SEAT.x, SEAT.y + turn.y, SEAT.z)));
    if (part.held) {
      const local = bench.worldToLocal(spot.copy(part.grip.position)).sub(SEAT);
      const now = Math.atan2(-local.z, local.x);
      part.settle -= seconds;
      if (part.last !== null && part.settle < 0 && Math.hypot(local.x, local.z) > 0.04) {
        let change = now - part.last;
        if (change > Math.PI) change -= Math.PI * 2;
        if (change < -Math.PI) change += Math.PI * 2;
        const before = (part.angle - turn.from) / turn.sweep;
        part.angle += change;
        const share = (part.angle - turn.from) / turn.sweep;
        if (share < 0) part.angle = turn.from;
        if (share > 1.45) part.angle = turn.from + turn.sweep * 1.45;
        if (step() === 'torque' && before < 1 && share >= 1) tick();
        if (repair.move(part.id, share)) { finish(true); return; }
        progressed();
      }
      part.last = now;
    } else {
      part.last = null;
      part.grip.position.copy(inWorld(other.set(SEAT.x + Math.cos(part.angle) * 0.23, SEAT.y + turn.handle, SEAT.z - Math.sin(part.angle) * 0.23)));
      // After a wrench that went too far, back to the start
      if (repair.state.progress === 0 && step() === 'torque') part.angle += (end - turn.sweep - part.angle) * (1 - Math.exp(-5 * seconds));
    }
    part.place.quaternion.copy(bench.quaternion).multiply(turned(0, part.angle, 0));
    part.place.scale.setScalar(1);
  }

  const seat = (up = 0) => inWorld(other.set(SEAT.x, SEAT.y + up, SEAT.z));
  ['elbow-wrench', 'socket', 'torque-wrench'].forEach((id) => {
    const owner = STEPS.find((one) => one.part === id).id;
    const high = id === 'elbow-wrench' ? 0 : 0.131;
    addPart(id, tools[id], {
      zones: [[0.1, high, 0, 0.032], [0.16, high, 0, 0.032], [0.23, high, 0, 0.04]],
      home: () => ({ at: TOOLS[id], turn: id === 'elbow-wrench' ? turned(0, 0.12, 0) : turned(Math.PI / 2, 0.12, 0) }),
      goal: () => seat(TURNS[owner].y),
      wanted: () => isNow(owner),
      act: toolOn,
      mount: turnTool,
      drop(part) {
        if (part.mounted && id === 'torque-wrench') finish(repair.release(id));
      },
    });
  });

  // The lead
  const lead = addPart('lead', elbow.group, {
    zones: [[0, 0.1, 0, 0.034]],
    home() {
      if (!after('pull-lead') || repair.done) return { at: SEAT };
      if (isNow('clean-lead')) return { at: new Vector3(-0.02, 0.46, 0.2), turn: turned(0.5, 0, -0.35), size: 1.5 };
      if (isNow('connect-lead')) return { at: new Vector3(-0.1, 0.4, 0.08) };
      return { at: new Vector3(-0.13, 0.3, -0.13), turn: turned(0, 0, -0.25) };
    },
    goal: () => (isNow('connect-lead') ? seat(LIFTED) : null),
    wanted: () => isNow('pull-lead', 'connect-lead'),
    act(part) {
      if (isNow('pull-lead')) {
        // It leaves only straight up. A pull to the side is stopped and explained.
        const local = bench.worldToLocal(spot.copy(part.place.position)).sub(SEAT);
        const aside = Math.hypot(local.x, local.z);
        if (part.blocked || !repair.pull(local.y, aside)) {
          if (!part.blocked) { part.blocked = true; tick(240); moved(); }
          part.object.position.copy(seat()).sub(part.place.position);
          return;
        }
        const up = Math.min(LIFTED, Math.max(0, local.y));
        part.object.position.copy(seat(up)).sub(part.place.position).add(way.set(local.x, 0, local.z).applyQuaternion(bench.quaternion).multiplyScalar(0.12));
        if (repair.move('lead', up / LIFTED)) { part.object.position.set(0, 0, 0); finish(true); }
      } else if (apart(part.place.position, part.goal()) < 0.05) {
        part.mounted = true;
        part.grip.position.copy(part.place.position);
        part.start = null;
        part.settle = 0.3;
      }
    },
    mount(part, seconds) {
      part.settle -= seconds;
      if (part.held) {
        part.start ??= part.grip.position.y;
        if (part.settle > 0) part.start = part.grip.position.y;
        if (repair.move('lead', (part.start - part.grip.position.y) / LIFTED)) { finish(true); return; }
      } else {
        part.start = null;
        part.grip.position.copy(part.place.position);
      }
      part.place.position.copy(seat(LIFTED * (1 - Math.min(1, repair.state.progress))));
      part.place.quaternion.copy(bench.quaternion);
    },
    drop(part) {
      part.blocked = false;
      part.object.position.set(0, 0, 0);
    },
  });

  const LOOK = { at: new Vector3(0.02, 0.38, 0.34), size: 3.3 };
  const WORK = { at: new Vector3(-0.03, 0.5, 0.26), turn: turned(0, 0.25, Math.PI / 2), size: 1.7 };
  /** The firing end to the viewer, turning slowly. */
  const shownEnd = () => ({ ...LOOK, turn: turned(-2.55, 0, 0.12).multiply(turned(0, 2.9 + (still ? 0 : Math.sin(time * 0.5) * 0.7), 0)) });

  addPart('old-plug', plug.group, {
    zones: [[0, 0.04, 0, 0.034]],
    home() {
      if (!after('break-loose')) return { at: SEAT };
      if (isNow('to-tray')) return { at: new Vector3(SEAT.x, SEAT.y + 0.055, SEAT.z) };
      if (isNow('inspect')) return shownEnd();
      return { at: TRAY.old };
    },
    goal: () => (isNow('to-tray') ? inWorld(TRAY.old) : null),
    wanted: () => isNow('to-tray', 'inspect'),
    drop(part) {
      if (!isNow('to-tray')) return;
      if (apart(part.place.position, inWorld(TRAY.old)) < 0.075) {
        finish(repair.move('old-plug', 1));
        return;
      }
      const local = bench.worldToLocal(spot.copy(part.place.position));
      const onBench = Math.abs(local.x) < 0.62 && Math.abs(local.z) < 0.32;
      part.falling = { speed: 0, wait: 1.5, floor: onBench ? inWorld(other.set(0, 0.025, 0)).y : 0.025 };
      repair.drop('old-plug');
      moved();
    },
  });

  addPart('new-plug', fresh.group, {
    zones: [[0, 0.04, 0, 0.034]],
    home() {
      if (after('finger-tight')) return { at: SEAT, turn: turned(0, 1, 0) };
      if (isNow('gauge')) return shownEnd();
      if (isNow('gasket', 'lubricant')) return WORK;
      if (isNow('finger-tight')) return { at: new Vector3(-0.16, 0.47, 0.14) };
      return { at: TRAY.fresh };
    },
    goal: () => (isNow('finger-tight') ? seat(LIFTED) : null),
    wanted: () => isNow('finger-tight', 'gauge'),
    act(part) {
      if (!isNow('finger-tight') || apart(part.place.position, part.goal()) > 0.05) return;
      part.mounted = true;
      part.grip.position.copy(part.place.position);
      part.settle = 0.3;
      part.last = null;
      tick(900);
    },
    mount(part, seconds) {
      // Rolling the plug between the fingers: a move to the left on the near side closes it
      if (part.held) {
        part.settle -= seconds;
        const across = bench.worldToLocal(spot.copy(part.grip.position)).x;
        if (part.last !== null && part.settle < 0) part.rolled = Math.max(0, part.rolled + (part.last - across) / 0.28);
        part.last = across;
        if (repair.move('new-plug', part.rolled)) { finish(true); return; }
        progressed();
      } else {
        part.last = null;
        part.grip.position.copy(part.place.position);
      }
      part.place.position.copy(seat(0.046 * (1 - Math.min(1, repair.state.progress))));
      part.place.quaternion.copy(bench.quaternion).multiply(turned(0, 1 - part.rolled * 14, 0));
      part.place.scale.setScalar(1);
    },
  });

  const onPlug = (y) => fresh.group.localToWorld(new Vector3(0, y, 0));
  const lying = (id, turn) => () => ({ at: TOOLS[id], turn });
  addPart('gasket', tools.gasket, {
    zones: [[0, 0, 0, 0.032]],
    home: lying('gasket'),
    shown: () => !after('gasket'),
    goal: () => (isNow('gasket') ? onPlug(-0.03) : null),
    wanted: () => isNow('gasket'),
    act(part) {
      if (apart(part.place.position, part.goal()) < 0.045) finish(repair.move('gasket', 1));
    },
  });

  /** Movement counts only while the tool touches the right place. */
  const rub = (part, goal, close, needed) => {
    const before = part.before;
    part.before = part.place.position.clone();
    if (!before || apart(part.place.position, goal) > close) return false;
    return repair.move(part.id, repair.state.progress + before.distanceTo(part.before) / needed);
  };
  addPart('brush', tools.brush, {
    zones: [[0, 0.05, 0, 0.028], [0, 0.11, 0, 0.032], [0, 0.16, 0, 0.032]],
    home: lying('brush', turned(0, 0.3, Math.PI / 2 - 0.12)),
    goal: () => (isNow('lubricant') ? onPlug(-0.02) : null),
    wanted: () => isNow('lubricant'),
    act(part) {
      part.place.quaternion.slerp(bench.quaternion.clone().multiply(turned(0.35, 0, -0.3)), 0.15);
      const tip = part.place.position;
      if (apart(tip, onPlug(-0.056)) < 0.016) {
        if (!part.smeared) { part.smeared = true; repair.smear(); tick(240); moved(); }
      } else if (apart(tip, onPlug(-0.056)) > 0.03) {
        part.smeared = false;
        if (rub(part, onPlug(-0.019), 0.032, 0.2)) finish(true);
        else progressed();
      }
    },
  });
  addPart('cloth', tools.cloth, {
    home: lying('cloth'),
    goal: () => (isNow('clean-lead') ? elbow.sleeve.localToWorld(new Vector3(0, 0.045, 0)) : null),
    wanted: () => isNow('clean-lead'),
    act(part) {
      if (rub(part, part.goal(), 0.07, 0.3)) finish(true);
      else progressed();
    },
  });

  // The magneto switch turns with one click
  parts.push({
    id: 'switch',
    group: magneto.group,
    place: magneto.group,
    surface: magneto.key.children[0],
    meshes: [],
    faces: false,
    speed: { x: 0, y: 0, z: 0 },
    goal: () => null,
    usable: () => isNow('magneto-off'),
    at: () => ({ region: { key: 'switch', press: () => finish(repair.move('switch', 1)) } }),
    update(seconds) {
      const wanted = after('magneto-off') ? 1.05 : -1.05;
      magneto.key.rotation.z += (wanted - magneto.key.rotation.z) * (1 - Math.exp(-9 * seconds));
    },
  });
  magneto.group.traverse((child) => { if (child.isMesh) parts.at(-1).meshes.push(child); });

  // In the visitor's own room the red tray edge would be a poor handle, so the bench has its own
  const mover = new Group();
  mover.position.set(0, -0.05, 0.3);
  const knob = new Mesh(new RingGeometry(0.022, 0.036, 40), materials.mark);
  mover.add(knob);
  bench.add(mover);
  const carried = new Group();
  scene.add(carried);
  parts.push({
    id: 'bench',
    group: carried,
    place: carried,
    meshes: [knob],
    faces: false,
    held: false,
    speed: { x: 0, y: 0, z: 0 },
    goal: () => null,
    usable: () => stage.presenting,
    at: () => ({ grab: true }),
    onGrab() { this.held = true; },
    onDrop() {
      this.held = false;
      this.speed = { x: 0, y: 0, z: 0 };
      placePanels();
    },
    update() {
      mover.visible = stage.presenting;
      if (!this.held) {
        mover.getWorldPosition(carried.position);
        return;
      }
      // Over the floor only, and always turned to the viewer
      way.copy(carried.position).sub(head).setY(0);
      bench.rotation.y = Math.atan2(-way.x, -way.z);
      other.set(mover.position.x, 0, mover.position.z).applyQuaternion(bench.quaternion);
      bench.position.set(carried.position.x - other.x, PLACE.y, carried.position.z - other.z);
    },
  });

  // ------------------------------------------------------------------ hints

  function showHints() {
    fresh.gasket.visible = after('gasket');
    plug.gasket.visible = !after('to-tray');
    materials.grease.opacity = after('lubricant') ? 0.9 : isNow('lubricant') ? Math.min(0.9, repair.state.progress) : 0;
    const wanted = parts.find((part) => part.id === repair.current?.part);
    const busy = !wanted || wanted.held || wanted.mounted || wanted.falling || repair.current.choices;
    const size = (still ? 1 : 1 + Math.sin(time * 4) * 0.08);
    from.visible = !busy;
    if (from.visible) {
      if (wanted.id === 'switch') magneto.key.getWorldPosition(from.position);
      else from.position.copy(wanted.place.position);
      if (wanted.id === 'lead') from.position.y += 0.1;
      from.lookAt(head);
      from.scale.setScalar(0.05 * size);
    }
    const goal = wanted?.held && !wanted.mounted ? wanted.goal() : null;
    to.visible = Boolean(goal);
    if (goal) {
      to.position.copy(goal);
      to.lookAt(head);
      to.scale.setScalar(0.045 * size);
    }
    arrow.group.visible = Boolean(wanted?.mounted) && step() !== 'connect-lead';
    if (arrow.group.visible) {
      arrow.group.position.set(SEAT.x, SEAT.y + 0.165, SEAT.z);
      arrow.point(LEFT.has(step()));
    }
  }

  function placePanels() {
    panels.all.forEach((panel, i) => {
      panel.group.position.copy(inWorld(stage.presenting ? other.set(i ? 0.5 : -0.5, 0.78, -0.25) : other.set(0.28, 0.33, 0.16)));
      panel.group.quaternion.copy(facing(panel.group.position, head));
      panel.group.scale.setScalar(stage.presenting ? 0.8 : 0.36);
    });
  }
  placePanels();
  document.fonts?.ready.then(panels.redraw);
  stage.start();

  return {
    choose,
    help,
    restart,
    refresh: panels.redraw,
    startHands: stage.startHands,
    stopHands: stage.stopHands,
    enter: stage.enter,
    get handsSeen() { return stage.handsSeen; },
    /** Places of parts on the screen, for tests. */
    where(id) {
      const part = parts.find((one) => one.id === id);
      if (!part) return null;
      const target = id === 'switch' ? magneto.key.getWorldPosition(new Vector3()) : part.mounted ? part.grip.position.clone() : part.place.position.clone();
      const goal = part.goal();
      const flat = (point) => {
        const { x, y } = point.project(stage.camera);
        return [((x + 1) / 2) * canvas.clientWidth, ((1 - y) / 2) * canvas.clientHeight];
      };
      return { at: flat(target), goal: goal && flat(goal), mounted: Boolean(part.mounted), held: Boolean(part.held) };
    },
    setTheme(theme) {
      const light = theme === 'light';
      backdrop.set(light ? '#aebcc6' : '#151b20');
      scene.fog.color.copy(backdrop);
      hall.floor.material.color.set(light ? '#8d979e' : '#3c4349');
      scene.environmentIntensity = light ? 0.75 : 0.4;
      lamp.intensity = light ? 2.3 : 2.1;
      sky.intensity = light ? 0.7 : 0.25;
    },
    dispose() {
      panels.dispose();
      magneto.dispose();
      reflections.dispose();
      scene.traverse((object) => object.geometry?.dispose());
      Object.values(materials).forEach((material) => { material.roughnessMap?.dispose(); material.bumpMap?.dispose(); material.dispose(); });
      sound?.close();
      stage.dispose();
    },
    lead,
  };
}
