/** Small solids for running gear and roof equipment. */
import { BoxGeometry, BufferGeometry, CylinderGeometry, Matrix4, Vector3 } from 'three';

/** Axis-aligned box from min to max corner. */
export function boxFromTo(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BufferGeometry {
  const g = new BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** Box of cross-section w × h from point a to point b. */
export function beam(a: [number, number, number], b: [number, number, number], w: number, h: number): BufferGeometry {
  const va = new Vector3(...a);
  const vb = new Vector3(...b);
  const g = new BoxGeometry(w, h, va.distanceTo(vb));
  const m = new Matrix4().lookAt(va, vb, new Vector3(0, 1, 0));
  m.setPosition(va.clone().add(vb).multiplyScalar(0.5));
  g.applyMatrix4(m);
  return g;
}

/** Cylinder along x (wheels, axles), centred at (x, y, z). */
export function cylinderX(r: number, length: number, x: number, y: number, z: number, segments = 18): BufferGeometry {
  const g = new CylinderGeometry(r, r, length, segments);
  g.rotateZ(Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

/** Upright cylinder from y0 to y1 centred on (x, z). */
export function cylinderY(r: number, y0: number, y1: number, x: number, z: number, segments = 12): BufferGeometry {
  const g = new CylinderGeometry(r, r, y1 - y0, segments);
  g.translate(x, (y0 + y1) / 2, z);
  return g;
}

/** Round rod (or cone, r0 at a, r1 at b) from point a to point b. */
export function rod(a: [number, number, number], b: [number, number, number], r0: number, r1 = r0, segments = 10): BufferGeometry {
  const va = new Vector3(...a);
  const vb = new Vector3(...b);
  const g = new CylinderGeometry(r1, r0, va.distanceTo(vb), segments);
  // Cylinder axis is +y; turn it onto a → b.
  g.applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2));
  const m = new Matrix4().lookAt(vb, va, new Vector3(0, 1, 0));
  m.setPosition(va.clone().add(vb).multiplyScalar(0.5));
  g.applyMatrix4(m);
  return g;
}
