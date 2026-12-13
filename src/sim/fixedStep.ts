/**
 * Fixed-timestep driver for the simulation.
 *
 * The render loop runs at whatever rate the display offers (60/90/120 Hz),
 * the simulation always advances in steps of exactly `dt` seconds.
 * The returned alpha in [0, 1) lets the renderer interpolate between the
 * previous and the current simulation state.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

/** Simulation step in seconds. */
export const SIM_DT = 1 / 60;

/**
 * Longest real frame time that is fed into the simulation. Longer gaps
 * (tab in background, debugger pause) are dropped instead of being
 * simulated in one burst ("spiral of death").
 */
export const MAX_FRAME_SECONDS = 0.25;

/** Tolerance so that frames of exactly `dt` do not lose a step to rounding. */
const EPSILON = 1e-9;

export interface FixedStepper {
  /**
   * Feeds `frameSeconds` of real time, runs the step callback zero or more
   * times and returns the interpolation alpha in [0, 1).
   */
  advance(frameSeconds: number): number;
  /** Total number of steps run so far. */
  readonly stepCount: number;
}

export function createFixedStepper(
  step: (dt: number) => void,
  dt: number = SIM_DT,
  maxFrameSeconds: number = MAX_FRAME_SECONDS,
): FixedStepper {
  if (!(dt > 0)) throw new Error(`dt must be positive, got ${dt}`);
  let accumulator = 0;
  let stepCount = 0;

  return {
    advance(frameSeconds: number): number {
      const frame = Number.isFinite(frameSeconds) ? frameSeconds : 0;
      accumulator += Math.min(Math.max(frame, 0), maxFrameSeconds);
      while (accumulator + EPSILON >= dt) {
        step(dt);
        stepCount++;
        accumulator -= dt;
      }
      if (accumulator < 0) accumulator = 0;
      return accumulator / dt;
    },
    get stepCount() {
      return stepCount;
    },
  };
}
