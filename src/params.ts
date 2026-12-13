/**
 * URL parameters for testing:
 * - `?s=<metres>`: start position along the track.
 * - `?shot`: screenshot mode for tools/shot.ts (no start overlay, no motion,
 *   sets `window.__yamanoteReady` once a few frames are rendered).
 */
export interface AppParams {
  /** Start position along s; undefined = default start (first station). */
  startS: number | undefined;
  shot: boolean;
}

export function parseParams(search: string): AppParams {
  const q = new URLSearchParams(search);
  const raw = q.get('s');
  const s = raw === null || raw.trim() === '' ? Number.NaN : Number(raw);
  return {
    startS: Number.isFinite(s) && s >= 0 ? s : undefined,
    shot: q.has('shot'),
  };
}
