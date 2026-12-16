/**
 * Station kit helper: boxes placed beside the track by s, lateral offset and
 * height, as instance matrices of one unit box.
 */
import { BoxGeometry, InstancedMesh, Matrix4, Quaternion, Vector3, type Material } from 'three';
import type { TrackPath } from './trackPath.ts';

const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);

/**
 * Box centred at (s, lateral, y above our rail level), size (across, up, along).
 * Local +x points left of our direction, +z along increasing s. `roll` turns it
 * about the track axis (+ lifts its left side), `pitch` about the lateral axis
 * (+ lowers its end towards increasing s).
 */
export function boxAt(path: TrackPath, s: number, lateral: number, y: number, size: [number, number, number], roll = 0, pitch = 0): Matrix4 {
  const q = path.sample(s);
  const rot = new Quaternion()
    .setFromAxisAngle(Y_AXIS, Math.atan2(q.dx, q.dz))
    .multiply(new Quaternion().setFromAxisAngle(Z_AXIS, roll))
    .multiply(new Quaternion().setFromAxisAngle(X_AXIS, pitch));
  return new Matrix4().compose(new Vector3(q.x + q.dz * lateral, q.y + y, q.z - q.dx * lateral), rot, new Vector3(...size));
}

export function instancedBoxes(list: readonly Matrix4[], material: Material): InstancedMesh {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.count = list.length;
  mesh.computeBoundingSphere();
  return mesh;
}
