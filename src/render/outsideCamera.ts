/**
 * Outside view: a camera orbiting the lead car, turned with the train.
 * One finger (or the mouse) drags it round, two fingers (or the wheel) zoom.
 * Camera choices, not real-world values.
 */
import type { CarFrame } from '../world/carBody.ts';

const DEG = Math.PI / 180;
export const OUTSIDE_DIST_RANGE_M: readonly [number, number] = [6, 150];
export const OUTSIDE_PITCH_RANGE_RAD: readonly [number, number] = [2 * DEG, 80 * DEG];
/** Point looked at, in the lead car's model axes: above the floor, ahead of the centre. */
const TARGET_UP_M = 2.0;
const TARGET_AHEAD_M = 4.0;
const DRAG_RAD_PER_PX = 0.006;

export interface OrbitState {
  /** Around the train from straight ahead, positive towards its left side. */
  azimuth: number;
  /** Above the horizontal. */
  pitch: number;
  distance: number;
}

/** Front three-quarter view from the right: the platforms of our stops are on the left. */
export function defaultOrbit(): OrbitState {
  return { azimuth: -35 * DEG, pitch: 12 * DEG, distance: 20 };
}

export function clampOrbit(o: OrbitState): void {
  o.pitch = Math.min(OUTSIDE_PITCH_RANGE_RAD[1], Math.max(OUTSIDE_PITCH_RANGE_RAD[0], o.pitch));
  o.distance = Math.min(OUTSIDE_DIST_RANGE_M[1], Math.max(OUTSIDE_DIST_RANGE_M[0], o.distance));
}

/** Camera position and target in world metres for the lead car frame. */
export function orbitPose(
  o: OrbitState,
  frame: CarFrame,
  pos: [number, number, number],
  target: [number, number, number],
): void {
  const [ox, oy, oz] = frame.origin;
  const [fx, , fz] = frame.forward;
  const [lx, , lz] = frame.left;
  const fh = Math.hypot(fx, fz) || 1;
  target[0] = ox + (fx / fh) * TARGET_AHEAD_M;
  target[1] = oy + TARGET_UP_M;
  target[2] = oz + (fz / fh) * TARGET_AHEAD_M;
  const h = Math.cos(o.pitch) * o.distance;
  const ca = Math.cos(o.azimuth);
  const sa = Math.sin(o.azimuth);
  pos[0] = target[0] + h * (ca * (fx / fh) + sa * lx);
  pos[1] = target[1] + Math.sin(o.pitch) * o.distance;
  pos[2] = target[2] + h * (ca * (fz / fh) + sa * lz);
}

/** Drag and pinch on `el` change `o` while `active()` is true. */
export function attachOrbitInput(el: HTMLElement, o: OrbitState, active: () => boolean): void {
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  el.addEventListener('pointerdown', (e) => {
    if (!active()) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
    pinch = spread();
  });
  el.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p || !active()) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 1) {
      o.azimuth -= dx * DRAG_RAD_PER_PX;
      o.pitch += dy * DRAG_RAD_PER_PX;
    } else {
      const now = spread();
      if (pinch > 0 && now > 0) o.distance *= pinch / now;
      pinch = now;
    }
    clampOrbit(o);
  });
  const end = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    pinch = spread();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener(
    'wheel',
    (e) => {
      if (!active()) return;
      e.preventDefault();
      o.distance *= Math.exp(e.deltaY * 0.001);
      clampOrbit(o);
    },
    { passive: false },
  );
}
