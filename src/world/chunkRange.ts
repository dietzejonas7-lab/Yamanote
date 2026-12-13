/** Which world chunks (fixed lengths along s) should exist around position s. */

/** Chunk length along s in metres. */
export const CHUNK_LENGTH_M = 250;
/** Keep chunks this far behind the camera (rear view, train length). */
export const KEEP_BEHIND_M = 300;
/** Build chunks this far ahead (matches the fog distance). */
export const KEEP_AHEAD_M = 1300;

export function chunkCount(trackLength: number, chunkLength: number = CHUNK_LENGTH_M): number {
  return Math.max(1, Math.ceil(trackLength / chunkLength));
}

export function chunkBounds(index: number, trackLength: number, chunkLength: number = CHUNK_LENGTH_M) {
  const s0 = index * chunkLength;
  return { s0, s1: Math.min(trackLength, s0 + chunkLength) };
}

/** Chunk indices needed at position s, nearest first (build order). */
export function wantedChunks(
  s: number,
  trackLength: number,
  chunkLength: number = CHUNK_LENGTH_M,
  behind: number = KEEP_BEHIND_M,
  ahead: number = KEEP_AHEAD_M,
): number[] {
  const last = chunkCount(trackLength, chunkLength) - 1;
  const first = Math.max(0, Math.floor((s - behind) / chunkLength));
  const end = Math.min(last, Math.floor((s + ahead) / chunkLength));
  const here = Math.min(last, Math.max(0, Math.floor(s / chunkLength)));
  const out: number[] = [];
  for (let i = first; i <= end; i++) out.push(i);
  return out.sort((a, b) => Math.abs(a - here) - Math.abs(b - here) || a - b);
}
