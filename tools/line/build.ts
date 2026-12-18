/**
 * Line definition → RouteData (the game's track, stations, platforms and
 * side tracks), with checks that the result stays within the design values.
 */
import type { AlignmentElement, OtherStationData, PlatformData, RouteData, SideTrack, StationData } from '../../src/world/routeData.ts';
import { stopPositionS } from '../../src/world/stopPositions.ts';
import { PLATFORM_EDGE_OFFSET_M } from '../../src/world/trackConstants.ts';
import { chainLength, resolve, sampleChain, type Element } from '../lib/alignGeom.ts';
import type { LineDefinition, PlatformDefinition } from './definition.ts';
import { buildSideTracks } from './sideTracksBuild.ts';
import { offsetAt, trackOffsetsAt } from '../../src/world/sideTracks.ts';
import { MIN_RADIUS_M, PASSING_CLEARANCE_M, PLATFORM_LENGTH_M } from './standards.ts';

const STEP_M = 1;
const round3 = (v: number) => Math.round(v * 1000) / 1000;
const EPS = 1e-6;

function elements(def: LineDefinition): Element[] {
  const out: Element[] = [];
  for (const p of def.alignment) {
    if (p.kind === 'straight') out.push({ kind: 'straight', length: p.length, kappa: 0 });
    else {
      out.push({ kind: 'transition', length: p.transition, kappa: 0 });
      out.push({ kind: 'arc', length: p.arc, kappa: 1 / p.radius });
      out.push({ kind: 'transition', length: p.transition, kappa: 0 });
    }
  }
  return out;
}

export function buildLine(def: LineDefinition): { route: RouteData; report: string[] } {
  const errors: string[] = [];
  const report: string[] = [];
  const els = elements(def);
  const chain = { start: { x: 0, z: 0, phi: def.heading }, elements: els };
  const length = chainLength(chain);
  const points = sampleChain(chain, STEP_M);
  const segs = resolve(els);
  let s0 = 0;
  const alignment: AlignmentElement[] = els.map((e, i) => {
    const a: AlignmentElement = { kind: e.kind, s0: round3(s0), length: e.length, k0: segs[i]!.k0, k1: segs[i]!.k1 };
    s0 += e.length;
    if (Math.max(Math.abs(a.k0), Math.abs(a.k1)) > 1 / MIN_RADIUS_M + EPS) errors.push(`curve at s=${a.s0} tighter than R ${MIN_RADIUS_M}`);
    return a;
  });
  const curvatureAt = (s: number) => {
    const a = alignment.find((e) => s >= e.s0 && s <= e.s0 + e.length);
    return a ? a.k0 + ((a.k1 - a.k0) * (s - a.s0)) / a.length : 0;
  };
  report.push(`track: ${length.toFixed(1)} m, ${alignment.filter((e) => e.kind === 'arc').length} curves`);

  const sideTracks = buildSideTracks(def, length, errors);

  // Stations and platforms.
  const E = PLATFORM_EDGE_OFFSET_M;
  const platforms: PlatformData[] = [];
  const stations: StationData[] = [];
  const toPlatforms = (id: string, s0: number, defs: PlatformDefinition[]) => {
    const pl = defs.map((p, i): PlatformData => ({ id: `${id}-${i + 1}`, station: id, tracks: p.tracks, s0, s1: s0 + PLATFORM_LENGTH_M, left: p.left, right: p.right }));
    for (const p of pl) checkPlatform(p, sideTracks, curvatureAt, errors);
    return pl;
  };
  for (const st of def.stations) {
    const pl = toPlatforms(st.id, st.s0, st.platforms);
    const ours = pl[st.ours]!;
    if (Math.abs(ours.right - E) > 1e-3 && Math.abs(ours.left + E) > 1e-3) errors.push(`${st.id}: platform ${ours.id} is not at our track`);
    platforms.push(...pl);
    const station: StationData = {
      id: st.id,
      nameJa: st.nameJa,
      nameKana: st.nameKana,
      nameEn: st.nameEn,
      track: st.track,
      stopS: 0,
      platform: ours.id,
    };
    station.stopS = round3(stopPositionS(station, platforms));
    stations.push(station);
    report.push(
      `${st.id} ${st.nameJa} (${st.nameEn}): platforms s ${ours.s0}–${ours.s1}, ${pl.length} platform(s), ` +
        `ours on the ${ours.right >= 0 ? 'left' : 'right'}, stop s=${station.stopS}`,
    );
  }
  const otherStations: OtherStationData[] = (def.otherStations ?? []).map((st) => {
    const pl = toPlatforms(st.id, st.s0, st.platforms);
    // Every platform has a track of the station's line along one of its edges.
    for (const p of pl) {
      const served = sideTracks.some((t) => {
        const o = t.line === st.line ? offsetAt(t, (p.s0 + p.s1) / 2) : undefined;
        return o !== undefined && (Math.abs(o - (p.left + E)) < 1e-3 || Math.abs(o - (p.right - E)) < 1e-3);
      });
      if (!served) errors.push(`${p.id}: no ${st.line} track along its edges`);
    }
    report.push(`${st.id} ${st.nameJa} (${st.nameEn}), ${st.line} line: platforms s ${st.s0}–${st.s0 + PLATFORM_LENGTH_M}, ${pl.length} platform(s)`);
    const { s0: _s0, platforms: _p, ...rest } = st;
    return { ...rest, platforms: pl };
  });
  if (errors.length) throw new Error(`line definition invalid:\n  ${errors.join('\n  ')}`);

  const route: RouteData = {
    version: 6,
    id: def.id,
    line: def.line,
    stepM: STEP_M,
    length: round3(length),
    x: points.map((p) => round3(p.x)),
    z: points.map((p) => round3(p.z)),
    alignment,
    stations,
    platforms,
    otherStations,
    sideTracks,
    ...(def.parallelLine ? { parallelLine: def.parallelLine } : {}),
    ...(def.beyond ? { beyond: def.beyond } : {}),
  };
  return { route, report };
}

/** A platform lies on a straight of ours, and every track either runs along one of its edges or keeps clear of it. */
function checkPlatform(p: PlatformData, sideTracks: SideTrack[], curvatureAt: (s: number) => number, errors: string[]): void {
  const E = PLATFORM_EDGE_OFFSET_M;
  for (let s = Math.floor(p.s0); s <= Math.ceil(p.s1); s++) {
    if (Math.abs(curvatureAt(s)) > EPS) {
      errors.push(`${p.id}: not on a straight at s=${s}`);
      return;
    }
    for (const o of trackOffsetsAt(sideTracks, s)) {
      const atEdge = Math.abs(o - (p.left + E)) < 1e-3 || Math.abs(o - (p.right - E)) < 1e-3;
      const clear = o > p.left + PASSING_CLEARANCE_M - 1e-3 || o < p.right - PASSING_CLEARANCE_M + 1e-3;
      if (!atEdge && !clear) {
        errors.push(`${p.id}: track at offset ${o} runs into the platform at s=${s}`);
        return;
      }
    }
  }
}
