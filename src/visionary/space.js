import { Color, CubeCamera, DirectionalLight, Fog, HemisphereLight, LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial, RingGeometry, SRGBColorSpace, Vector3, WebGLCubeRenderTarget } from 'three';
import { createIslandLoader } from '../scene/islands';
import { createLife } from '../scene/life';
import { createPrecipitation } from '../scene/precipitation';
import { createSky } from '../scene/sky';
import { ease } from '../scene/skyState';
import { createGearbox } from './gearbox';
import { facing } from './interaction';
import { arrange } from './motion';
import { createStage, EYES } from './stage';
import { createWindows } from './windows';

const AWAY = 1.8;
/** On top of the stand in the middle of the terrace */
const MACHINE = new Vector3(0, 1.0, -1.25);
const START_OPEN = ['game', 'work', 'clock', 'machine'];
/** Lamps of the terrace, for their glow at night: x, y, z, size, colour. */
const LAMPS = [
  ...[-3.03, -1.38, -0.82, 0.82, 1.38, 3.03].map((x) => [x, 2.17, 0.34]),
  ...[-2.47, -1.92, -0.28, 0.28, 1.92, 2.47].map((x) => [x, 2.06, 0.34]),
  ...[-2.82, -1.28, -0.53, 0.93, 1.63, 2.97].map((x) => [x, 2.15, 1.93]),
  ...[-2.05, 0.2, 2.3].map((x) => [x, 2.05, 1.93]),
].map((place) => [...place, 0.34, '#ffb060']).concat([
  [0.8, 0.68, 1.63, 0.7, '#ffc080'], [2.66, 0.24, -2.62, 0.5, '#ff9c48'], [-2.35, 0.2, 1, 0.45, '#ff9c48'],
]);

/**
 * The workspace in `canvas`. The same windows and the same rules for mouse, touch, hands in the
 * camera picture, and a headset.
 */
export function createSpace(canvas, { getSky, onChange, onHint, still }) {
  const stage = createStage(canvas, {
    things: () => [...panels.filter((panel) => panel.group.visible), ...gearbox.parts],
    before(seconds, now) {
      drawSky(seconds);
      islands.update(now / 1000, seconds, true);
      gearbox.update(seconds, !still || gearbox.state.wanted > 0);
    },
    after() {
      windows.dock.group.visible = stage.presenting || stage.handsOn;
      panels.forEach((panel) => {
        if (!panel.group.visible) return;
        panel.tick?.();
        panel.paint();
      });
    },
    entering(own) {
      ownRoom = own;
      outside.forEach((object) => { object.visible = false; });
    },
    entered() {
      circle.visible = ownRoom;
      if (!ownRoom) {
        outside.filter((object) => object !== sky.group).forEach((object) => { object.visible = true; });
        boxSky();
      }
      onChange({ headset: true });
    },
    left() {
      outside.forEach((object) => { object.visible = true; });
      circle.visible = false;
      ownRoom = false;
      scene.background = null;
      arrangeAll(0);
      onChange({ headset: false });
      if (link) window.location.assign(link);
    },
  });
  const { renderer, scene, camera, head, view } = stage;

  // The terrace stands high above the clouds, so the horizon is a little below the eyes.
  const sky = createSky(renderer, { lowHorizon: 0.1, arcHeight: 0.62, arcWidth: 0.95 });
  const fall = createPrecipitation();
  const life = createLife([new Vector3(0, 0, -5), new Vector3(3.4, 0, -4), new Vector3(-3.4, 0, -4)]);
  const islands = createIslandLoader({ renderer, anisotropy: Math.min(16, renderer.capabilities.getMaxAnisotropy()), onChange: () => {} });
  const terrace = islands.add({ id: 'visionary', glows: LAMPS });
  const sun = new DirectionalLight();
  const soft = new HemisphereLight();
  sun.position.set(-3, 5, 2.5);
  const outside = [sky.group, ...fall.objects, ...life.objects, terrace.group];
  scene.add(...outside, sun, soft);
  scene.fog = new Fog('#000', 30, 120);

  const gearbox = createGearbox();
  gearbox.frame.position.copy(MACHINE);
  gearbox.frame.quaternion.copy(facing(gearbox.frame.position, new Vector3(-0.35, EYES + 0.1, 0.2)));
  gearbox.parts.forEach((part) => {
    part.group.position.copy(gearbox.frame.position);
    part.group.quaternion.copy(gearbox.frame.quaternion);
  });
  scene.add(gearbox.group);

  const windows = createWindows({ gearbox, sky: getSky, openLink, setOpen, arrange: arrangeAll });
  const panels = [...windows.windows, windows.dock];
  panels.forEach((panel) => {
    panel.onClose = () => setOpen(panel, false);
    scene.add(panel.group);
  });
  windows.dock.group.position.set(0, 0.72, -0.92);
  windows.dock.group.quaternion.copy(facing(windows.dock.group.position, head));

  let look = null;
  let wantedLook = null;
  let link = null;
  let ownRoom = false; // The visitor's real room through the headset's cameras: no sky and no weather
  let boxed = null; // The sky as a fixed picture, while in a headset
  const tint = new Color();

  // ------------------------------------------------------------------ windows

  function setOpen(panel, open) {
    panel.open = open;
    if (open && !panel.group.visible) {
      // New windows appear where the viewer looks. Then all make room for each other.
      const yaw = stage.presenting ? stage.headYaw() : view.yaw;
      panel.group.position.set(head.x - Math.sin(yaw) * AWAY, EYES - 0.1, head.z - Math.cos(yaw) * AWAY);
      panel.group.quaternion.copy(facing(panel.group.position, head));
      panel.group.scale.setScalar(0.6);
      panel.group.visible = true;
      panel.redraw();
      arrangeAll();
    } else if (!open) {
      panel.group.visible = false;
      // A phone shows one window at a time, so the next one comes to the middle
      if (stage.narrow) arrangeAll();
    }
    windows.dock.redraw();
    onChange({ open: space.openWindows });
  }

  function arrangeAll(at = stage.presenting ? stage.headYaw() : 0) {
    const open = windows.windows.filter((panel) => panel.open && panel.id !== 'machine');
    const { narrow } = stage;
    // On a screen everything should fit into the picture. In a headset people turn their head.
    const across = stage.presenting || narrow ? 1.9 : 2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) * 0.94;
    const widths = open.map((panel) => panel.width);
    const needed = Math.max(...arrange(widths, { distance: AWAY, gap: 0.09 }).map(({ angle }, i) => Math.abs(angle) * 2 + widths[i] / AWAY), 0.1);
    const size = narrow ? 0.9 : Math.min(1, Math.max(0.62, across / needed));
    const places = arrange(widths.map((one) => one * size), { distance: AWAY, widest: 2.1, gap: 0.09, height: 1.67 });
    // On a phone one window fills the view. The others wait beside it.
    const first = narrow && places.length ? places[0].angle : 0;
    open.forEach((panel, i) => {
      const angle = at - places[i].angle + first;
      const place = new Vector3(head.x - Math.sin(angle) * AWAY, places[i].height, head.z - Math.cos(angle) * AWAY);
      panel.speed = { x: 0, y: 0, z: 0 };
      panel.target = { place, turn: facing(place, head), size };
    });
    const machine = windows.windows.find((panel) => panel.id === 'machine');
    const place = new Vector3(0.66, 1.2, -1.14);
    machine.target = { place, turn: facing(place, head), size: 0.62 };
    if (!stage.presenting) view.wantedYaw = 0;
  }

  /** In a headset a new page would throw the visitor out, so it opens when the session ends. */
  function openLink(url) {
    if (stage.presenting) {
      link = url;
      onHint('The page opens when you take the headset off.');
      renderer.xr.getSession().end();
    } else {
      window.open(url, '_blank', 'noopener');
    }
  }

  windows.windows.forEach((panel) => {
    panel.open = START_OPEN.includes(panel.id) && !(panel.id === 'machine' && canvas.clientWidth < 700);
    panel.group.visible = panel.open;
  });
  arrangeAll(0);
  // Already in place at the start
  panels.forEach((panel) => {
    if (!panel.target) return;
    panel.group.position.copy(panel.target.place);
    panel.group.quaternion.copy(panel.target.turn);
    panel.group.scale.setScalar(panel.target.size);
    panel.target = null;
  });
  view.yaw = view.wantedYaw;
  document.fonts?.ready.then(() => panels.forEach((panel) => panel.redraw()));

  // ------------------------------------------------------------------ pictures

  function drawSky(seconds) {
    if (!wantedLook) return;
    look = look && !still ? ease(look, wantedLook, 1 - Math.exp(-seconds * 1.6)) : wantedLook;
    const moving = !still;
    const flash = sky.update(look, camera.position, Math.PI, seconds, moving);
    islands.setWeather(look, seconds, moving);
    if (!ownRoom) {
      life.update(look, moving ? seconds : 0, stage.pixels);
      fall.update(look, new Vector3(0, 3, -3), moving ? seconds : 0, stage.pixels, new Vector3(1, 0, 0));
    }
    tint.setRGB(...look.tint, SRGBColorSpace).multiplyScalar(1 + flash * 0.8);
    islands.setTint(tint);
    sun.color.copy(tint);
    sun.intensity = (look.day ? 2.6 : 0.9) * (1 - look.cover * 0.4) * (1 + flash);
    soft.color.setRGB(...look.top, SRGBColorSpace);
    soft.groundColor.setRGB(...look.horizon, SRGBColorSpace);
    soft.intensity = look.day ? 1 : 1.8;
    scene.fog.color.setRGB(...look.horizon, SRGBColorSpace);
    scene.fog.near = MathUtils.lerp(30, 3, look.fog);
    scene.fog.far = MathUtils.lerp(120, 26, look.fog);
  }

  /** The moving sky costs too much twice per frame in a headset, so it becomes a picture there. */
  function boxSky() {
    boxed ??= new WebGLCubeRenderTarget(1024, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
    const only = new CubeCamera(0.5, 150, boxed);
    only.position.copy(camera.position);
    const hidden = scene.children.filter((child) => child !== sky.group && child.visible);
    hidden.forEach((child) => { child.visible = false; });
    sky.group.visible = true;
    scene.background = null;
    only.update(renderer, scene);
    hidden.forEach((child) => { child.visible = true; });
    sky.group.visible = false;
    scene.background = boxed.texture;
  }

  // Shown while the terrace loads, and as the floor in the visitor's own room
  const circle = new Mesh(new RingGeometry(0.42, 0.44, 64), new MeshBasicMaterial({ color: '#ffb454', transparent: true, opacity: 0.55 }));
  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.01;
  circle.visible = false;
  scene.add(circle);

  terrace.load().then(() => terrace.sharpen()).catch((error) => {
    console.warn('The terrace did not load.', error);
    circle.visible = true;
  });
  const space = {
    setTheme(theme) {
      const reflection = sky.reflectionFor(theme);
      islands.setTheme(theme, reflection).catch(() => {});
      gearbox.materials.forEach((material) => {
        material.envMap = reflection;
        material.envMapIntensity = theme === 'light' ? 0.85 : 2.4;
        material.needsUpdate = true;
      });
    },
    setLook(next) {
      wantedLook = next;
      if (stage.presenting && !ownRoom) boxSky();
    },
    arrange: () => arrangeAll(0),
    get openWindows() {
      return windows.windows.filter((one) => one.open).map((one) => one.id);
    },
    toggleWindow(id) {
      const panel = windows.windows.find((one) => one.id === id);
      setOpen(panel, !panel.open);
    },

    startHands: stage.startHands,
    stopHands: stage.stopHands,
    enter: stage.enter,
    get handsSeen() { return stage.handsSeen; },

    dispose() {
      windows.dispose();
      gearbox.dispose();
      islands.dispose();
      sky.dispose();
      fall.dispose();
      life.dispose();
      boxed?.dispose();
      stage.dispose();
    },
  };
  stage.start();
  return space;
}
