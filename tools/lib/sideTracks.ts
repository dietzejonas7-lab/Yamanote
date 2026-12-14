/**
 * The other tracks beside ours (Keihin-Tōhoku, the outer loop, Chūō line, …)
 * as lateral offsets from our centreline, one value per metre of our s.
 * Only tracks on the same OSM layer as ours (same viaduct level) and within
 * SIDE_TRACK_MAX_M; tracks on other levels (Shinkansen, Ueno–Tokyo line,
 * lines crossing above or below) are left out until their heights are known
 * (PLACEHOLDER(side-track-levels), docs/OPEN_QUESTIONS.md).
 */
import type { SideTrack } from '../../src/world/routeData.ts';
import { catmullRomDensify, projectOnPolyline, type P2 } from './geom.ts';
import type { OsmIndex } from './osm.ts';

/** Tracks farther from ours than this are not part of the world (yet). */
export const SIDE_TRACK_MAX_M = 45;
/** Our own track's ways may be duplicated by others; offsets this small are ours. */
const OWN_TRACK_M = 0.6;
const round2 = (v: number) => Math.round(v * 100) / 100;

export interface SideTrackInput {
  idx: OsmIndex;
  toP2: (nodeId: number) => P2 | undefined;
  /** Our centreline sampled every metre, with its cumulative lengths. */
  points: readonly P2[];
  cum: readonly number[];
  length: number;
  /** Ways of our own track (left out). */
  ownWays: ReadonlySet<number>;
  /** OSM layer of our track at s. */
  layerAt: (s: number) => number;
}

/** One way as offsets at whole metres of s, or undefined when it does not run along our track. */
function wayOffsets(pts: P2[], input: SideTrackInput): { s0: number; offsets: number[] } | undefined {
  const dense = catmullRomDensify(pts, 1).points;
  const proj = dense.map((p) => projectOnPolyline(input.points, input.cum, p));
  // Must run along our track in one direction.
  const dir = Math.sign(proj[proj.length - 1]!.s - proj[0]!.s);
  if (dir === 0) return undefined;
  for (let i = 1; i < proj.length; i++) if ((proj[i]!.s - proj[i - 1]!.s) * dir <= 0) return undefined;
  const seq = dir > 0 ? proj : [...proj].reverse();
  const s0 = Math.ceil(seq[0]!.s);
  const s1 = Math.floor(seq[seq.length - 1]!.s);
  if (s1 < s0) return undefined;
  const offsets: number[] = [];
  let k = 0;
  for (let s = s0; s <= s1; s++) {
    while (seq[k + 1]!.s < s) k++;
    const a = seq[k]!;
    const b = seq[k + 1]!;
    const u = (s - a.s) / (b.s - a.s);
    offsets.push(round2(a.offset + (b.offset - a.offset) * u));
  }
  return { s0, offsets };
}

/** Splits a track where it leaves the band of SIDE_TRACK_MAX_M or comes onto our track. */
function clip(t: SideTrack): SideTrack[] {
  const out: SideTrack[] = [];
  let cur: SideTrack | undefined;
  t.offsets.forEach((o, i) => {
    const inside = Math.abs(o) <= SIDE_TRACK_MAX_M && Math.abs(o) > OWN_TRACK_M;
    if (!inside) {
      cur = undefined;
      return;
    }
    if (!cur) {
      cur = { ...t, s0: t.s0 + i, offsets: [] };
      out.push(cur);
    }
    cur.offsets.push(o);
  });
  return out.filter((c) => c.offsets.length >= 2);
}

/** Joins pieces that continue each other (end meets start at the same offset). */
function join(tracks: SideTrack[]): SideTrack[] {
  const sorted = [...tracks].sort((a, b) => a.s0 - b.s0);
  const out: SideTrack[] = [];
  for (const t of sorted) {
    // Pieces meet at the same s (shared whole metre) or one metre apart.
    const gapOf = (p: SideTrack) => t.s0 - (p.s0 + p.offsets.length - 1);
    const prev = out.find((p) => {
      const gap = gapOf(p);
      return (gap === 0 || gap === 1) && Math.abs(p.offsets[p.offsets.length - 1]! - t.offsets[0]!) < 0.05 + 0.25 * gap;
    });
    if (prev) {
      prev.offsets.push(...t.offsets.slice(1 - gapOf(prev)));
      prev.osmIds.push(...t.osmIds);
      if (t.name && !prev.name.split('/').includes(t.name)) prev.name = prev.name ? `${prev.name}/${t.name}` : t.name;
    } else out.push({ ...t, osmIds: [...t.osmIds], offsets: [...t.offsets] });
  }
  return out;
}

export function buildSideTracks(input: SideTrackInput): { tracks: SideTrack[]; report: string[] } {
  const pieces: SideTrack[] = [];
  let skippedLayer = 0;
  for (const w of input.idx.ways.values()) {
    const t = w.tags ?? {};
    if (t.railway !== 'rail' || input.ownWays.has(w.id)) continue;
    if (t.tunnel && t.tunnel !== 'no') continue;
    if ((t.name ?? '').includes('新幹線')) continue;
    const pts = w.nodes.map(input.toP2).filter((p): p is P2 => p !== undefined);
    if (pts.length < 2) continue;
    const mid = projectOnPolyline(input.points, input.cum, pts[Math.floor(pts.length / 2)]!);
    if (Math.abs(mid.offset) > SIDE_TRACK_MAX_M + 20 || mid.s <= 0 || mid.s >= input.length) continue;
    if (Number(t.layer ?? 0) !== input.layerAt(mid.s)) {
      skippedLayer++;
      continue;
    }
    const o = wayOffsets(pts, input);
    if (!o) continue;
    const piece: SideTrack = { name: t.name ?? '', osmIds: [w.id], s0: o.s0, offsets: o.offsets };
    if (t['railway:track_ref']) piece.trackRef = t['railway:track_ref'];
    pieces.push(...clip(piece));
  }
  const tracks = join(pieces);
  const metres = tracks.reduce((n, t) => n + t.offsets.length, 0);
  const report = [`side tracks: ${tracks.length} pieces, ${(metres / 1000).toFixed(1)} km (other layers left out: ${skippedLayer} ways)`];
  return { tracks, report };
}
