/**
 * URL parameters for testing:
 * - `?s=<metres>`: start position along the track.
 * - `?shot`: screenshot mode for tools/shot.ts (no start overlay, no motion,
 *   sets `window.__yamanoteReady` once a few frames are rendered).
 */
export interface AppParams {
  startS: number;
  shot: boolean;
}

export function parseParams(search: string): AppParams {
  const q = new URLSearchParams(search);
  const s = Number(q.get('s'));
  return {
    startS: Number.isFinite(s) && s >= 0 ? s : 0,
    shot: q.has('shot'),
  };
}
