import { BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Line, LineBasicMaterial, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, RingGeometry, SphereGeometry, Vector3 } from 'three';

const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20], [5, 9], [9, 13], [13, 17]];
/** Finger bones get thinner towards the tip. The palm is filled. */
const THICK = (a, b) => (b % 4 === 0 && a > 0 ? 0.0066 : a === 0 || [5, 9, 13].includes(a) && b - a === 4 ? 0.0118 : 0.0078);
const PALM = [0, 1, 5, 9, 13, 17];
const FORWARD = new Vector3(0, 0, -1);
const UP = new Vector3(0, 1, 0);

/** Draws a hand as joints and bones, its pointing line, and a mark where it points. */
export function createHandView() {
  const group = new Group();
  const skin = new MeshStandardMaterial({ color: '#e9f1f6', emissive: '#7f97a8', emissiveIntensity: 0.45, roughness: 0.55, side: DoubleSide });
  const joints = new InstancedMesh(new SphereGeometry(1, 16, 12), skin, 21);
  const bones = new InstancedMesh(new CylinderGeometry(1, 1, 1, 12), skin, BONES.length);
  const palmGeometry = new BufferGeometry();
  palmGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(PALM.length * 6), 3));
  palmGeometry.setIndex([...Array(PALM.length - 2).keys()].flatMap((i) => [0, i + 1, i + 2, PALM.length, PALM.length + i + 2, PALM.length + i + 1]));
  const palm = new Mesh(palmGeometry, skin);
  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(6), 3));
  lineGeometry.setAttribute('color', new Float32BufferAttribute([1, 1, 1, 0.15, 1, 1, 1, 0.9], 4));
  const line = new Line(lineGeometry, new LineBasicMaterial({ color: '#ffb454', vertexColors: true, transparent: true, depthWrite: false }));
  // A plain handle, pointing forward, for controllers
  const handle = new Mesh(new CapsuleGeometry(0.013, 0.085, 6, 16).rotateX(Math.PI / 2).translate(0, 0, 0.05), skin);
  const mark = new Mesh(new RingGeometry(0.62, 1, 36), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }));
  mark.renderOrder = 20;
  [joints, bones, palm, line].forEach((object) => { object.frustumCulled = false; });
  group.add(joints, bones, palm, handle, line, mark);
  group.visible = false;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const way = new Vector3();
  const middle = new Vector3();
  const size = new Vector3();
  const rest = new Color('#e9f1f6');
  const active = new Color('#ffb454');

  return {
    group,
    /** `points` is null for a controller: then only the line and the mark are drawn. */
    update({ points, pointer, end, head }) {
      group.visible = true;
      joints.visible = Boolean(points);
      bones.visible = Boolean(points);
      palm.visible = Boolean(points);
      handle.visible = !points;
      handle.position.copy(pointer.origin);
      handle.quaternion.setFromUnitVectors(FORWARD, pointer.direction);
      skin.color.lerp(pointer.pressed ? active : rest, 0.35);
      if (points) {
        points.forEach((point, i) => {
          const wide = i === 0 ? 0.0125 : i > 0 && i % 4 === 0 ? 0.0068 : [5, 9, 13, 17, 1].includes(i) ? 0.0112 : 0.0079;
          joints.setMatrixAt(i, matrix.makeScale(wide, wide, wide).setPosition(point));
        });
        BONES.forEach(([a, b], i) => {
          way.copy(points[b]).sub(points[a]);
          middle.copy(points[a]).add(points[b]).multiplyScalar(0.5);
          const length = way.length();
          turn.setFromUnitVectors(UP, way.divideScalar(length || 1));
          bones.setMatrixAt(i, matrix.compose(middle, turn, size.set(THICK(a, b), length, THICK(a, b))));
        });
        // Two skins over the palm, a little apart
        way.copy(points[5]).sub(points[0]).cross(middle.copy(points[17]).sub(points[0])).normalize().multiplyScalar(0.0085);
        PALM.forEach((joint, i) => {
          const { x, y, z } = points[joint];
          palmGeometry.attributes.position.setXYZ(i, x - way.x, y - way.y, z - way.z);
          palmGeometry.attributes.position.setXYZ(i + PALM.length, x + way.x, y + way.y, z + way.z);
        });
        palmGeometry.attributes.position.needsUpdate = true;
        palmGeometry.computeVertexNormals();
        joints.instanceMatrix.needsUpdate = true;
        bones.instanceMatrix.needsUpdate = true;
      }

      const from = points ? points[8].clone().add(points[4]).multiplyScalar(0.5) : pointer.origin;
      const to = end ?? pointer.origin.clone().addScaledVector(pointer.direction, 2);
      lineGeometry.attributes.position.setXYZ(0, from.x, from.y, from.z);
      lineGeometry.attributes.position.setXYZ(1, to.x, to.y, to.z);
      lineGeometry.attributes.position.needsUpdate = true;
      line.visible = Boolean(end);
      mark.visible = Boolean(end);
      if (end) {
        mark.position.copy(end);
        mark.lookAt(head);
        mark.scale.setScalar(end.distanceTo(head) * (pointer.pressed ? 0.0065 : 0.0105));
        mark.material.color.copy(pointer.pressed ? active : rest);
      }
    },
    hide() {
      group.visible = false;
    },
    dispose() {
      [joints, bones, palm, handle, line, mark].forEach((object) => object.geometry.dispose());
      [skin, line.material, mark.material].forEach((material) => material.dispose());
    },
  };
}
