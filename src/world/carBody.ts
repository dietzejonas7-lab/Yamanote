/**
 * Pose of the lead car body on the track. A real car body is not tangent to
 * the track: it is the straight line through its two bogie centres (the
 * chord), so in a curve the cab points slightly outwards and turns smoothly
 * instead of following every kink of the rails. Engine-free.
 */
import {
  BOGIE_CENTRE_DISTANCE_M,
  CAB_EYE_BEHIND_FRONT_M,
  CAB_EYE_HEIGHT_M,
  CAB_EYE_LATERAL_M,
  CAR_LENGTH_M,
  FRONT_TO_BOGIE_M,
} from '../sim/e235.ts';
import { FORMATION } from '../sim/e235Formation.ts';
import type { TrackPath, TrackSample } from './trackPath.ts';

export interface CabView {
  /** Driver's eye in world metres. */
  x: number;
  y: number;
  z: number;
  /** Unit direction of the car body axis (forward), x/z plane. */
  dx: number;
  dz: number;
  /**
   * Car-model frame of the lead car (origin on top of rail at the car centre;
   * model +x = left, +y = up, +z = forward), as world vectors.
   */
  body: CarFrame;
}

export interface CarFrame {
  origin: [number, number, number];
  left: [number, number, number];
  up: [number, number, number];
  forward: [number, number, number];
}

export function emptyCabView(): CabView {
  return {
    x: 0,
    y: 0,
    z: 0,
    dx: 0,
    dz: -1,
    body: { origin: [0, 0, 0], left: [-1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1] },
  };
}

type Vec3 = [number, number, number];

function set(v: Vec3, x: number, y: number, z: number): void {
  v[0] = x;
  v[1] = y;
  v[2] = z;
}

const front: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
const rear: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };

/**
 * Car-model frame of a car whose front end (coupling plane) is at `sFront`:
 * body axis through both bogie centres, pitched with the gradient.
 */
export function carFrame(path: TrackPath, sFront: number, out: CarFrame): CarFrame {
  const sBogie = sFront - FRONT_TO_BOGIE_M;
  path.sample(sBogie, front);
  path.sample(sBogie - BOGIE_CENTRE_DISTANCE_M, rear);
  const ex = front.x - rear.x;
  const ez = front.z - rear.z;
  const len = Math.hypot(ex, ez);
  const dx = len > 1e-6 ? ex / len : front.dx;
  const dz = len > 1e-6 ? ez / len : front.dz;
  const slope = (front.y - rear.y) / BOGIE_CENTRE_DISTANCE_M;
  const n = Math.hypot(1, slope);
  const { origin: o, left, up, forward: fw } = out;
  set(fw, dx / n, slope / n, dz / n);
  set(left, dz, 0, -dx);
  // up = forward × left
  set(up, fw[1] * left[2] - fw[2] * left[1], fw[2] * left[0] - fw[0] * left[2], fw[0] * left[1] - fw[1] * left[0]);
  const toCentre = BOGIE_CENTRE_DISTANCE_M / 2;
  set(o, front.x - fw[0] * toCentre, front.y - fw[1] * toCentre, front.z - fw[2] * toCentre);
  return out;
}

/** Car frame of the lead car, then the eye in it, for the front end of the train at `sFront`. */
export function cabView(path: TrackPath, sFront: number, out: CabView): CabView {
  const { origin: o, left, up, forward: fw } = carFrame(path, sFront, out.body);
  // The eye in model axes: lateral, height, distance ahead of the car centre.
  const lat = CAB_EYE_LATERAL_M;
  const h = CAB_EYE_HEIGHT_M;
  const ahead = CAR_LENGTH_M / 2 - CAB_EYE_BEHIND_FRONT_M;
  out.x = o[0] + left[0] * lat + up[0] * h + fw[0] * ahead;
  out.y = o[1] + left[1] * lat + up[1] * h + fw[1] * ahead;
  out.z = o[2] + left[2] * lat + up[2] * h + fw[2] * ahead;
  const h0 = Math.hypot(fw[0], fw[2]);
  out.dx = fw[0] / h0;
  out.dz = fw[2] / h0;
  return out;
}

export function emptyCarFrame(): CarFrame {
  return { origin: [0, 0, 0], left: [-1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1] };
}

/**
 * Frame of the last car of the train, turned round so that `forward` points
 * out of the rear end (for the outside view of the tail).
 */
export function rearEnd(path: TrackPath, sFront: number, out: CarFrame): CarFrame {
  carFrame(path, sFront - (FORMATION.length - 1) * CAR_LENGTH_M, out);
  for (const v of [out.forward, out.left]) {
    v[0] = -v[0];
    v[1] = -v[1];
    v[2] = -v[2];
  }
  return out;
}
