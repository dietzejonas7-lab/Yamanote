/**
 * Sound cues of the door cycle at a stop, read from the stop tracker frame by
 * frame. Plain numbers only; src/audio/ turns the cues into sounds.
 */
import { DOOR_CLOSING_S } from './doorMotion.ts';
import { DOOR_CLOSE_S, DWELL_S, type StopPhase, type StopTracker } from './stopTracker.ts';

/** chime: door chime; open/close: the leaves move; shut: the leaves meet. */
export type DoorCue = 'chime' | 'open' | 'close' | 'shut';

interface CueAt {
  phase: StopPhase;
  /** Seconds after the phase started. */
  at: number;
  cue: DoorCue;
}

// The chime sounds as the doors start to open and once before they close
// (JR East commuter trains, prüfen: door-chime).
const CUES: readonly CueAt[] = [
  { phase: 'doorsOpen', at: 0, cue: 'chime' },
  { phase: 'doorsOpen', at: 0, cue: 'open' },
  { phase: 'doorsClosing', at: 0, cue: 'chime' },
  { phase: 'doorsClosing', at: DOOR_CLOSE_S - DOOR_CLOSING_S, cue: 'close' },
  // 'ready' is entered only from 'doorsClosing' (or at the start, which is not an entry).
  { phase: 'ready', at: 0, cue: 'shut' },
];

export interface DoorCueCursor {
  phase: StopPhase;
  elapsed: number;
}

function elapsedIn(t: StopTracker): number {
  if (t.phase === 'doorsOpen') return DWELL_S - t.timer;
  if (t.phase === 'doorsClosing') return DOOR_CLOSE_S - t.timer;
  return 0;
}

export function createDoorCueCursor(t: StopTracker): DoorCueCursor {
  return { phase: t.phase, elapsed: elapsedIn(t) };
}

/** The cues passed since the last call, in order. */
export function pollDoorCues(cursor: DoorCueCursor, t: StopTracker): DoorCue[] {
  const elapsed = elapsedIn(t);
  const entered = t.phase !== cursor.phase;
  const out = CUES.filter(
    (c) => c.phase === t.phase && c.at <= elapsed && (entered || c.at > cursor.elapsed),
  ).map((c) => c.cue);
  cursor.phase = t.phase;
  cursor.elapsed = elapsed;
  return out;
}
