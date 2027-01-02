import { MathUtils, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { createHandView } from './handView';
import { createHeadset, requestHeadset } from './headset';
import { createInteraction } from './interaction';
import { createWebcamHands } from './webcam';

export const EYES = 1.6;
const QUALITY = [2, 1.5, 1.15, 0.85];

/**
 * A room to stand in, drawn in `canvas`, with every way to point: mouse, touch, hands in the camera
 * picture, and the hands or controllers of a headset.
 *
 * `things` returns what can be touched. `before` and `after` run each frame, around the pointing.
 * `fov` is the height of the view in degrees, and `across` the least width, for upright phones.
 * `entering`, `entered` and `left` tell about a headset session; they get true for the visitor's own room.
 */
export function createStage(canvas, { things, before, after, entering = () => {}, entered = () => {}, left = () => {}, fov = 52, across = 46, pitch = -0.13, eyes = EYES }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 0.05, 160);
  camera.position.set(0, eyes, 0);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const head = new Vector3(0, eyes, 0);
  const interaction = createInteraction({ things, getHead: (out) => out.copy(head) });
  const headset = createHeadset(renderer);
  const views = new Map();
  const viewFor = (id) => {
    if (!views.has(id)) {
      const view = createHandView();
      scene.add(view.group);
      views.set(id, view);
    }
    return views.get(id);
  };

  let webcam = null;
  let width = 0;
  let height = 0;
  let quality = 0;
  let previous = 0;
  let measured = 0;
  let slowFrames = 0;
  const view = { yaw: 0, pitch, wantedYaw: 0, wantedPitch: pitch };

  // ------------------------------------------------------------------ mouse and touch

  const fingers = new Map();
  const mouse = { id: 'mouse', kind: 'mouse', active: false, pressed: false, origin: new Vector3(), direction: new Vector3(), push: 1, x: 0, y: 0 };
  const point = (pointer, event) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1;
    pointer.y = 1 - ((event.clientY - box.top) / box.height) * 2;
  };
  const aim = (pointer) => {
    pointer.origin.copy(camera.position);
    pointer.direction.set(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
  };
  const pointerOf = (event) => (event.pointerType === 'mouse' ? mouse : fingers.get(event.pointerId));
  const handlers = {
    pointerdown(event) {
      if (event.button) return;
      if (event.pointerType !== 'mouse') fingers.set(event.pointerId, { ...mouse, id: `finger-${event.pointerId}`, kind: 'finger', active: true, origin: new Vector3(), direction: new Vector3() });
      const pointer = pointerOf(event);
      point(pointer, event);
      pointer.active = true;
      pointer.pressed = true;
      pointer.from = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
      canvas.focus({ preventScroll: true });
    },
    pointermove(event) {
      const pointer = pointerOf(event);
      if (!pointer) return;
      point(pointer, event);
      pointer.active = true;
      if (pointer.pressed && pointer.free) {
        const scale = (camera.fov * Math.PI) / 180 / height;
        view.wantedYaw += (event.clientX - pointer.from.x) * scale;
        view.wantedPitch = MathUtils.clamp(view.wantedPitch + (event.clientY - pointer.from.y) * scale, -1.2, 1);
        pointer.from = { x: event.clientX, y: event.clientY };
      }
    },
    pointerup(event) {
      const pointer = pointerOf(event);
      if (!pointer) return;
      pointer.pressed = false;
      pointer.free = false;
      fingers.delete(event.pointerId);
    },
    pointerleave(event) {
      if (event.pointerType === 'mouse' && !mouse.pressed) mouse.active = false;
    },
    wheel(event) {
      event.preventDefault();
      mouse.push *= Math.exp(-event.deltaY * 0.0011);
    },
    keydown(event) {
      const turn = { ArrowLeft: [0.16, 0], ArrowRight: [-0.16, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[event.key];
      if (!turn) return;
      event.preventDefault();
      view.wantedYaw += turn[0];
      view.wantedPitch = MathUtils.clamp(view.wantedPitch + turn[1], -1.2, 1);
    },
  };
  handlers.pointercancel = handlers.pointerup;
  Object.entries(handlers).forEach(([name, handler]) => canvas.addEventListener(name, handler, { passive: !['wheel', 'keydown'].includes(name) }));

  // ------------------------------------------------------------------ pictures

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height || renderer.xr.isPresenting) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[quality]));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const needed = 2 * Math.atan(Math.tan((across * Math.PI) / 360) / camera.aspect) * (180 / Math.PI);
    camera.fov = MathUtils.clamp(needed, fov, 92);
    camera.updateProjectionMatrix();
  }

  function watchSpeed(gap) {
    measured += 1;
    if (gap > 30) slowFrames += 1;
    if (measured < 60) return;
    if (slowFrames > 30 && quality < QUALITY.length - 1) {
      quality += 1;
      resize();
    }
    measured = 0;
    slowFrames = 0;
  }

  // ------------------------------------------------------------------ every frame

  function draw(now, frame) {
    const gap = previous ? now - previous : 16;
    previous = now;
    const seconds = Math.min(gap, 100) / 1000;
    const inHeadset = Boolean(renderer.xr.isPresenting && frame);
    if (!inHeadset && gap < 400) watchSpeed(gap);

    if (inHeadset) {
      renderer.xr.updateCamera(camera);
      head.setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);
    } else {
      const share = 1 - Math.exp(-11 * seconds);
      view.yaw += (view.wantedYaw - view.yaw) * share;
      view.pitch += (view.wantedPitch - view.pitch) * share;
      camera.position.set(0, eyes, 0);
      camera.rotation.set(view.pitch, view.yaw, 0);
      camera.updateMatrixWorld();
      head.copy(camera.position);
    }
    before(seconds, now);

    const pointers = [];
    const shown = new Map();
    if (inHeadset) {
      headset.update(frame, seconds).forEach((slot) => {
        pointers.push(slot.pointer);
        shown.set(slot.id, slot.hand ? slot.points : null);
      });
    } else {
      [mouse, ...fingers.values()].forEach((pointer) => {
        if (!pointer.active) return;
        aim(pointer);
        pointers.push(pointer);
      });
      if (webcam) {
        webcam.update(camera, seconds, interaction.holdsAnything).forEach((hand) => {
          pointers.push(hand.pointer);
          shown.set(hand.id, hand.points);
        });
      }
    }

    const { results } = interaction.update(pointers, seconds);
    mouse.push = 1;
    results.forEach((result) => {
      const { pointer } = result;
      // A press beside all windows turns the view
      if (result.started && pointer.from) pointer.free = true;
      if (pointer === mouse) {
        const on = result.thing && result.end;
        canvas.style.cursor = result.held ? 'grabbing' : pointer.free ? 'grabbing' : on ? 'pointer' : 'grab';
      }
      if (!shown.has(pointer.id)) return;
      viewFor(pointer.id).update({ points: shown.get(pointer.id), pointer, end: result.end, head });
    });
    views.forEach((one, id) => { if (!shown.has(id)) one.hide(); });
    after(seconds);
    renderer.render(scene, camera);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const stage = {
    renderer,
    scene,
    camera,
    head,
    view,
    interaction,
    start: () => renderer.setAnimationLoop(draw),
    get presenting() { return renderer.xr.isPresenting; },
    /** Height of the picture in real pixels, for the size of points. */
    get pixels() { return height * renderer.getPixelRatio(); },
    /** An upright phone. In a headset people turn their head instead. */
    get narrow() { return width / height < 0.8 && !renderer.xr.isPresenting; },
    get handsOn() { return Boolean(webcam); },
    get handsSeen() { return webcam?.hands.filter((hand) => hand.pointer.active).length ?? 0; },

    headYaw() {
      const way = renderer.xr.getCamera().getWorldDirection(new Vector3());
      return Math.atan2(-way.x, -way.z);
    },

    /** Starts hand tracking with the camera. `video` shows the visitor what the camera sees. */
    async startHands(video) {
      webcam = await createWebcamHands(video);
    },
    stopHands() {
      webcam?.stop();
      webcam = null;
    },

    async enter(mode) {
      const session = await requestHeadset(mode);
      const ownRoom = mode === 'immersive-ar';
      stage.stopHands();
      entering(ownRoom);
      // Only when three.js has let go of the session. Before that the view still has the headset's lens.
      const leave = () => {
        renderer.xr.removeEventListener('sessionend', leave);
        previous = 0;
        camera.zoom = 1;
        left();
        resize();
      };
      renderer.xr.addEventListener('sessionend', leave);
      headset.begin(session);
      await renderer.xr.setSession(session);
      renderer.xr.setFoveation(1);
      entered(ownRoom);
    },

    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      stage.stopHands();
      Object.entries(handlers).forEach(([name, handler]) => canvas.removeEventListener(name, handler));
      views.forEach((one) => one.dispose());
      renderer.dispose();
    },
  };
  return stage;
}
