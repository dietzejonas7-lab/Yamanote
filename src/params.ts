/**
 * URL parameters for testing:
 * - `?s=<metres>`: start position along the track.
 * - `?auto`: start with the autopilot switched on.
 * - `?shot`: screenshot mode for tools/shot.ts (no start overlay, no motion,
 *   sets `window.__yamanoteReady` once a few frames are rendered).
 * - `?outside`: start in the outside view.
 * - `?flowers`: the rear LED display shows the flower from the start.
 * - `?rear`: the outside view looks at the rear end of the train.
 * - `?doors`: screenshot mode: train and platform doors at the stop stand open.
 * - `?free` or `?free=<s>,<lateral>,<height>,<yaw°>,<pitch°>`: start with the
 *   free camera, optionally placed beside the track (lateral to the left,
 *   height above our rail, yaw turned left of ahead, pitch up).
 */
export interface AppParams {
  /** Start position along s; undefined = default start (first station). */
  startS: number | undefined;
  auto: boolean;
  shot: boolean;
  outside: boolean;
  flowers: boolean;
  rear: boolean;
  doors: boolean;
  free: boolean;
  /** Start pose of the free camera: s, lateral, height, yaw°, pitch°. */
  freePose: [number, number, number, number, number] | undefined;
}

export function parseParams(search: string): AppParams {
  const q = new URLSearchParams(search);
  const raw = q.get('s');
  const s = raw === null || raw.trim() === '' ? Number.NaN : Number(raw);
  return {
    startS: Number.isFinite(s) && s >= 0 ? s : undefined,
    auto: q.has('auto'),
    shot: q.has('shot'),
    outside: q.has('outside'),
    flowers: q.has('flowers'),
    rear: q.has('rear'),
    doors: q.has('doors'),
    free: q.has('free'),
    freePose: pose(q.get('free')),
  };
}

function pose(raw: string | null): AppParams['freePose'] {
  const v = (raw ?? '').split(',').map(Number);
  return v.length === 5 && v.every(Number.isFinite) ? (v as [number, number, number, number, number]) : undefined;
}
