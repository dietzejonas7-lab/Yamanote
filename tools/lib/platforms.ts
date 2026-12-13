/** Platform outlines from OSM and their relation to the track. */
import { joinRings } from './chain.ts';
import { projectOnPolyline, type P2 } from './geom.ts';
import type { OsmIndex, Tags } from './osm.ts';

export interface PlatformShape {
  key: string;
  tags: Tags;
  /** Closed outline (first point not repeated) or, for open ways, the edge line. */
  points: P2[];
  closed: boolean;
}

function isPlatform(tags: Tags | undefined): boolean {
  return tags?.railway === 'platform' || tags?.public_transport === 'platform';
}

/** Collects platform areas (closed ways, multipolygon relations) and platform lines. */
export function collectPlatforms(idx: OsmIndex, toP2: (nodeId: number) => P2 | undefined): PlatformShape[] {
  const out: PlatformShape[] = [];
  const pts = (ids: number[]) => ids.map(toP2).filter((p): p is P2 => p !== undefined);
  for (const w of idx.ways.values()) {
    if (!isPlatform(w.tags) || w.nodes.length < 2) continue;
    const closed = w.nodes.length >= 4 && w.nodes[0] === w.nodes[w.nodes.length - 1];
    const p = pts(closed ? w.nodes.slice(0, -1) : w.nodes);
    out.push({ key: `way/${w.id}`, tags: w.tags ?? {}, points: p, closed });
  }
  for (const r of idx.relations.values()) {
    if (!isPlatform(r.tags) || !r.members) continue;
    const outer = r.members
      .filter((m) => m.type === 'way' && (m.role === 'outer' || m.role === '') && idx.ways.has(m.ref))
      .map((m) => idx.ways.get(m.ref)!);
    const rings = joinRings(outer);
    if (rings.length === 0) continue;
    // Platforms are single areas; keep the largest ring if several exist.
    const ring = rings.sort((a, b) => b.length - a.length)[0]!;
    out.push({ key: `relation/${r.id}`, tags: r.tags ?? {}, points: pts(ring.slice(0, -1)), closed: true });
  }
  return out;
}

export interface PlatformFit {
  s0: number;
  s1: number;
  /** Signed lateral offset with the smallest magnitude (positive = left). */
  nearestOffset: number;
  side: 'left' | 'right';
}

/** Projects the outline (sampled every `sampleM` along its edges) onto the track. */
export function fitPlatform(
  shape: PlatformShape,
  track: readonly P2[],
  trackCum: readonly number[],
  sampleM = 1,
): PlatformFit {
  const pts = shape.points;
  const edges = shape.closed ? pts.length : pts.length - 1;
  let s0 = Infinity;
  let s1 = -Infinity;
  let nearest = Infinity;
  let offsetSum = 0;
  let count = 0;
  for (let i = 0; i < edges; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / sampleM));
    for (let k = 0; k < n; k++) {
      const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
      const pr = projectOnPolyline(track, trackCum, p);
      s0 = Math.min(s0, pr.s);
      s1 = Math.max(s1, pr.s);
      if (Math.abs(pr.offset) < Math.abs(nearest)) nearest = pr.offset;
      offsetSum += pr.offset;
      count++;
    }
  }
  return { s0, s1, nearestOffset: nearest, side: offsetSum / Math.max(count, 1) >= 0 ? 'left' : 'right' };
}
