/**
 * The one-handle master controller on the driver's desk: where it sits and
 * how far its handle swings per notch. Plain numbers only (the cab model and
 * the game both read this file).
 *
 * Direction is known (JR East one-handle: pushed away from the driver =
 * brake, pulled back = power, like the touch lever in src/ui/masterController.ts).
 */
import { DESK_LIP_M, DESK_SURFACE_M } from './e235Cab.ts';
import { clampNotch, EB_NOTCH, type Notch } from './train.ts';

// PLACEHOLDER(e235-cab): plate and handle after the TF3 mod (≈), in the cab's
// x (left of the centre line) and d (behind the inside of the front wall).
/** Black controller plate let into the work surface: x range, d range. */
export const MC_PLATE_X_M: readonly [number, number] = [1.07, 1.34];
export const MC_PLATE_D_M: readonly [number, number] = [DESK_LIP_M - 0.24, DESK_LIP_M - 0.03];
/** Slot the handle moves in: centre x, half width, d range on the plate. */
export const MC_SLOT_X_M = 1.2;
export const MC_SLOT_HALF_WIDTH_M = 0.018;
export const MC_SLOT_D_M: readonly [number, number] = [0.48, 0.6];
/** Handle pivot under the plate: d, height above top of rail. */
export const MC_PIVOT_D_M = (MC_SLOT_D_M[0] + MC_SLOT_D_M[1]) / 2;
export const MC_PIVOT_Y_M = DESK_SURFACE_M - 0.06;
/** Handle: stem length from the pivot to the grip axis, grip length across. */
export const MC_STEM_M = 0.17;
export const MC_GRIP_M = 0.11;
/** Notch scale beside the slot (towards the cab centre): x, first mark (EB) d, spacing. */
export const MC_SCALE_X_M = 1.12;
export const MC_SCALE_D0_M = 0.475;
export const MC_SCALE_STEP_M = 0.012;

// PLACEHOLDER(mc-handle-angle): swing of the handle per notch; N upright.
export const MC_NOTCH_ANGLE_DEG = 5;


/**
 * Tilt of the handle in radians for a notch, positive = top towards the front
 * (brake side), negative = towards the driver (power side).
 */
export function masterHandleAngle(n: Notch): number {
  const c = clampNotch(n);
  return c === 0 ? 0 : (-c * MC_NOTCH_ANGLE_DEG * Math.PI) / 180;
}

/** d of the scale mark for a notch (EB nearest the front). */
export function scaleMarkD(n: Notch): number {
  return MC_SCALE_D0_M + (clampNotch(n) - EB_NOTCH) * MC_SCALE_STEP_M;
}
