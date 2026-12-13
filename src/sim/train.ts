/**
 * 1D running dynamics of the E235 along the track kilometrage s.
 * Plain numbers only (no Three.js); advanced with the fixed step SIM_DT.
 */
import {
  BRAKE_NOTCHES,
  DESIGN_MAX_SPEED_MS,
  EMERGENCY_DECEL_MS2,
  MAX_SERVICE_DECEL_MS2,
  PASSENGER_MASS_KG,
  POWER_NOTCHES,
  RESISTANCE_A_MS2,
  RESISTANCE_C_PER_M,
  RESPONSE_TIME_S,
  START_ACCEL_MS2,
  TRACTION_POWER_W,
  TRAIN_MASS_KG,
} from './e235.ts';

const G_MS2 = 9.80665;

/**
 * Master controller position: 1…POWER_NOTCHES = P1…P5, 0 = N,
 * −1…−BRAKE_NOTCHES = B1…B7, EB_NOTCH = emergency brake.
 */
export type Notch = number;
export const EB_NOTCH: Notch = -(BRAKE_NOTCHES + 1);
export const MAX_POWER_NOTCH: Notch = POWER_NOTCHES;

export function clampNotch(n: Notch): Notch {
  return Math.max(EB_NOTCH, Math.min(MAX_POWER_NOTCH, Math.round(n)));
}

export function notchLabel(n: Notch): string {
  const c = clampNotch(n);
  if (c > 0) return `P${c}`;
  if (c === 0) return 'N';
  if (c === EB_NOTCH) return 'EB';
  return `B${-c}`;
}

export interface TrainState {
  /** Position of the front end of the train (m). */
  s: number;
  /** Speed (m/s), never negative. */
  v: number;
  /** Acceleration of the last step (m/s²). */
  a: number;
  /** Applied traction as a fraction of full traction (follows the notch with a lag). */
  traction: number;
  /** Applied brake deceleration (m/s², follows the notch with a lag). */
  brake: number;
}

export function createTrainState(s = 0): TrainState {
  return { s, v: 0, a: 0, traction: 0, brake: 0 };
}

/** Traction share requested by a notch (0…1). */
export function notchTraction(n: Notch): number {
  const c = clampNotch(n);
  return c > 0 ? c / POWER_NOTCHES : 0;
}

/** Brake deceleration requested by a notch (m/s²). */
export function notchBrake(n: Notch): number {
  const c = clampNotch(n);
  if (c >= 0) return 0;
  if (c === EB_NOTCH) return EMERGENCY_DECEL_MS2;
  return (-c / BRAKE_NOTCHES) * MAX_SERVICE_DECEL_MS2;
}

/** Running resistance as deceleration (m/s²) at speed v. */
export function resistance(v: number): number {
  return v > 0 ? RESISTANCE_A_MS2 + RESISTANCE_C_PER_M * v * v : 0;
}

/**
 * Full-notch traction as acceleration (m/s²) at speed v: constant up to the
 * speed where the motor power is reached, constant power above. The constant
 * part includes the resistance at standstill, so the net starting
 * acceleration on level track equals START_ACCEL_MS2. It is assumed to be
 * load-compensated (independent of the mass), the power part is not.
 */
export function fullTraction(v: number): number {
  if (v >= DESIGN_MAX_SPEED_MS) return 0;
  const start = START_ACCEL_MS2 + RESISTANCE_A_MS2;
  const mass = TRAIN_MASS_KG + PASSENGER_MASS_KG;
  return v > 0 ? Math.min(start, TRACTION_POWER_W / (mass * v)) : start;
}

/**
 * Advances the train by dt with the controller at `notch`.
 * `grade` = rise per metre in the direction of travel (positive = uphill).
 */
export function stepTrain(st: TrainState, notch: Notch, dt: number, grade = 0): void {
  const follow = 1 - Math.exp(-dt / RESPONSE_TIME_S);
  st.traction += (notchTraction(notch) - st.traction) * follow;
  st.brake += (notchBrake(notch) - st.brake) * follow;

  const a = st.traction * fullTraction(st.v) - st.brake - resistance(st.v) - G_MS2 * grade;
  // SIMPLIFIED: the train never rolls backwards; brakes and resistance hold it
  // at standstill (no reverse running in this simulator).
  const v = Math.max(0, st.v + a * dt);
  st.a = (v - st.v) / dt;
  st.v = v;
  st.s += v * dt;
}
