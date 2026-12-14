/**
 * Windscreen wiper motion: switched on, the moving wipers sweep out and back
 * like car wipers; switched off they finish their stroke and park. Plain
 * numbers. Which wipers and which way: MOVING_WIPERS in src/sim/e235Front.ts.
 */

// PLACEHOLDER(wiper-motion): sweep angle and time for one stroke up and back.
export const WIPER_SWEEP_DEG = 80;
export const WIPER_CYCLE_S = 1.4;

export interface WiperState {
  on: boolean;
  /** Position within the current stroke, 0…1; 0 = parked. */
  phase: number;
}

export function createWiper(): WiperState {
  return { on: false, phase: 0 };
}

export function stepWiper(w: WiperState, dt: number): void {
  if (!w.on && w.phase === 0) return;
  w.phase += Math.max(0, dt) / WIPER_CYCLE_S;
  if (w.phase >= 1) w.phase = w.on ? w.phase % 1 : 0;
}

/** Angle away from the parked position (radians), smooth at both ends of the stroke. */
export function wiperAngle(w: WiperState): number {
  return ((1 - Math.cos(2 * Math.PI * w.phase)) / 2) * ((WIPER_SWEEP_DEG * Math.PI) / 180);
}
