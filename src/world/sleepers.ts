/**
 * Where the sleepers of all tracks of our level go, engine-free.
 *
 * Sleepers sit on one global grid along our s. Where tracks come closer than
 * a sleeper allows (switches, crossovers, diamonds), they share one long
 * sleeper under all of them, as in a real turnout, instead of each track
 * laying its own sleepers through the others.
 */
import type { SideTrack } from './routeData.ts';
import { offsetAt, sideTrackEnd } from './sideTracks.ts';
import { SLEEPER_LENGTH_M, SLEEPER_SPACING_M } from './trackConstants.ts';

/** Tracks whose centrelines are closer than this share their sleepers. */
export const SHARED_SLEEPER_GAP_M = SLEEPER_LENGTH_M + 0.4;

export interface SleeperPlace {
  /** Our s. */
  s: number;
  /** Lateral offset of the sleeper's middle from our centreline (positive = left). */
  offset: number;
  length: number;
  /** Turn against our heading, as d(offset)/ds: square to the straightest track on it. */
  slope: number;
}

/** Sleeper positions on a global grid along s (chunk borders do not shift them). */
export function sleeperStations(s0: number, s1: number): number[] {
  const first = Math.ceil(s0 / SLEEPER_SPACING_M - 0.5);
  const last = Math.ceil(s1 / SLEEPER_SPACING_M - 0.5) - 1;
  const out: number[] = [];
  for (let k = first; k <= last; k++) out.push((k + 0.5) * SLEEPER_SPACING_M);
  return out;
}

function slopeAt(t: SideTrack, s: number): number {
  const end = sideTrackEnd(t);
  const a = Math.max(t.s0, s - 0.5);
  const b = Math.min(end, s + 0.5);
  return b > a ? (offsetAt(t, b)! - offsetAt(t, a)!) / (b - a) : 0;
}

/** Sleepers of our track and the side tracks in [s0, s1). */
export function sleeperLayout(tracks: readonly SideTrack[], s0: number, s1: number): SleeperPlace[] {
  const near = tracks.filter((t) => t.s0 < s1 && sideTrackEnd(t) >= s0);
  const out: SleeperPlace[] = [];
  for (const s of sleeperStations(s0, s1)) {
    const on = [{ o: 0, slope: 0 }];
    for (const t of near) {
      const o = offsetAt(t, s);
      if (o !== undefined) on.push({ o, slope: slopeAt(t, s) });
    }
    on.sort((a, b) => a.o - b.o);
    let first = 0;
    for (let i = 1; i <= on.length; i++) {
      if (i < on.length && on[i]!.o - on[i - 1]!.o < SHARED_SLEEPER_GAP_M) continue;
      const group = on.slice(first, i);
      const lo = group[0]!.o;
      const hi = group[group.length - 1]!.o;
      const straightest = group.reduce((a, b) => (Math.abs(b.slope) < Math.abs(a.slope) ? b : a));
      out.push({ s, offset: (lo + hi) / 2, length: hi - lo + SLEEPER_LENGTH_M, slope: straightest.slope });
      // A lone track swinging out steeply runs further than our s: sleepers in between.
      const steps = group.length === 1 ? Math.round(Math.hypot(1, straightest.slope)) : 1;
      const t = near.find((n) => offsetAt(n, s) === lo);
      for (let k = 1; t && k < steps; k++) {
        const sk = s + (k * SLEEPER_SPACING_M) / steps;
        const o = offsetAt(t, sk);
        if (o !== undefined) out.push({ s: sk, offset: o, length: SLEEPER_LENGTH_M, slope: slopeAt(t, sk) });
      }
      first = i;
    }
  }
  return out;
}
