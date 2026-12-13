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
  FRONT_TO_BOGIE_M,
} from '../sim/e235.ts';
import type { TrackPath, TrackSample } from './trackPath.ts';

export interface CabView {
  /** Driver's eye in world metres. */
  x: number;
  y: number;
  z: number;
  /** Unit direction of the car body axis (forward), x/z plane. */
  dx: number;
  dz: number;
}

const front: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
const rear: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };

/** Eye position and view direction for the front end of the train at `sFront`. */
export function cabView(path: TrackPath, sFront: number, out: CabView): CabView {
  const sBogie = sFront - FRONT_TO_BOGIE_M;
  path.sample(sBogie, front);
  path.sample(sBogie - BOGIE_CENTRE_DISTANCE_M, rear);
  const ex = front.x - rear.x;
  const ez = front.z - rear.z;
  const len = Math.hypot(ex, ez);
  const dx = len > 1e-6 ? ex / len : front.dx;
  const dz = len > 1e-6 ? ez / len : front.dz;
  // Along the body axis from the front bogie to the eye; left normal is (dz, -dx).
  const ahead = FRONT_TO_BOGIE_M - CAB_EYE_BEHIND_FRONT_M;
  const slope = (front.y - rear.y) / BOGIE_CENTRE_DISTANCE_M;
  out.x = front.x + dx * ahead + dz * CAB_EYE_LATERAL_M;
  out.z = front.z + dz * ahead - dx * CAB_EYE_LATERAL_M;
  out.y = front.y + slope * ahead + CAB_EYE_HEIGHT_M;
  out.dx = dx;
  out.dz = dz;
  return out;
}
