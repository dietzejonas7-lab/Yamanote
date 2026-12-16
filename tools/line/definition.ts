/**
 * The invented line: a piece of a Yamanote-like ring on a viaduct with three
 * invented stations. Our track (inner loop) is the reference; the outer loop
 * and a parallel line pair run beside it as offsets.
 *
 * Track order left → right in our direction of travel (Japan runs on the
 * left): parallel line (our direction) | ours | outer loop | parallel line
 * (other direction), 4 m apart. At every station the parallel line swings
 * out on sine ramps (tools/line/build.ts) around two island platforms, one
 * per direction (pairedIslands).
 */
import { ISLAND_WIDTH_M, PLATFORM_LENGTH_M, TRACK_SPACING_M } from './standards.ts';
import { PLATFORM_EDGE_OFFSET_M as E } from '../../src/world/trackConstants.ts';
import type { StationName } from '../../src/world/routeData.ts';

export type AlignmentPiece =
  | { kind: 'straight'; length: number }
  /** radius > 0 turns left; transitions (clothoids) before and after the arc. */
  | { kind: 'curve'; radius: number; arc: number; transition: number };

/** Offset of a side track at s; between keys it changes along a sine ramp. */
export interface TrackKey {
  s: number;
  offset: number;
}

export interface TrackDefinition {
  name: string;
  line: 'yamanote' | 'parallel';
  forward: boolean;
  keys: TrackKey[];
}

export interface PlatformDefinition {
  tracks: string;
  left: number;
  right: number;
}

export interface StationDefinition {
  id: string;
  nameJa: string;
  nameKana: string;
  nameEn: string;
  /** Start of the platforms along our s. */
  s0: number;
  /** Track number of ours. */
  track: string;
  platforms: PlatformDefinition[];
  /** Index into platforms: the one at our track. */
  ours: number;
}

export interface LineDefinition {
  id: string;
  line: { nameJa: string; nameEn: string };
  /** Heading of our track at s = 0 (radians, 0 = east, π/2 = north). */
  heading: number;
  alignment: AlignmentPiece[];
  tracks: TrackDefinition[];
  stations: StationDefinition[];
  /** Stations beyond the ends of the built line, named on the station signs. */
  beyond?: { before?: StationName; after?: StationName };
}

const D = TRACK_SPACING_M;
/** Island between two tracks: their distance. */
const ISLAND = ISLAND_WIDTH_M + 2 * E;

// Station sections (platform start s); every platform is PLATFORM_LENGTH_M long.
const S1 = 300;
const S2 = 1350;
const S3 = 2600;
/** The parallel line swings out over this length before and after a station. */
const RAMP = 150;
/** The ramp ends this far before the platform starts and begins this far after it ends. */
const RAMP_GAP = 20;

/**
 * Keys of a parallel-line track: `base` between stations, `station` along
 * every platform (with its ramps).
 */
function parallelKeys(base: number, station: number): TrackKey[] {
  const keys: TrackKey[] = [];
  for (const s0 of [S1, S2, S3]) {
    const a = s0 - RAMP_GAP;
    const b = s0 + PLATFORM_LENGTH_M + RAMP_GAP;
    if (a - RAMP > 0) keys.push({ s: a - RAMP, offset: base });
    keys.push({ s: Math.max(0, a), offset: station }, { s: b, offset: station }, { s: b + RAMP, offset: base });
  }
  return keys;
}

/**
 * Direction-paired station (like the real Yamanote and Keihin-Tōhoku lines
 * between Tamachi and Tabata): an island for each direction, our track and
 * the parallel line in our direction share one, the outer loop and the
 * parallel line in the other direction the other. Tracks 1–4 left → right.
 */
function pairedIslands(): PlatformDefinition[] {
  return [
    { tracks: '1;2', left: ISLAND - E, right: E },
    { tracks: '3;4', left: -D - E, right: -D - ISLAND + E },
  ];
}

export const LINE: LineDefinition = {
  id: 'yamanote-invented-1',
  line: { nameJa: '山手線', nameEn: 'Yamanote Line' },
  heading: Math.PI / 2,
  alignment: [
    { kind: 'straight', length: 700 },
    { kind: 'curve', radius: 600, arc: 220, transition: 80 },
    { kind: 'straight', length: 720 },
    { kind: 'curve', radius: -500, arc: 240, transition: 90 },
    { kind: 'straight', length: 880 },
  ],
  tracks: [
    { name: '外回り (outer loop)', line: 'yamanote', forward: false, keys: [{ s: 0, offset: -D }] },
    { name: '並行線 (parallel line, our direction)', line: 'parallel', forward: true, keys: parallelKeys(D, ISLAND) },
    { name: '並行線 (parallel line, other direction)', line: 'parallel', forward: false, keys: parallelKeys(-2 * D, -D - ISLAND) },
  ],
  stations: [
    { id: 'JY01', nameJa: '千代橋', nameKana: 'ちよばし', nameEn: 'Chiyobashi', s0: S1, track: '2', platforms: pairedIslands(), ours: 0 },
    { id: 'JY02', nameJa: '花見坂', nameKana: 'はなみざか', nameEn: 'Hanamizaka', s0: S2, track: '2', platforms: pairedIslands(), ours: 0 },
    { id: 'JY03', nameJa: '青葉町', nameKana: 'あおばちょう', nameEn: 'Aobacho', s0: S3, track: '2', platforms: pairedIslands(), ours: 0 },
  ],
  // Next station after the built line (also in the train's destination display).
  beyond: { after: { id: 'JY04', nameJa: '若松', nameKana: 'わかまつ', nameEn: 'Wakamatsu' } },
};
