import { Vector3 } from 'three';
import { createPinch, createSmoother, distinct, pinchGap, reach } from './motion';

// Everything comes from this site. Nothing is fetched from, or sent to, anyone else.
const FILES = '/visionary/hands';
const PICTURE = { width: 640, height: 480 };
/** How far in front of the eyes the hands are drawn, in metres. */
const SHOWN_AT = 0.62;
const LOST_AFTER = 0.25;

/** Reasons a person can do something about, in plain words. */
function explain(error) {
  if (error.name === 'NotAllowedError') return 'The browser did not get permission to use the camera. Allow it in the address bar and try again.';
  if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') return 'No camera was found on this device.';
  if (error.name === 'NotReadableError') return 'The camera is in use by another app. Close that app and try again.';
  return 'Hand tracking could not start in this browser. Mouse and touch still work.';
}

/**
 * Hands in the camera picture as pointers. The picture is read on this device and never leaves it.
 */
export async function createWebcamHands(video) {
  let tracker = null;
  let stream = null;
  const stop = () => {
    stream?.getTracks().forEach((track) => track.stop());
    tracker?.close();
    video.srcObject = null;
  };
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError');
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: PICTURE.width }, height: { ideal: PICTURE.height }, frameRate: { ideal: 30 } } });
    video.srcObject = stream;
    await video.play();
    const { HandLandmarker } = await import('@mediapipe/tasks-vision');
    const files = { wasmLoaderPath: `${FILES}/vision_wasm_internal.js`, wasmBinaryPath: `${FILES}/vision_wasm_internal.wasm` };
    const options = (delegate) => ({ baseOptions: { modelAssetPath: `${FILES}/hand_landmarker.task`, delegate }, runningMode: 'VIDEO', numHands: 2, minTrackingConfidence: 0.6, minHandDetectionConfidence: 0.6 });
    tracker = await HandLandmarker.createFromOptions(files, options('GPU')).catch(() => HandLandmarker.createFromOptions(files, options('CPU')));
  } catch (error) {
    stop();
    throw Object.assign(new Error(explain(error)), { cause: error });
  }

  const hands = ['Left', 'Right'].map((side) => ({
    id: `webcam-${side}`,
    side,
    seen: LOST_AFTER,
    points: Array.from({ length: 21 }, () => new Vector3()),
    place: createSmoother(),
    shape: createSmoother({ calm: 2.2, quick: 0.5 }),
    size: createSmoother({ calm: 0.8, quick: 0.3 }),
    pinch: createPinch(),
    pointer: { id: `webcam-${side}`, kind: 'hand', active: false, pressed: false, origin: new Vector3(), direction: new Vector3(0, 0, -1), push: 1 },
    last: null,
  }));
  let time = -1;
  let clock = 0;

  /** Which of the two slots a found hand belongs to: the nearer one, so that they never swap. */
  function match(found) {
    const middle = (points) => points[9];
    const costs = found.map((points) => hands.map((hand) => (hand.last ? Math.hypot(middle(points).x - hand.last.x, middle(points).y - hand.last.y) : 0.35)));
    if (found.length === 2) {
      const straight = costs[0][0] + costs[1][1];
      const crossed = costs[0][1] + costs[1][0];
      if (straight === crossed) return found[0][9].x > found[1][9].x ? [0, 1] : [1, 0]; // The picture is a mirror
      return straight < crossed ? [0, 1] : [1, 0];
    }
    if (found.length === 1) {
      if (!hands[0].last && !hands[1].last) return [found[0][9].x > 0.5 ? 0 : 1];
      return [costs[0][0] <= costs[0][1] ? 0 : 1];
    }
    return [];
  }

  return {
    hands,
    pointers: hands.map((hand) => hand.pointer),

    /** Reads a new camera picture, if there is one. `camera` is the view the hands are drawn in. */
    update(camera, seconds, holds) {
      clock += seconds;
      hands.forEach((hand) => { hand.pointer.push = 1; });
      if (video.readyState >= 2 && video.currentTime !== time) {
        time = video.currentTime;
        const passed = Math.min(0.2, clock);
        clock = 0;
        const landmarks = distinct(tracker.detectForVideo(video, performance.now()).landmarks);
        const slots = match(landmarks);
        hands.forEach((hand, slot) => {
          const points = landmarks[slots.indexOf(slot)];
          if (!points) {
            hand.seen += passed;
            hand.pointer.pressed = hand.pinch.step(null, passed);
            if (hand.seen >= LOST_AFTER) {
              hand.pointer.active = false;
              hand.last = null;
              hand.place.reset();
              hand.shape.reset();
              hand.size.reset();
              hand.pinch.reset();
            }
            return;
          }
          hand.seen = 0;
          hand.last = { x: points[9].x, y: points[9].y };
          const wide = video.videoWidth / video.videoHeight || 4 / 3;
          const real = points.map((point) => ({ x: point.x * wide, y: point.y, z: point.z * wide }));
          hand.pointer.pressed = hand.pinch.step(pinchGap(real), passed);

          // The pointer follows the knuckles more than the finger tips: those move when pinching
          const knuckles = { x: (points[5].x + points[2].x) / 2, y: (points[5].y + points[2].y) / 2 };
          const [x, y] = hand.place.step([1 - knuckles.x, knuckles.y], passed);
          // A larger palm is a closer hand. Coming closer pulls what is held, going back pushes it.
          const before = hand.palm;
          [hand.palm] = hand.size.step([Math.hypot(real[0].x - real[9].x, real[0].y - real[9].y)], passed);
          if (hand.pointer.active && hand.pointer.pressed && before && holds(hand.id)) hand.pointer.push = (before / hand.palm) ** 1.5;

          const halfHigh = Math.tan((camera.fov * Math.PI) / 360);
          const at = new Vector3((reach(x) * 2 - 1) * halfHigh * camera.aspect, (1 - reach(y) * 2) * halfHigh, -1);
          hand.pointer.origin.setFromMatrixPosition(camera.matrixWorld);
          hand.pointer.direction.copy(at).transformDirection(camera.matrixWorld);

          // The drawn hand sits on the pointing ray and keeps its real shape
          const scale = 0.07 / Math.max(0.03, hand.palm);
          const shape = hand.shape.step(real.flatMap((point) => [(knuckles.x * wide - point.x), knuckles.y - point.y, -point.z]), passed);
          hand.points.forEach((point, i) => {
            point.set(at.x * SHOWN_AT + shape[i * 3] * scale, at.y * SHOWN_AT + shape[i * 3 + 1] * scale, -SHOWN_AT + shape[i * 3 + 2] * scale * 0.8).applyMatrix4(camera.matrixWorld);
          });
          hand.pointer.active = true;
        });
      }
      return hands.filter((hand) => hand.pointer.active);
    },
    stop,
  };
}
