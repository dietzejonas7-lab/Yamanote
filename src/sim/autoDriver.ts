/**
 * Autopilot for one run to a stop (optional, switched on in the HUD):
 * full power to a cruise speed, coasting, then braking with the notch whose
 * deceleration best matches the remaining distance. Plain numbers only.
 */
import { BRAKE_NOTCHES, MAX_SERVICE_DECEL_MS2, RESPONSE_TIME_S } from './e235.ts';
import { MAX_POWER_NOTCH, type Notch, type TrainState } from './train.ts';

// GAMEPLAY: autopilot driving style, not a timetable or a real driver's profile.
export const AUTO_CRUISE_MS = 80 / 3.6;
/** Braking starts once this share of the maximum service brake is needed. */
export const AUTO_BRAKE_START_SHARE = 0.7;
/** Brake notch held while standing. */
export const AUTO_HOLD_NOTCH: Notch = -BRAKE_NOTCHES;

const BRAKE_STEP_MS2 = MAX_SERVICE_DECEL_MS2 / BRAKE_NOTCHES;
/** In brake steps; above 0.5 so the notch does not flicker between two steps. */
const NOTCH_HYSTERESIS = 0.8;

export type DrivePhase = 'power' | 'coast' | 'brake' | 'stopped';

export interface AutoDriver {
  targetS: number;
  phase: DrivePhase;
  notch: Notch;
}

export function createAutoDriver(targetS: number): AutoDriver {
  return { targetS, phase: 'power', notch: 0 };
}

/** Deceleration needed to stop the front exactly at the target (m/s²). */
export function requiredDecel(v: number, dist: number): number {
  if (v <= 0) return 0;
  return dist > 0.01 ? (v * v) / (2 * dist) : Infinity;
}

/** Picks the notch for this step and returns it (also stored in d.notch). */
export function autoDrive(d: AutoDriver, st: TrainState): Notch {
  const dist = d.targetS - st.s;
  if (d.phase !== 'brake' && d.phase !== 'stopped') {
    // Look ahead by the brake build-up time so the brake is not late.
    const need = requiredDecel(st.v, dist - st.v * RESPONSE_TIME_S);
    if (need >= AUTO_BRAKE_START_SHARE * MAX_SERVICE_DECEL_MS2) d.phase = 'brake';
  }
  switch (d.phase) {
    case 'power':
      if (st.v >= AUTO_CRUISE_MS) d.phase = 'coast';
      d.notch = d.phase === 'power' ? MAX_POWER_NOTCH : 0;
      break;
    case 'coast':
      d.notch = 0;
      break;
    case 'brake': {
      if (st.v === 0) {
        d.phase = 'stopped';
        d.notch = AUTO_HOLD_NOTCH;
        break;
      }
      const steps = requiredDecel(st.v, dist) / BRAKE_STEP_MS2;
      const current = -d.notch;
      // Hysteresis: keep the notch while it is within NOTCH_HYSTERESIS of the need.
      if (current < 1 || Math.abs(steps - current) > NOTCH_HYSTERESIS) {
        d.notch = -Math.max(1, Math.min(BRAKE_NOTCHES, Math.round(steps)));
      }
      break;
    }
    case 'stopped':
      d.notch = AUTO_HOLD_NOTCH;
      break;
  }
  return d.notch;
}
