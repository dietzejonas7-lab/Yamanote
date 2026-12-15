/**
 * The other tracks beside ours (Keihin-Tōhoku, the outer loop, Chūō line, …)
 * as lateral offsets from our centreline, one value per metre of our s.
 * Only tracks on our OSM layer (±1 for bridge pieces, same viaduct level) and within
 * SIDE_TRACK_MAX_M; tracks on other levels (Shinkansen, Ueno–Tokyo line,
 * lines crossing above or below) are left out until their heights are known
 * (PLACEHOLDER(side-track-levels), docs/OPEN_QUESTIONS.md).
 */
import type { SideTrack } from '../../src/world/routeData.ts';
import { catmullRomDensify, projectOnPolyline, type P2 } from './geom.ts';
import type { OsmIndex } from './osm.ts';
import { minRelativeRadius, smoothTracks } from './sideTrackSmooth.ts';

/** Tracks farther from ours than this are not part of the world (yet). */
export const SIDE_TRACK_MAX_M = 45;
/** Our own track's ways may be duplicated by others; offsets this small are ours. */
const OWN_TRACK_M = 0.6;
/** A way must advance along our s by at least this share of its own length. */
const ALONG_SHARE = 0.5;
/** OSM layers of bridge ways on the same viaduct may differ from ours by one. */
const LAYER_TOLERANCE = 1;
/** A track ending this close beside another one branches off it (switch). */
const ATTACH_M = 1.5;
/**
 * Track centre distance at least between our track and a parallel one.
 * PLACEHOLDER(track-spacing-min): Japanese rule of thumb (vehicle gauge
 * width 3.0 m + 0.6 m), not checked against the real layout. OSM draws the
 * neighbouring tracks up to ±0.7 m off, sometimes only 2.7 m beside ours,
 * where the trains would touch.
 */
export const TRACK_SPACING_MIN_M = 3.6;
/** A track pushed out to TRACK_SPACING_MIN_M returns to its mapped line over this length per metre. */
const PUSH_RAMP_M_PER_M = 50;
/** Length over which the end is bent onto the track it branches off. */
const ATTACH_BLEND_M = 30;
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

/** Why a way was left out (for the build report). */
type DropReason = 'layer' | 'across' | 'short' | 'ours';

/**
 * One way as offsets at whole metres of s, or undefined when it does not run
 * along our track. Small backward steps (projection jitter in curves and at
 * the ends of our centreline) are skipped instead of dropping the whole way.
 */
function wayOffsets(pts: P2[], input: SideTrackInput): { s0: number; offsets: number[] } | undefined {
  const dense = catmullRomDensify(pts, 1).points;
  const proj = dense.map((p) => projectOnPolyline(input.points, input.cum, p));
  const dir = Math.sign(proj[proj.length - 1]!.s - proj[0]!.s);
  if (dir === 0) return undefined;
  const ordered = dir > 0 ? proj : [...proj].reverse();
  const seq = [ordered[0]!];
  for (const q of ordered) if (q.s > seq[seq.length - 1]!.s + 1e-6) seq.push(q);
  // Must run along our track, not across it.
  const wayLength = dense.length - 1;
  if (seq[seq.length - 1]!.s - seq[0]!.s < ALONG_SHARE * wayLength) return undefined;
  const s0 = Math.ceil(seq[0]!.s);
  const s1 = Math.floor(seq[seq.length - 1]!.s);
  if (s1 < s0) return undefined;
  const offsets: number[] = [];
  let k = 0;
  for (let s = s0; s <= s1; s++) {
    while (k < seq.length - 2 && seq[k + 1]!.s < s) k++;
    const a = seq[k]!;
    const b = seq[Math.min(k + 1, seq.length - 1)]!;
    const u = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
    offsets.push(round2(a.offset + (b.offset - a.offset) * u));
  }
  return { s0, offsets };
}

/**
 * Splits a track where it leaves the band of SIDE_TRACK_MAX_M. Tracks
 * branching off ours are kept right up to the switch; pieces lying wholly
 * on our track are duplicates of it and dropped.
 */
function clip(t: SideTrack): SideTrack[] {
  const out: SideTrack[] = [];
  let cur: SideTrack | undefined;
  t.offsets.forEach((o, i) => {
    if (Math.abs(o) > SIDE_TRACK_MAX_M) {
      cur = undefined;
      return;
    }
    if (!cur) {
      cur = { ...t, s0: t.s0 + i, offsets: [] };
      out.push(cur);
    }
    cur.offsets.push(o);
  });
  return out.filter((c) => c.offsets.length >= 2 && c.offsets.some((o) => Math.abs(o) > OWN_TRACK_M));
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

/**
 * Parallel tracks drawn closer to ours than TRACK_SPACING_MIN_M are pushed
 * out, with a smooth ramp. Tracks that branch off ours (switches,
 * crossovers) come close on purpose and are left as they are.
 */
function keepClear(tracks: SideTrack[]): SideTrack[] {
  for (const t of tracks) {
    if (t.offsets.some((o) => Math.abs(o) <= ATTACH_M)) continue;
    const push = t.offsets.map((o) => Math.max(0, TRACK_SPACING_MIN_M - Math.abs(o)));
    const step = 1 / PUSH_RAMP_M_PER_M;
    for (let i = 1; i < push.length; i++) push[i] = Math.max(push[i]!, push[i - 1]! - step);
    for (let i = push.length - 2; i >= 0; i--) push[i] = Math.max(push[i]!, push[i + 1]! - step);
    t.offsets = t.offsets.map((o, i) => round2(o + Math.sign(o) * push[i]!));
  }
  return tracks;
}

/**
 * Switches: a track that starts or ends right beside another one (ours or a
 * side track) branches off it. The small residual of our fitted centreline
 * against the OSM switch node is bent out over ATTACH_BLEND_M, so the
 * diverging track starts exactly on the other one.
 */
function attachEnds(tracks: SideTrack[]): SideTrack[] {
  const offsetOf = (t: SideTrack, s: number) => (s >= t.s0 && s < t.s0 + t.offsets.length ? t.offsets[s - t.s0] : undefined);
  for (const t of tracks) {
    const n = t.offsets.length;
    for (const atStart of [true, false]) {
      const s = atStart ? t.s0 : t.s0 + n - 1;
      const own = t.offsets[atStart ? 0 : n - 1]!;
      const others = [0, ...tracks.filter((u) => u !== t).map((u) => offsetOf(u, s))].filter((o): o is number => o !== undefined);
      const target = others.reduce((a, b) => (Math.abs(b - own) < Math.abs(a - own) ? b : a));
      const d = target - own;
      if (Math.abs(d) > ATTACH_M || Math.abs(d) < 0.01) continue;
      const m = Math.min(ATTACH_BLEND_M, n - 1);
      for (let i = 0; i <= m; i++) {
        const k = atStart ? i : n - 1 - i;
        t.offsets[k] = round2(t.offsets[k]! + d * (1 - i / m));
      }
    }
  }
  return tracks;
}

export function buildSideTracks(input: SideTrackInput): { tracks: SideTrack[]; report: string[] } {
  const pieces: SideTrack[] = [];
  const dropped: Record<DropReason, number> = { layer: 0, across: 0, short: 0, ours: 0 };
  const debug: string[] = [];
  const drop = (r: DropReason, w: { id: number }, s: number, o: number) => {
    dropped[r]++;
    debug.push(`  ${r.padEnd(6)} way ${w.id} s=${s.toFixed(0)} offset=${o.toFixed(1)}`);
  };
  for (const w of input.idx.ways.values()) {
    const t = w.tags ?? {};
    if (t.railway !== 'rail' || input.ownWays.has(w.id)) continue;
    if (t.tunnel && t.tunnel !== 'no') continue;
    // Shinkansen (other level): by name, and unnamed crossovers by gauge.
    if ((t.name ?? '').includes('新幹線') || t.gauge === '1435' || t.highspeed === 'yes') continue;
    const pts = w.nodes.map(input.toP2).filter((p): p is P2 => p !== undefined);
    if (pts.length < 2) continue;
    // The nearest node beside our route decides whether the way is near us at all.
    const beside = pts
      .map((p) => projectOnPolyline(input.points, input.cum, p))
      .filter((q) => q.s > 0 && q.s < input.length);
    if (beside.length === 0) continue;
    const near = beside.reduce((a, b) => (Math.abs(b.offset) < Math.abs(a.offset) ? b : a));
    if (Math.abs(near.offset) > SIDE_TRACK_MAX_M) continue;
    if (Math.abs(Number(t.layer ?? 0) - input.layerAt(near.s)) > LAYER_TOLERANCE) {
      drop('layer', w, near.s, near.offset);
      continue;
    }
    const o = wayOffsets(pts, input);
    if (!o) {
      drop('across', w, near.s, near.offset);
      continue;
    }
    const piece: SideTrack = { name: t.name ?? '', osmIds: [w.id], s0: o.s0, offsets: o.offsets };
    if (t['railway:track_ref']) piece.trackRef = t['railway:track_ref'];
    const kept = clip(piece);
    if (kept.length === 0) drop(o.offsets.every((v) => Math.abs(v) <= OWN_TRACK_M) ? 'ours' : 'short', w, near.s, near.offset);
    pieces.push(...kept);
  }
  const tracks = attachEnds(smoothTracks(attachEnds(keepClear(join(pieces))), ATTACH_M));
  const metres = tracks.reduce((n, t) => n + t.offsets.length, 0);
  const why = (Object.keys(dropped) as DropReason[]).map((r) => `${r} ${dropped[r]}`).join(', ');
  const radius = Math.min(...tracks.map(minRelativeRadius));
  const report = [
    `side tracks: ${tracks.length} pieces, ${(metres / 1000).toFixed(1)} km (ways left out: ${why}); ` +
      `smallest radius relative to our track ${radius.toFixed(0)} m`,
  ];
  if (process.env.SIDE_TRACK_DEBUG) report.push(...debug);
  return { tracks, report };
}
