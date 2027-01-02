import { Matrix4, Object3D, Quaternion, Raycaster, Vector3 } from 'three';
import { keepInRoom, slow, stretch } from './motion';

const UP = new Vector3(0, 1, 0);

/** Turns something so that its front looks at the viewer, without leaning to a side. */
const turner = new Object3D();
export function facing(place, head) {
  turner.position.copy(place);
  turner.up.copy(UP);
  turner.lookAt(head);
  return turner.quaternion.clone();
}

/**
 * One way to touch things, for every kind of pointer: mouse, finger, a hand in the camera picture,
 * a controller or a tracked hand in a headset. Each pointer is
 * { id, active, pressed, origin, direction, push }, where `push` moves a held thing away (above 1)
 * or closer (below 1). Nothing in here knows which kind it is.
 *
 * Things have { group, faces, movable, speed, at(hit), setHover(), setLit() } and, in `surface` or
 * `meshes`, what the ray can hit.
 */
export function createInteraction({ things, getHead }) {
  const ray = new Raycaster();
  const states = new Map();
  const head = new Vector3();
  const spot = new Vector3();
  const turn = new Quaternion();
  const inverse = new Matrix4();

  const stateOf = (id) => {
    if (!states.has(id)) states.set(id, { id, pressed: false, held: null, region: null, thing: null, hit: null });
    return states.get(id);
  };
  const holders = (thing) => [...states.values()].filter((state) => state.held === thing);

  function find(pointer) {
    ray.set(pointer.origin, pointer.direction);
    ray.far = 12;
    let best = null;
    things().forEach((thing) => {
      if (!thing.group.visible) return;
      const hit = ray.intersectObjects(thing.meshes ?? [thing.surface], false)[0];
      if (hit && (!best || hit.distance < best.hit.distance)) best = { thing, hit };
    });
    return best;
  }

  /** Where the ray meets the flat surface of a window, also outside its edges. */
  function onPlane(thing, pointer) {
    inverse.copy(thing.surface.matrixWorld).invert();
    const from = pointer.origin.clone().applyMatrix4(inverse);
    const way = pointer.direction.clone().transformDirection(inverse);
    if (Math.abs(way.z) < 1e-4) return null;
    const point = from.addScaledVector(way, -from.z / way.z);
    return { uv: { x: point.x / thing.width + 0.5, y: point.y / thing.height + 0.5 } };
  }

  function press(state, found, pointer) {
    if (!found) return;
    const { thing, hit } = found;
    const at = thing.at(hit);
    if (at?.region) {
      state.region = at.region;
      state.thing = thing;
      if (at.region.resize) {
        state.start = { size: thing.group.scale.x, away: hit.point.distanceTo(thing.group.position) };
      } else {
        at.region.press?.();
        at.region.drag?.(at.u, at.v, true);
        thing.redraw?.();
      }
      return;
    }
    if (!at?.grab) return;
    state.held = thing;
    state.distance = hit.distance;
    turn.copy(thing.group.quaternion).invert();
    state.offset = thing.group.position.clone().sub(hit.point).applyQuaternion(turn);
    thing.target = null;
    thing.speed = { x: 0, y: 0, z: 0 };
    thing.onGrab?.();
    const others = holders(thing);
    if (others.length === 2) {
      const [a, b] = others;
      const ends = [a, b].map((one) => one.end ?? hit.point);
      thing.pair = { size: thing.group.scale.x, away: Math.max(0.05, ends[0].distanceTo(ends[1] === ends[0] ? hit.point : ends[1])) };
    }
    state.end = pointer.origin.clone().addScaledVector(pointer.direction, state.distance);
  }

  function release(state) {
    const { held: thing, region } = state;
    state.held = null;
    state.region = null;
    if (region?.release) region.release();
    if (!thing) return;
    const left = holders(thing);
    thing.pair = null;
    if (left.length) {
      // The other hand keeps it where it is
      const [other] = left;
      turn.copy(thing.group.quaternion).invert();
      other.offset = thing.group.position.clone().sub(other.end).applyQuaternion(turn);
    } else {
      thing.onDrop?.();
    }
  }

  function carry(thing, seconds) {
    const hands = holders(thing);
    const before = thing.group.position.clone();
    spot.set(0, 0, 0);
    if (hands.length >= 2) {
      const [a, b] = hands;
      thing.pair ??= { size: thing.group.scale.x, away: a.end.distanceTo(b.end) };
      thing.group.scale.setScalar(stretch(thing.pair.size, thing.pair.away, a.end.distanceTo(b.end)));
      spot.copy(a.end).add(b.end).multiplyScalar(0.5);
    } else {
      spot.copy(hands[0].offset).applyQuaternion(thing.group.quaternion).add(hands[0].end);
    }
    if (thing.faces) keepInRoom(spot, head);
    thing.group.position.lerp(spot, 1 - Math.exp(-20 * seconds));
    if (seconds > 0) {
      ['x', 'y', 'z'].forEach((axis) => {
        const now = (thing.group.position[axis] - before[axis]) / seconds;
        thing.speed[axis] += (now - thing.speed[axis]) * (1 - Math.exp(-14 * seconds));
      });
    }
  }

  function glide(thing, seconds) {
    if (thing.target) {
      const share = 1 - Math.exp(-6 * seconds);
      thing.group.position.lerp(thing.target.place, share);
      if (thing.target.turn) thing.group.quaternion.slerp(thing.target.turn, share);
      if (thing.target.size) thing.group.scale.lerp(new Vector3().setScalar(thing.target.size), share);
      if (thing.group.position.distanceTo(thing.target.place) < 0.002) thing.target = null;
      return true;
    }
    const pace = Math.hypot(thing.speed.x, thing.speed.y, thing.speed.z);
    if (pace < 0.02) return false;
    const place = thing.group.position;
    ['x', 'y', 'z'].forEach((axis) => {
      place[axis] += thing.speed[axis] * seconds;
      thing.speed[axis] = slow(thing.speed[axis], seconds);
    });
    if (thing.faces) keepInRoom(place, head);
    return true;
  }

  return {
    /** Runs once per frame. Returns what each pointer points at, for drawing it. */
    update(pointers, seconds) {
      getHead(head);
      const seen = new Set();
      const hovered = new Map();
      const results = pointers.map((pointer) => {
        seen.add(pointer.id);
        const state = stateOf(pointer.id);
        const pressed = pointer.active && pointer.pressed;
        if (!pressed && state.pressed) release(state);

        let found = null;
        if (state.held) {
          state.distance = Math.min(3.6, Math.max(0.35, state.distance * (pointer.push ?? 1)));
          state.end.copy(pointer.origin).addScaledVector(pointer.direction, state.distance);
        } else if (state.region) {
          const { thing, region } = state;
          const hit = onPlane(thing, pointer);
          if (region.resize) {
            ray.set(pointer.origin, pointer.direction);
            if (hit) {
              const x = (hit.uv.x - 0.5) * thing.width;
              const y = (hit.uv.y - 0.5) * thing.height;
              const away = Math.hypot(x, y) * thing.group.scale.x;
              thing.group.scale.setScalar(stretch(state.start.size, state.start.away, away));
            }
          } else if (hit && region.drag) {
            const { u, v } = thing.within(region, hit);
            region.drag(u, v, false);
            thing.redraw();
          }
        } else if (pointer.active) {
          found = find(pointer);
          if (pressed && !state.pressed) press(state, found, pointer);
          else if (!pressed && found) hovered.set(found.thing, found.thing.at(found.hit));
        }
        state.pressed = pressed;

        const busy = state.held ?? state.region;
        const end = state.held ? state.end : found?.hit.point;
        return { pointer, thing: state.held ?? state.thing ?? found?.thing ?? null, end: end ?? null, busy: Boolean(busy), held: state.held, started: pressed && !busy };
      });

      // Pointers that are gone, such as a lifted finger
      states.forEach((state, id) => {
        if (seen.has(id)) return;
        release(state);
        states.delete(id);
      });

      let moving = false;
      things().forEach((thing) => {
        thing.setHover?.(hovered.get(thing) ?? null);
        const held = holders(thing).length > 0;
        thing.setLit?.(held);
        if (held) carry(thing, seconds);
        else if (glide(thing, seconds)) moving = true;
        if (thing.faces && (held || thing.target || Math.hypot(thing.speed.x, thing.speed.z) > 0.02)) {
          thing.group.quaternion.slerp(facing(thing.group.position, head), 1 - Math.exp(-14 * seconds));
        }
        moving ||= held;
      });
      return { results, moving };
    },
    holdsAnything: (id) => Boolean(states.get(id)?.held || states.get(id)?.region),
  };
}
