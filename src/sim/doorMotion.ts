/**
 * How far the doors are open while the train stands at a stop (0 closed,
 * 1 open), from the stop tracker's door phases. Train doors and platform
 * doors move together. Plain numbers only.
 */
import { DOOR_CLOSE_S, DWELL_S, type StopTracker } from './stopTracker.ts';

// PLACEHOLDER(door-motion): opening and closing time of the E235 doors and
// the platform doors; the close phase starts with the chime, then the doors move.
export const DOOR_OPENING_S = 2.5;
export const DOOR_CLOSING_S = 3;

/** Ease in and out. */
function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export function doorOpenness(t: StopTracker): number {
  if (t.phase === 'doorsOpen') return smooth((DWELL_S - t.timer) / DOOR_OPENING_S);
  if (t.phase === 'doorsClosing') return 1 - smooth((DOOR_CLOSE_S - t.timer - (DOOR_CLOSE_S - DOOR_CLOSING_S)) / DOOR_CLOSING_S);
  return 0;
}
