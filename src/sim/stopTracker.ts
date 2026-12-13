/**
 * Station stops: which stop the train heads for, whether it stopped within
 * the tolerance, and the doors while it stands there. Plain numbers only;
 * stop positions are positions of the train front.
 */

// Real stop accuracy at the Yamanote platform doors: ±350 mm (car door
// 1300 mm, platform door 2000 mm; Wikipedia ja E231系 500番台, see
// docs/E235_DIMENSIONS.md). Overshooting by more counts as a missed stop
// (GAMEPLAY: no reversing back to the stop).
export const STOP_TOLERANCE_M = 0.35;
// GAMEPLAY: door times and rating steps (see OPEN_QUESTIONS stop-tolerance).
export const DOOR_OPEN_DELAY_S = 2;
export const DWELL_S = 15;
export const DOOR_CLOSE_S = 4;
const RATINGS: [number, string][] = [
  [0.1, 'Perfekt'],
  [0.2, 'Gut'],
  [STOP_TOLERANCE_M, 'OK'],
];

/**
 * approach: heading for stops[index]; arrived → doorsOpen → doorsClosing →
 * ready (doors closed, may depart); done: no stop left.
 */
export type StopPhase = 'approach' | 'arrived' | 'doorsOpen' | 'doorsClosing' | 'ready' | 'done';

export interface StopResult {
  index: number;
  /** s − stop position: positive = too far, negative = too short. */
  error: number;
}

export interface StopTracker {
  /** Stop positions of the train front, increasing. */
  readonly stops: readonly number[];
  index: number;
  phase: StopPhase;
  /** Remaining time of the current door phase. */
  timer: number;
  /** Index of the last stop passed without stopping, −1 if none since the last stop made. */
  missed: number;
  /** The last stop made (kept until the next one). */
  result: StopResult | null;
}

export function rateStop(error: number): string {
  return RATINGS.find(([limit]) => Math.abs(error) <= limit)?.[1] ?? '';
}

/** Starts at `s`; a train created at a stop stands there with the doors closed. */
export function createStopTracker(stops: readonly number[], s: number): StopTracker {
  let index = stops.findIndex((stop) => stop >= s - STOP_TOLERANCE_M);
  if (index < 0) index = stops.length;
  const atStop = index < stops.length && Math.abs(stops[index]! - s) <= STOP_TOLERANCE_M;
  const phase: StopPhase = index >= stops.length ? 'done' : atStop ? 'ready' : 'approach';
  return { stops, index, phase, timer: 0, missed: -1, result: null };
}

/** True while the doors are not closed and locked: traction is cut off. */
export function doorsLocked(t: StopTracker): boolean {
  return t.phase === 'arrived' || t.phase === 'doorsOpen' || t.phase === 'doorsClosing';
}

/** True while the train stands at stops[index] (any phase after arriving). */
export function atStop(t: StopTracker): boolean {
  return doorsLocked(t) || t.phase === 'ready';
}

function next(t: StopTracker): void {
  t.index++;
  t.phase = t.index < t.stops.length ? 'approach' : 'done';
}

/** Call after every simulation step with the new position and speed. */
export function updateStopTracker(t: StopTracker, s: number, v: number, dt: number): void {
  t.timer -= dt;
  switch (t.phase) {
    case 'approach': {
      const stop = t.stops[t.index]!;
      if (v === 0 && Math.abs(s - stop) <= STOP_TOLERANCE_M) {
        t.phase = 'arrived';
        t.timer = DOOR_OPEN_DELAY_S;
        t.result = { index: t.index, error: s - stop };
        t.missed = -1;
      } else if (s > stop + STOP_TOLERANCE_M) {
        t.missed = t.index;
        next(t);
      }
      break;
    }
    case 'arrived':
      if (t.timer <= 0) [t.phase, t.timer] = ['doorsOpen', DWELL_S];
      break;
    case 'doorsOpen':
      if (t.timer <= 0) [t.phase, t.timer] = ['doorsClosing', DOOR_CLOSE_S];
      break;
    case 'doorsClosing':
      if (t.timer <= 0) t.phase = 'ready';
      break;
    case 'ready':
      if (v > 0) next(t);
      break;
    case 'done':
      break;
  }
}
