/**
 * Smooths the side tracks so they bend like track, not like an OSM polyline.
 *
 * OSM draws tracks as straight pieces between nodes: kinks at every node and
 * diverging tracks that leave the other track at a sharp angle straight from
 * the switch node. Real track bends in curves, and a turnout leaves the
 * through track tangentially. Each offset profile is smoothed with a
 * Gaussian along s. At a switch the profile is first continued along the
 * track it branches off, so the smoothed track departs tangentially and its
 * switch moves a little towards the through track's side of the OSM node.
 *
 * PLACEHOLDER(turnout-geometry): real turnout types (8番, 10番, 12番 …) and
 * radii are unknown; SMOOTH_SIGMA_M gives about R ≈ 2.5 σ / angle (≈ 150 m
 * for a crossover at 1:8).
 */
import type { SideTrack } from '../../src/world/routeData.ts';

export const SMOOTH_SIGMA_M = 8;
const SPAN = Math.ceil(3 * SMOOTH_SIGMA_M);
/** Closer to the track it branches off than this, the branch is still on it. */
const ON_TRACK_M = 0.02;
/** Slope of a free end is taken over this many metres. */
const END_SLOPE_M = 5;

const round2 = (v: number) => Math.round(v * 100) / 100;

const KERNEL = (() => {
  const w = Array.from({ length: 2 * SPAN + 1 }, (_, i) => Math.exp(-((i - SPAN) ** 2) / (2 * SMOOTH_SIGMA_M ** 2)));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / sum);
})();

type OffsetFn = (s: number) => number | undefined;

function offsetFn(t: SideTrack): OffsetFn {
  return (s) => (s >= t.s0 && s < t.s0 + t.offsets.length ? t.offsets[s - t.s0] : undefined);
}

/** The track (ours = offset 0, or a side track) one end of t branches off, if any. */
export function parentAt(tracks: readonly SideTrack[], t: SideTrack, atStart: boolean, attachM: number): OffsetFn | undefined {
  const n = t.offsets.length;
  const s = atStart ? t.s0 : t.s0 + n - 1;
  const own = t.offsets[atStart ? 0 : n - 1]!;
  let best: OffsetFn | undefined = Math.abs(own) <= attachM ? () => 0 : undefined;
  let bestD = Math.abs(own);
  for (const u of tracks) {
    if (u === t) continue;
    const f = offsetFn(u);
    const o = f(s);
    if (o === undefined || Math.abs(o - own) > attachM || Math.abs(o - own) >= bestD) continue;
    best = f;
    bestD = Math.abs(o - own);
  }
  return best;
}

/** Smoothed copies of the tracks; ends at switches depart tangentially. */
export function smoothTracks(tracks: readonly SideTrack[], attachM: number): SideTrack[] {
  return tracks.map((t) => {
    const o = t.offsets;
    const n = o.length;
    const k = Math.min(END_SLOPE_M, n - 1);
    const slopeA = (o[k]! - o[0]!) / k;
    const slopeB = (o[n - 1]! - o[n - 1 - k]!) / k;
    const startParent = parentAt(tracks, t, true, attachM);
    const endParent = parentAt(tracks, t, false, attachM);
    // Continued SPAN metres beyond each end (walked) plus SPAN for the kernel.
    const E = 2 * SPAN;
    const lead: number[] = [];
    for (let j = E; j >= 1; j--) lead.push(startParent ? (startParent(t.s0 - j) ?? o[0]!) : o[0]! - slopeA * j);
    const tail: number[] = [];
    for (let j = 1; j <= E; j++) tail.push(endParent ? (endParent(t.s0 + n - 1 + j) ?? o[n - 1]!) : o[n - 1]! + slopeB * j);
    const ext = [...lead, ...o, ...tail];
    const at = (i: number) => KERNEL.reduce((sum, w, j) => sum + w * ext[i - SPAN + j]!, 0);
    let first = E;
    if (startParent) while (first > SPAN && Math.abs(at(first - 1) - ext[first - 1]!) > ON_TRACK_M) first--;
    let last = E + n - 1;
    if (endParent) while (last < E + n - 1 + SPAN && Math.abs(at(last + 1) - ext[last + 1]!) > ON_TRACK_M) last++;
    const offsets: number[] = [];
    for (let i = first; i <= last; i++) offsets.push(round2(at(i)));
    return { ...t, osmIds: [...t.osmIds], s0: t.s0 - (E - first), offsets };
  });
}

/** Smallest radius of a track relative to ours (from the offset's curvature over ±5 m). */
export function minRelativeRadius(t: SideTrack): number {
  const o = t.offsets;
  let max = 0;
  for (let i = 5; i < o.length - 5; i++) max = Math.max(max, Math.abs(o[i + 5]! - 2 * o[i]! + o[i - 5]!) / 25);
  return max > 0 ? 1 / max : Infinity;
}
