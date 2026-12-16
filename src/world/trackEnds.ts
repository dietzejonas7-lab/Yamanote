/**
 * Ends of the side tracks that do not run the whole line: an end where the
 * track meets another one is a switch (the track branches off there), any
 * other end inside the line is a buffer stop. Engine-free; used by the line
 * generator (checks) and the game (point machines, buffer stops).
 */
import type { SideTrack } from './routeData.ts';
import { offsetAt, sideTrackEnd } from './sideTracks.ts';

/** Offsets closer than this count as the same track. */
const JOIN_TOLERANCE_M = 0.01;

export interface TrackEnd {
  track: SideTrack;
  /** Our s of the end. */
  s: number;
  /** Lateral offset of the end (positive = left of ours). */
  offset: number;
  /** +1: the track runs on towards increasing s from here (its start), −1: its end. */
  dir: 1 | -1;
  kind: 'switch' | 'buffer';
  /** For a switch: the track it branches off (undefined = ours). */
  parent?: SideTrack;
}

export function trackEnds(tracks: readonly SideTrack[], lineLength: number): TrackEnd[] {
  const out: TrackEnd[] = [];
  for (const t of tracks) {
    const ends = [
      { s: t.s0, dir: 1 as const },
      { s: sideTrackEnd(t), dir: -1 as const },
    ];
    for (const { s, dir } of ends) {
      if (s <= 0 || s >= Math.floor(lineLength)) continue; // runs on beyond the built line
      const offset = offsetAt(t, s)!;
      let kind: TrackEnd['kind'] = 'buffer';
      let parent: SideTrack | undefined;
      if (Math.abs(offset) < JOIN_TOLERANCE_M) kind = 'switch';
      else {
        parent = tracks.find((o) => o !== t && Math.abs((offsetAt(o, s) ?? Infinity) - offset) < JOIN_TOLERANCE_M);
        if (parent) kind = 'switch';
      }
      out.push({ track: t, s, offset, dir, kind, ...(parent ? { parent } : {}) });
    }
  }
  return out;
}
