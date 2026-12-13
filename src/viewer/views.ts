/** Fixed camera views of the model viewer; pure math, no DOM. */

export type ViewName = 'front' | 'side' | 'quarter';

export const VIEWS: [ViewName, string][] = [
  ['quarter', 'Schräg'],
  ['side', 'Seite'],
  ['front', 'Vorn'],
];

/**
 * Direction from the model towards the camera (model axes: +z front,
 * +x left in the direction of travel, y up), not normalised.
 */
const DIRECTIONS: Record<ViewName, [number, number, number]> = {
  front: [0, 0.12, 1],
  side: [-1, 0.15, 0], // from the open track side, the platform is behind
  quarter: [1, 0.4, 1.3],
};

export function parseView(value: string | null): ViewName {
  return value === 'front' || value === 'side' || value === 'quarter' ? value : 'quarter';
}

/** Unit vector from the target to the camera. */
export function viewDirection(view: ViewName): [number, number, number] {
  const [x, y, z] = DIRECTIONS[view];
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/**
 * Camera distance at which a sphere of `radius` fits the view, given the
 * vertical field of view (degrees) and the aspect ratio (width / height).
 */
export function fitDistance(radius: number, verticalFovDeg: number, aspect: number): number {
  const vHalf = (verticalFovDeg * Math.PI) / 360;
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);
  return radius / Math.sin(Math.min(vHalf, hHalf));
}
