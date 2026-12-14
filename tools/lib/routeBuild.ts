/**
 * Builds the playable route (track centreline, stops, stations, platforms)
 * from the raw OSM corridor data. Returns the data plus a short report.
 */
import { enuToWorld } from '../../src/geo/enu.ts';
import { ORIGIN } from '../../src/geo/origin.ts';
import { projection } from '../../src/geo/project.ts';
import type { PlatformData, RouteData, StationData, StopData, WaySpan } from '../../src/world/routeData.ts';
import { chainWays, type Chain } from './chain.ts';
import { chainLength, sampleChain } from './alignGeom.ts';
import {
  ALIGNMENT_TOLERANCE_M,
  alignmentElements,
  curveReport,
  fitAlignment,
  straightLineDeviation,
} from './alignment.ts';
import { maxAbs, rms } from './alignFit.ts';
import { cumulativeLengths, dist, projectOnPolyline, radiusAt, type P2 } from './geom.ts';
import type { OsmIndex, OsmWay } from './osm.ts';
import { collectPlatforms, fitPlatform } from './platforms.ts';
import type { RouteStation } from './stations.ts';
import { buildSideTracks } from './sideTracks.ts';

const STEP_M = 1;
/** Platforms closer than this (outline to centreline) count as "at our track". */
const ADJACENT_MAX_M = 3;
/** Other platforms are kept as context (grey boxes) up to this distance. */
const CONTEXT_MAX_M = 40;
const round3 = (v: number) => Math.round(v * 1000) / 1000;

export interface BuildOptions {
  id: string;
  relationId: number;
  stations: readonly RouteStation[];
  osmBase: string | null;
}

/** The longest run of chained member ways of a route relation inside the corridor. */
export function relationTrack(idx: OsmIndex, relationId: number): { memberWays: OsmWay[]; chains: Chain[]; chain: Chain } {
  const rel = idx.relations.get(relationId);
  if (!rel?.members) throw new Error(`relation ${relationId} with members not in data`);
  const memberWays = rel.members
    .filter((m) => m.type === 'way' && idx.ways.has(m.ref))
    .map((m) => idx.ways.get(m.ref)!);
  const chains = chainWays(memberWays);
  const chain = chains.reduce<Chain | undefined>(
    (best, c) => (!best || c.nodes.length > best.nodes.length ? c : best),
    undefined,
  );
  if (!chain) throw new Error('no member ways of the route relation in the corridor');
  return { memberWays, chains, chain };
}

export function buildRoute(idx: OsmIndex, opt: BuildOptions): { route: RouteData; report: string[] } {
  const report: string[] = [];
  const rel = idx.relations.get(opt.relationId);
  if (!rel?.members) throw new Error(`relation ${opt.relationId} with members not in data`);
  const toP2 = (id: number): P2 | undefined => {
    const n = idx.nodes.get(id);
    return n ? enuToWorld(projection.forward(n)) : undefined;
  };

  // 1. Chain the member ways present in the corridor; keep the longest run.
  const { memberWays, chains, chain } = relationTrack(idx, opt.relationId);
  report.push(`relation ${rel.id} "${rel.tags?.['name:en'] ?? rel.tags?.name}": ` +
    `${memberWays.length} ways in corridor → ${chains.length} chain(s), using ${chain.spans.length} ways`);

  // 2. Centreline: straights, transition curves and arcs fitted to the OSM
  //    nodes, sampled every metre. All s values are measured by projecting
  //    the OSM nodes onto this line.
  const nodePts = chain.nodes.map((id) => {
    const p = toP2(id);
    if (!p) throw new Error(`node ${id} missing`);
    return p;
  });
  const fit = fitAlignment(nodePts);
  const length = chainLength(fit.chain);
  const points = sampleChain(fit.chain, STEP_M);
  const cum = cumulativeLengths(points);
  const sAtNode = nodePts.map((p) => projectOnPolyline(points, cum, p).s);
  report.push(`track: ${length.toFixed(1)} m, ${chain.nodes.length} OSM nodes → ${points.length} samples`);
  report.push(...fit.log.map((l) => `  ${l}`), ...curveReport(fit.chain));
  report.push(`  ${radiusReport(points, cum, length)}`);

  // 3. Way spans with the tags needed later (height profile, speed limits).
  const ways: WaySpan[] = chain.spans.map((sp) => {
    const t = idx.ways.get(sp.wayId)?.tags ?? {};
    const span: WaySpan = { osmId: sp.wayId, s0: round3(sAtNode[sp.from]!), s1: round3(sAtNode[sp.to]!), layer: Number(t.layer ?? 0) };
    if (t.bridge) span.bridge = t.bridge;
    if (t.maxspeed && Number.isFinite(Number(t.maxspeed))) span.maxspeedKmh = Number(t.maxspeed);
    if (t['railway:track_ref']) span.trackRef = t['railway:track_ref'];
    return span;
  });
  const speeds = [...new Set(ways.map((w) => w.maxspeedKmh ?? '-'))].join(', ');
  const layers = [...new Set(ways.map((w) => w.layer))].join(', ');
  report.push(`  maxspeed tags: ${speeds} km/h; layers: ${layers}`);

  // 4. Stops of the relation, located on the chain.
  const stops: StopData[] = [];
  for (const m of rel.members) {
    if (m.type !== 'node' || !m.role.startsWith('stop')) continue;
    const node = idx.nodes.get(m.ref);
    if (!node) continue;
    const i = chain.nodes.indexOf(m.ref);
    const s = i >= 0 ? sAtNode[i]! : projectOnPolyline(points, cum, toP2(m.ref)!).s;
    stops.push({ osmNode: m.ref, name: node.tags?.name ?? '?', s: round3(s) });
  }
  stops.sort((a, b) => a.s - b.s);
  report.push(`stops: ${stops.map((s) => `${s.name} s=${s.s.toFixed(1)}`).join(' → ')}`);

  // 5. Platforms near the track.
  const trackLayerAt = (s: number) => ways.find((w) => s >= w.s0 && s <= w.s1)?.layer ?? 0;
  const platforms: PlatformData[] = [];
  for (const shape of collectPlatforms(idx, toP2)) {
    if (shape.points.length < 2 || !nearTrack(shape.points, points, CONTEXT_MAX_M)) continue;
    const fit = fitPlatform(shape, points, cum);
    const layer = Number(shape.tags.layer ?? 0);
    const mid = (fit.s0 + fit.s1) / 2;
    if (Math.abs(fit.nearestOffset) > CONTEXT_MAX_M) continue;
    if (Math.abs(layer - trackLayerAt(mid)) > 1) continue; // e.g. Chūō-Sōbu platforms above Akihabara
    if (fit.s0 <= 0 || fit.s1 >= length) continue;
    const station = stops.find((st) => st.s >= fit.s0 - 50 && st.s <= fit.s1 + 50)?.name;
    const p: PlatformData = {
      osm: shape.key,
      adjacent: Math.abs(fit.nearestOffset) <= ADJACENT_MAX_M,
      s0: round3(fit.s0),
      s1: round3(fit.s1),
      side: fit.side,
      minOffset: round3(Math.abs(fit.nearestOffset)),
      layer,
      outline: shape.points.map((q) => [round3(q.x), round3(q.z)] as [number, number]),
    };
    if (shape.tags.ref) p.ref = shape.tags.ref;
    if (station) p.station = station;
    platforms.push(p);
  }
  platforms.sort((a, b) => a.s0 - b.s0 || a.minOffset - b.minOffset);
  report.push(`platforms kept: ${platforms.length} (${platforms.filter((p) => p.adjacent).length} at our track)`);

  // 6. Stations of the playable route, checked against OSM.
  const stations: StationData[] = [];
  for (const st of opt.stations) {
    const stop = stops.find((s) => s.name === st.nameJa);
    if (!stop) throw new Error(`stop ${st.nameJa} not found in relation`);
    const plat = platforms.find((p) => p.adjacent && p.s0 <= stop.s && p.s1 >= stop.s);
    const refs = plat?.ref?.split(';').map((r) => r.trim()) ?? [];
    const station: StationData = { ...st, stopS: stop.s };
    if (plat) station.platform = plat.osm;
    stations.push(station);
    report.push(
      `${st.id} ${st.nameEn}: stop s=${stop.s.toFixed(1)}; platform ${plat?.osm ?? 'NOT FOUND'} ref=${plat?.ref ?? '-'} ` +
        `(track ${st.track} ${refs.includes(st.track) ? '✓' : '✗'}), ${plat?.side ?? '-'} side, ` +
        `edge ${plat?.minOffset.toFixed(2) ?? '-'} m from centreline, s ${plat?.s0.toFixed(0)}–${plat?.s1.toFixed(0)} ` +
        `(${plat ? (plat.s1 - plat.s0).toFixed(0) : '-'} m along track)`,
    );
  }

  // 7. Is the track between neighbouring stations straight?
  for (let k = 1; k < stations.length; k++) {
    const a = stations[k - 1]!;
    const b = stations[k]!;
    const inBetween = alignmentElements(fit.chain).filter((e) => e.kind === 'arc' && e.s0 > a.stopS && e.s0 < b.stopS);
    const dev = straightLineDeviation(points, STEP_M, a.stopS, b.stopS);
    report.push(
      `${a.nameEn} → ${b.nameEn} (${(b.stopS - a.stopS).toFixed(0)} m): ${inBetween.length} curves; ` +
        `one straight line from stop to stop would be up to ${dev.toFixed(1)} m off the track`,
    );
  }

  // 8. The other tracks beside ours on the same level.
  const side = buildSideTracks({
    idx,
    toP2,
    points,
    cum,
    length,
    ownWays: new Set(chain.spans.map((sp) => sp.wayId)),
    layerAt: trackLayerAt,
  });
  report.push(...side.report);

  const route: RouteData = {
    version: 3,
    id: opt.id,
    origin: { lat: ORIGIN.lat, lon: ORIGIN.lon },
    source: { osmBase: opt.osmBase, relation: rel.id, license: 'ODbL 1.0 – © OpenStreetMap contributors' },
    stepM: STEP_M,
    length: round3(length),
    x: points.map((p) => round3(p.x)),
    z: points.map((p) => round3(p.z)),
    alignment: {
      toleranceM: ALIGNMENT_TOLERANCE_M,
      maxDeviationM: round3(maxAbs(fit.nodeOffsets)),
      rmsDeviationM: round3(rms(fit.nodeOffsets)),
      elements: alignmentElements(fit.chain),
    },
    ways,
    stops,
    stations,
    platforms,
    sideTracks: side.tracks,
  };
  return { route, report };
}

/** Smallest curve radius (over a ±10 m chord) as a plausibility check of the OSM geometry. */
function radiusReport(points: P2[], cum: number[], length: number): string {
  const parts: string[] = [];
  for (const h of [10, 50]) {
    let min = Infinity;
    let at = 0;
    for (let s = h; s <= length - h; s += 5) {
      const r = radiusAt(points, cum, s, h);
      if (r < min) {
        min = r;
        at = s;
      }
    }
    parts.push(`${min.toFixed(0)} m at s=${at} (±${h} m chord)`);
  }
  return `smallest radius: ${parts.join(', ')}`;
}

function nearTrack(shape: P2[], track: P2[], maxDist: number): boolean {
  for (const p of shape) {
    for (let i = 0; i < track.length; i += 10) {
      if (dist(p, track[i]!) < maxDist + 10) return true;
    }
  }
  return false;
}
