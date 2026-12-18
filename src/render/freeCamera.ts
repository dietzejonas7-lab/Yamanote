/**
 * Free camera: fly anywhere to look at the stations and the train up close.
 * Drag on the picture to look around, the pad (src/ui/freeCamPad.ts) or the
 * keys (W A S D / arrows, Q E for down and up, Shift fast) to move.
 * Camera choices, not real-world values. No collisions.
 */

import type { TrackPath } from '../world/trackPath.ts';

const DEG = Math.PI / 180;
/** Walking pace at small deflection, flying pace at full (speed grows with the square). */
export const FREE_SPEED_M_S = 12;
export const FREE_CLIMB_M_S = 3;
const FAST = 4;
const LOOK_RAD_PER_PX = 0.005;
const PITCH_LIMIT = 85 * DEG;
/** Low enough to look down a stairwell, high enough for an overview. */
export const FREE_Y_RANGE_M: readonly [number, number] = [-4.5, 300];
const WHEEL_STEP_M = 0.01;

export interface FreeCam {
  x: number;
  y: number;
  z: number;
  /** Heading: 0 looks north (−z), positive turns left (towards −x). */
  yaw: number;
  /** Above the horizontal. */
  pitch: number;
}

/** Movement input, each −1…1: ahead, to the right, up. */
export interface FreeMove {
  forward: number;
  right: number;
  up: number;
  fast: boolean;
}

export function emptyFreeMove(): FreeMove {
  return { forward: 0, right: 0, up: 0, fast: false };
}

/** Unit view direction. */
export function freeLookDir(c: FreeCam): [number, number, number] {
  const h = Math.cos(c.pitch);
  return [-Math.sin(c.yaw) * h, Math.sin(c.pitch), -Math.cos(c.yaw) * h];
}

/** Yaw and pitch looking along (dx, dy, dz). */
export function lookAlong(c: FreeCam, dx: number, dy: number, dz: number): void {
  c.yaw = Math.atan2(-dx, -dz);
  c.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  clampFreeCam(c);
}

export function clampFreeCam(c: FreeCam): void {
  c.pitch = Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, c.pitch));
  c.y = Math.min(FREE_Y_RANGE_M[1], Math.max(FREE_Y_RANGE_M[0], c.y));
}

/** Moves the camera level with the ground (look up or down does not lift it). */
export function stepFreeCam(c: FreeCam, m: FreeMove, dt: number): void {
  const deflection = Math.min(1, Math.hypot(m.forward, m.right));
  const speed = FREE_SPEED_M_S * deflection * deflection * (m.fast ? FAST : 1);
  if (deflection > 0) {
    const f = m.forward / deflection;
    const r = m.right / deflection;
    const sy = Math.sin(c.yaw);
    const cy = Math.cos(c.yaw);
    // Ahead (−sin yaw, −cos yaw), right (cos yaw, −sin yaw).
    c.x += (-sy * f + cy * r) * speed * dt;
    c.z += (-cy * f - sy * r) * speed * dt;
  }
  c.y += m.up * FREE_CLIMB_M_S * (m.fast ? FAST : 1) * dt;
  clampFreeCam(c);
}

/** Drag on `el` turns the view while `active()` is true; the wheel moves ahead. */
export function attachFreeLook(el: HTMLElement, c: FreeCam, active: () => boolean): void {
  const pointers = new Map<number, { x: number; y: number }>();
  el.addEventListener('pointerdown', (e) => {
    if (!active()) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p || !active()) return;
    // Turn the head: drag right looks right, drag up looks up.
    c.yaw -= (e.clientX - p.x) * LOOK_RAD_PER_PX;
    c.pitch -= (e.clientY - p.y) * LOOK_RAD_PER_PX;
    p.x = e.clientX;
    p.y = e.clientY;
    clampFreeCam(c);
  });
  const end = (e: PointerEvent) => pointers.delete(e.pointerId);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener(
    'wheel',
    (e) => {
      if (!active()) return;
      e.preventDefault();
      const [dx, , dz] = freeLookDir(c);
      const h = Math.hypot(dx, dz) || 1;
      c.x -= (dx / h) * e.deltaY * WHEEL_STEP_M;
      c.z -= (dz / h) * e.deltaY * WHEEL_STEP_M;
    },
    { passive: false },
  );
}

const KEYS: Record<string, [keyof Pick<FreeMove, 'forward' | 'right' | 'up'>, number]> = {
  KeyW: ['forward', 1],
  ArrowUp: ['forward', 1],
  KeyS: ['forward', -1],
  ArrowDown: ['forward', -1],
  KeyD: ['right', 1],
  ArrowRight: ['right', 1],
  KeyA: ['right', -1],
  ArrowLeft: ['right', -1],
  KeyE: ['up', 1],
  PageUp: ['up', 1],
  KeyQ: ['up', -1],
  PageDown: ['up', -1],
};

/** Keyboard movement while `active()` is true (desktop). */
export function attachFreeKeys(target: Window, m: FreeMove, active: () => boolean): void {
  const held = new Set<string>();
  const apply = () => {
    m.forward = m.right = m.up = 0;
    for (const code of held) {
      const k = KEYS[code];
      if (k) m[k[0]] = Math.max(-1, Math.min(1, m[k[0]] + k[1]));
    }
  };
  target.addEventListener('keydown', (e) => {
    m.fast = e.shiftKey;
    if (!active() || !KEYS[e.code]) return;
    e.preventDefault();
    held.add(e.code);
    apply();
  });
  target.addEventListener('keyup', (e) => {
    m.fast = e.shiftKey;
    held.delete(e.code);
    if (active()) apply();
  });
  target.addEventListener('blur', () => {
    held.clear();
    apply();
  });
}

/** A free camera beside the track: at s, `lateral` to the left, `height` above our rail, turned `yawDeg` left of ahead. */
export function freeCamAt(path: TrackPath, s: number, lateral: number, height: number, yawDeg: number, pitchDeg: number): FreeCam {
  const q = path.sample(s);
  const c: FreeCam = { x: q.x + q.dz * lateral, y: q.y + height, z: q.z - q.dx * lateral, yaw: 0, pitch: 0 };
  lookAlong(c, q.dx, 0, q.dz);
  c.yaw += yawDeg * DEG;
  c.pitch = pitchDeg * DEG;
  clampFreeCam(c);
  return c;
}
