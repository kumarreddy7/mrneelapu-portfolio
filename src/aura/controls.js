// Turns keys, mouse and touch into one set of controls. Keys work only while
// the game area has focus, and only the two touch pads stop the page scrolling.
const DEAD_ZONE = 0.16;
const FIRE_AT = 0.3;
const STICK_RANGE = 46;

const KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'fire',
};

export function createControls({ stage, view, movePad, aimPad, renderer }) {
  const held = new Set();
  const listeners = new AbortController();
  const on = (target, type, run, options) => target.addEventListener(type, run, { ...options, signal: listeners.signal });
  let pointer = null; // Mouse position over the game, or null when something else aims
  let mouseDown = false;
  let clicked = false; // Keeps a click that is shorter than one step
  let aim = 0;

  const createStick = (pad) => {
    const stick = { x: 0, y: 0, active: false };
    const knob = pad.querySelector('[data-knob]');
    let id = null;
    let origin = null;
    const release = (event) => {
      if (event && event.pointerId !== id) return;
      id = null;
      Object.assign(stick, { x: 0, y: 0, active: false });
      knob.style.transform = '';
    };
    on(pad, 'pointerdown', (event) => {
      if (id !== null) return;
      id = event.pointerId;
      pad.setPointerCapture(id);
      origin = { x: event.clientX, y: event.clientY };
      stick.active = true;
      pointer = null;
      stage.focus({ preventScroll: true });
    });
    on(pad, 'pointermove', (event) => {
      if (event.pointerId !== id) return;
      const x = (event.clientX - origin.x) / STICK_RANGE;
      const y = (event.clientY - origin.y) / STICK_RANGE;
      const length = Math.max(1, Math.hypot(x, y));
      stick.x = x / length;
      stick.y = y / length;
      knob.style.transform = `translate(${stick.x * STICK_RANGE}px, ${stick.y * STICK_RANGE}px)`;
    });
    on(pad, 'pointerup', release);
    on(pad, 'pointercancel', release);
    on(pad, 'contextmenu', (event) => event.preventDefault());
    return { stick, release };
  };
  const mover = createStick(movePad);
  const aimer = createStick(aimPad);

  on(stage, 'keydown', (event) => {
    const action = KEYS[event.code];
    if (!action || event.target !== stage || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    held.add(action);
    if (action === 'fire' && !event.repeat) clicked = true;
  });
  on(stage, 'keyup', (event) => held.delete(KEYS[event.code]));
  const releaseAll = () => {
    held.clear();
    mouseDown = false;
    mover.release();
    aimer.release();
  };
  on(stage, 'blur', () => {
    held.clear();
    mouseDown = false;
  });
  on(window, 'blur', releaseAll);

  const follow = (event) => {
    if (event.pointerType === 'touch') return;
    const box = view.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  on(view, 'pointermove', follow);
  on(view, 'pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    follow(event);
    event.preventDefault();
    stage.focus({ preventScroll: true });
    mouseDown = true;
    clicked = true;
  });
  on(window, 'pointerup', (event) => {
    if (event.pointerType !== 'touch') mouseDown = false;
  });
  on(view, 'pointerleave', () => {
    if (!mouseDown) pointer = null;
  });

  // Screen directions depend on which way the arena is turned.
  const toArena = (x, y) => {
    const { right, up } = renderer.directions;
    return { x: right.x * x - up.x * y, z: right.z * x - up.z * y };
  };

  return {
    // me is where the player is drawn. Called once per frame, before reading.
    updateAim(me) {
      if (aimer.stick.active && Math.hypot(aimer.stick.x, aimer.stick.y) > DEAD_ZONE) {
        const { x, z } = toArena(aimer.stick.x, aimer.stick.y);
        aim = Math.atan2(z, x);
      } else if (pointer && me) {
        const target = renderer.toGround(pointer.x, pointer.y);
        if (Math.hypot(target.x - me.x, target.z - me.z) > 0.2) aim = Math.atan2(target.z - me.z, target.x - me.x);
      } else if (!aimer.stick.active) {
        // With only keys or one thumb, aim the way the player moves.
        const { x, z } = this.direction();
        if (Math.hypot(x, z) > DEAD_ZONE) aim = Math.atan2(z, x);
      }
      return aim;
    },
    direction() {
      let { x, y } = mover.stick;
      if (!mover.stick.active) {
        x = held.has('right') - held.has('left');
        y = held.has('down') - held.has('up');
      } else if (Math.hypot(x, y) < DEAD_ZONE) {
        x = 0;
        y = 0;
      }
      return toArena(x, y);
    },
    read() {
      const { x, z } = this.direction();
      const fire = clicked || mouseDown || held.has('fire') || Math.hypot(aimer.stick.x, aimer.stick.y) > FIRE_AT;
      clicked = false;
      return { moveX: x, moveZ: z, aim, fire };
    },
    dispose: () => listeners.abort(),
  };
}
