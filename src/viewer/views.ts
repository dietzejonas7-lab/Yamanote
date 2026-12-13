/** Fixed camera views of the model viewer; pure math, no DOM. */

export type ViewName = 'front' | 'side' | 'quarter' | 'detail' | 'rear';
type Vec = [number, number, number];

export const VIEWS: [ViewName, string][] = [
  ['quarter', 'Schräg'],
  ['side', 'Seite'],
  ['front', 'Vorn'],
  ['detail', 'Nah'],
  ['rear', 'Hinten'],
];

/**
 * Direction from the model towards the camera (model axes: +z front,
 * +x left in the direction of travel, y up), not normalised.
 */
const DIRECTIONS: Record<ViewName, Vec> = {
  front: [0, 0.12, 1],
  side: [-1, 0.15, 0], // from the open track side, the platform is behind
  quarter: [1, 0.4, 1.3],
  detail: [-1, 0.3, 1.25],
  rear: [-1, 0.55, -1.1],
};
/** The close-ups show this much of the front or rear end (viewer choice). */
const DETAIL_LENGTH_M = 4.5;
/** Free space around the subject (viewer choice). */
const MARGIN = 1.06;

export function parseView(value: string | null): ViewName {
  return VIEWS.some(([v]) => v === value) ? (value as ViewName) : 'quarter';
}

/** Unit vector from the target to the camera. */
export function viewDirection(view: ViewName): Vec {
  const [x, y, z] = DIRECTIONS[view];
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

function cross(a: Vec, b: Vec): Vec {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec, b: Vec): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unit(a: Vec): Vec {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
}

export interface Framing {
  target: Vec;
  /** Distance of the camera from the target along the view direction. */
  distance: number;
}

/**
 * Camera target and distance so that the whole box (min, max corners) is in
 * the picture, for a vertical field of view (degrees) and an aspect ratio
 * (width / height). The close-ups frame only the front or the rear end.
 */
export function frameView(min: Vec, max: Vec, view: ViewName, verticalFovDeg: number, aspect: number): Framing {
  const lo: Vec = [...min];
  const hi: Vec = [...max];
  if (view === 'detail') lo[2] = Math.max(min[2], max[2] - DETAIL_LENGTH_M);
  if (view === 'rear') hi[2] = Math.min(max[2], min[2] + DETAIL_LENGTH_M);
  const target: Vec = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const d = viewDirection(view);
  const right = unit(cross([0, 1, 0], d));
  const up = cross(d, right);
  const tanV = Math.tan((verticalFovDeg * Math.PI) / 360);
  const tanH = tanV * aspect;
  let distance = 0;
  for (let i = 0; i < 8; i++) {
    const c: Vec = [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]];
    const r: Vec = [c[0] - target[0], c[1] - target[1], c[2] - target[2]];
    const along = dot(r, d);
    distance = Math.max(distance, along + (MARGIN * Math.abs(dot(r, right))) / tanH);
    distance = Math.max(distance, along + (MARGIN * Math.abs(dot(r, up))) / tanV);
  }
  return { target, distance };
}

export interface CameraOverride {
  position: Vec;
  target: Vec;
  /** Vertical field of view of the visible picture, degrees. */
  fov?: number;
}

/**
 * Free camera from `?cam=px,py,pz,tx,ty,tz[,fov]` (model metres), to set up
 * the same view as a reference photo. Null if absent or malformed.
 */
export function parseCamera(value: string | null): CameraOverride | null {
  if (!value) return null;
  const n = value.split(',').map(Number);
  if ((n.length !== 6 && n.length !== 7) || n.some((v) => !Number.isFinite(v))) return null;
  const override: CameraOverride = { position: [n[0]!, n[1]!, n[2]!], target: [n[3]!, n[4]!, n[5]!] };
  if (n.length === 7 && n[6]! > 1 && n[6]! < 120) override.fov = n[6]!;
  return override;
}
