/**
 * Line definition → RouteData (the game's track, stations, platforms and
 * side tracks), with checks that the result stays within the design values.
 */
import type { AlignmentElement, PlatformData, RouteData, SideTrack, StationData } from '../../src/world/routeData.ts';
import { stopPositionS } from '../../src/world/stopPositions.ts';
import { PLATFORM_EDGE_OFFSET_M } from '../../src/world/trackConstants.ts';
import { chainLength, resolve, sampleChain, type Element } from '../lib/alignGeom.ts';
import type { LineDefinition, TrackKey } from './definition.ts';
import { MIN_RADIUS_M, PASSING_CLEARANCE_M, PLATFORM_LENGTH_M, TRACK_SPACING_M } from './standards.ts';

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

  // Side tracks, one offset per metre over the whole line.
  const n = Math.floor(length) + 1;
  const sideTracks: SideTrack[] = def.tracks.map((t) => ({
    name: t.name,
    line: t.line,
    forward: t.forward,
    s0: 0,
    offsets: Array.from({ length: n }, (_, s) => round3(offsetFromKeys(t.keys, s))),
  }));
  for (const t of sideTracks) {
    for (let s = 5; s < n - 5; s++) {
      const k = (t.offsets[s + 5]! - 2 * t.offsets[s]! + t.offsets[s - 5]!) / 25;
      if (Math.abs(k) > 1 / MIN_RADIUS_M + EPS) {
        errors.push(`${t.name}: swings out tighter than R ${MIN_RADIUS_M} at s=${s}`);
        break;
      }
    }
  }
  for (let s = 0; s < n; s++) {
    const all = [0, ...sideTracks.map((t) => t.offsets[s]!)].sort((a, b) => a - b);
    for (let i = 1; i < all.length; i++)
      if (all[i]! - all[i - 1]! < TRACK_SPACING_M - 1e-3) {
        errors.push(`tracks closer than ${TRACK_SPACING_M} m at s=${s}`);
        s = n;
        break;
      }
  }

  // Stations and platforms.
  const E = PLATFORM_EDGE_OFFSET_M;
  const platforms: PlatformData[] = [];
  const stations: StationData[] = [];
  for (const st of def.stations) {
    const pl = st.platforms.map((p, i): PlatformData => ({
      id: `${st.id}-${i + 1}`,
      station: st.id,
      tracks: p.tracks,
      s0: st.s0,
      s1: st.s0 + PLATFORM_LENGTH_M,
      left: p.left,
      right: p.right,
    }));
    for (const p of pl) {
      for (let s = Math.floor(p.s0); s <= Math.ceil(p.s1); s++) {
        if (Math.abs(curvatureAt(s)) > EPS) {
          errors.push(`${p.id}: not on a straight at s=${s}`);
          break;
        }
        for (const o of [0, ...sideTracks.map((t) => t.offsets[s]!)]) {
          const atEdge = Math.abs(o - (p.left + E)) < 1e-3 || Math.abs(o - (p.right - E)) < 1e-3;
          const clear = o > p.left + PASSING_CLEARANCE_M - 1e-3 || o < p.right - PASSING_CLEARANCE_M + 1e-3;
          if (!atEdge && !clear) {
            errors.push(`${p.id}: track at offset ${o} runs into the platform at s=${s}`);
            s = Infinity;
            break;
          }
        }
      }
    }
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
  if (errors.length) throw new Error(`line definition invalid:\n  ${errors.join('\n  ')}`);

  const route: RouteData = {
    version: 5,
    id: def.id,
    line: def.line,
    stepM: STEP_M,
    length: round3(length),
    x: points.map((p) => round3(p.x)),
    z: points.map((p) => round3(p.z)),
    alignment,
    stations,
    platforms,
    sideTracks,
    ...(def.beyond ? { beyond: def.beyond } : {}),
  };
  return { route, report };
}
