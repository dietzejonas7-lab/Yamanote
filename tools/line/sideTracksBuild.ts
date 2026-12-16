/**
 * Side tracks of the line definition → SideTrack offsets, with the checks:
 * swing radius, track spacing, and switches that branch off tangentially.
 * Inside a switch (the ramp where a partial track leaves or joins another
 * track) the tracks are of course closer than the track spacing.
 */
import type { SideTrack } from '../../src/world/routeData.ts';
import { offsetAt, sideTrackEnd } from '../../src/world/sideTracks.ts';
import { trackEnds } from '../../src/world/trackEnds.ts';
import type { LineDefinition, TrackKey } from './definition.ts';
import { MIN_RADIUS_M, TRACK_SPACING_M, TURNOUT_MIN_RADIUS_M } from './standards.ts';

const round3 = (v: number) => Math.round(v * 1000) / 1000;
const EPS = 1e-6;

/**
 * Offset at s from the keys: held before the first and after the last. In
 * between a sine ramp (curvature ∝ sin, zero at both ends), so the swing
 * starts and ends without a jump in curvature, like a track with transitions.
 */
export function offsetFromKeys(keys: readonly TrackKey[], s: number): number {
  if (s <= keys[0]!.s) return keys[0]!.offset;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!;
    const b = keys[i]!;
    if (s > b.s) continue;
    const t = (s - a.s) / (b.s - a.s);
    return a.offset + (b.offset - a.offset) * (t - Math.sin(2 * Math.PI * t) / (2 * Math.PI));
  }
  return keys[keys.length - 1]!.offset;
}

function slope(t: SideTrack | undefined, s: number): number {
  if (!t) return 0;
  const a = Math.max(t.s0, s - 1);
  const b = Math.min(sideTrackEnd(t), s + 1);
  return (offsetAt(t, b)! - offsetAt(t, a)!) / (b - a);
}

export function buildSideTracks(def: LineDefinition, length: number, errors: string[]): SideTrack[] {
  const last = Math.floor(length);
  const tracks: SideTrack[] = def.tracks.map((t) => {
    const from = t.from ?? 0;
    const to = t.to ?? last;
    return {
      name: t.name,
      line: t.line,
      forward: t.forward,
      s0: from,
      offsets: Array.from({ length: to - from + 1 }, (_, i) => round3(offsetFromKeys(t.keys, from + i))),
    };
  });

  // Swing radius relative to ours: partial tracks (switches, sidings) may be tighter.
  tracks.forEach((t, k) => {
    const partial = def.tracks[k]!.from !== undefined || def.tracks[k]!.to !== undefined;
    const limit = partial ? TURNOUT_MIN_RADIUS_M : MIN_RADIUS_M;
    for (let i = 5; i < t.offsets.length - 5; i++) {
      const c = (t.offsets[i + 5]! - 2 * t.offsets[i]! + t.offsets[i - 5]!) / 25;
      if (Math.abs(c) > 1 / limit + EPS) {
        errors.push(`${t.name}: swings out tighter than R ${limit} at s=${t.s0 + i}`);
        break;
      }
    }
  });

  // Switch zones: from a switch end to the next key, where closer tracks are allowed.
  const zones = new Map<SideTrack, [number, number][]>();
  for (const e of trackEnds(tracks, length)) {
    const keys = def.tracks[tracks.indexOf(e.track)]!.keys;
    if (e.kind !== 'switch') continue;
    if (Math.abs(slope(e.track, e.s) - slope(e.parent, e.s)) > 0.002) errors.push(`${e.track.name}: switch at s=${e.s} not tangential`);
    const other = e.dir === 1 ? keys.find((k) => k.s > e.s + EPS)?.s : [...keys].reverse().find((k) => k.s < e.s - EPS)?.s;
    const zone: [number, number] = [Math.min(e.s, other ?? e.s), Math.max(e.s, other ?? e.s)];
    zones.set(e.track, [...(zones.get(e.track) ?? []), zone]);
  }
  const inSwitch = (t: SideTrack | undefined, s: number) => !!t && (zones.get(t) ?? []).some(([a, b]) => s >= a && s <= b);

  for (let s = 0; s <= last; s++) {
    const all: { t?: SideTrack; o: number }[] = [{ o: 0 }];
    for (const t of tracks) {
      const o = offsetAt(t, s);
      if (o !== undefined) all.push({ t, o });
    }
    all.sort((a, b) => a.o - b.o);
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1]!;
      const b = all[i]!;
      if (b.o - a.o < TRACK_SPACING_M - 1e-3 && !inSwitch(a.t, s) && !inSwitch(b.t, s)) {
        errors.push(`tracks closer than ${TRACK_SPACING_M} m at s=${s}`);
        s = last + 1;
        break;
      }
    }
  }
  return tracks;
}
