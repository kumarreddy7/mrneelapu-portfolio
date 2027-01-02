import { Matrix4, Vector3 } from 'three';

const JOINTS = [
  'wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip',
  'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip',
  'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip',
  'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip',
];

/**
 * Hands and controllers of a headset as pointers. The headset decides where each one points and
 * what counts as a pinch or a trigger pull ("select"), so both work the same way here.
 */
export function createHeadset(renderer) {
  const pressed = new WeakMap();
  const matrix = new Matrix4();
  const slots = [0, 1].map((slot) => ({
    id: `headset-${slot}`,
    points: Array.from({ length: 21 }, () => new Vector3()),
    pointer: { id: `headset-${slot}`, kind: 'controller', active: false, pressed: false, origin: new Vector3(), direction: new Vector3(0, 0, -1), push: 1 },
    hand: false,
  }));
  const on = ({ inputSource }) => pressed.set(inputSource, true);
  const off = ({ inputSource }) => pressed.set(inputSource, false);

  return {
    slots,
    begin(session) {
      session.addEventListener('selectstart', on);
      session.addEventListener('selectend', off);
    },
    update(frame, seconds) {
      const space = renderer.xr.getReferenceSpace();
      const sources = [...(frame.session.inputSources ?? [])].filter((source) => source.targetRayMode !== 'gaze').slice(0, 2);
      slots.forEach((slot, i) => {
        const source = sources[i];
        const pose = source && frame.getPose(source.targetRaySpace, space);
        slot.pointer.active = Boolean(pose);
        slot.hand = false;
        if (!pose) {
          slot.pointer.pressed = false;
          return;
        }
        matrix.fromArray(pose.transform.matrix);
        slot.pointer.origin.setFromMatrixPosition(matrix);
        slot.pointer.direction.set(0, 0, -1).transformDirection(matrix);
        slot.pointer.pressed = pressed.get(source) === true;
        slot.pointer.kind = source.hand ? 'hand' : 'controller';
        // Stick forward and back moves what is held
        const stick = source.gamepad?.axes?.[3] ?? 0;
        slot.pointer.push = Math.abs(stick) > 0.15 ? Math.exp(-stick * seconds * 1.6) : 1;

        if (source.hand && frame.getJointPose) {
          slot.hand = JOINTS.every((name, k) => {
            const joint = frame.getJointPose(source.hand.get(name), space);
            if (joint) slot.points[k].copy(joint.transform.position);
            return Boolean(joint);
          });
        }
      });
      return slots.filter((slot) => slot.pointer.active);
    },
  };
}

/** Starts a session. `mode` is 'immersive-vr', or 'immersive-ar' for the visitor's own room. */
export function requestHeadset(mode) {
  return navigator.xr.requestSession(mode, { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] });
}

export async function headsetModes() {
  if (!navigator.xr?.isSessionSupported) return [];
  const answers = await Promise.all(['immersive-vr', 'immersive-ar'].map((mode) => navigator.xr.isSessionSupported(mode).then((yes) => yes && mode, () => false)));
  return answers.filter(Boolean);
}
