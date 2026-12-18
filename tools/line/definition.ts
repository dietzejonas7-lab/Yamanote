/**
 * The invented line: a piece of a Yamanote-like ring at ground level with three
 * invented stations. Our track (inner loop) is the reference; the outer loop
 * and a parallel line pair run beside it as offsets.
 *
 * Track order left → right in our direction of travel (Japan runs on the
 * left): parallel line (our direction) | ours | outer loop | parallel line
 * (other direction), 4 m apart, then a main-line pair for trains that pass
 * the stations without stopping (express trains), straight
 * throughout. At every station the parallel line swings out on sine ramps
 * (tools/line/sideTracksBuild.ts) around two island platforms, one per
 * direction (pairedIslands). Partial tracks add switches and sidings: a
 * double crossover, storage sidings with buffer stops, a centre siding
 * between the loops and a storage siding beside the main line.
 */
import { ISLAND_WIDTH_M, PLATFORM_LENGTH_M, SIDE_WIDTH_M, TRACK_SPACING_M } from './standards.ts';
import { PLATFORM_EDGE_OFFSET_M as E } from '../../src/world/trackConstants.ts';
import type { LineName, StationName, TrackLine } from '../../src/world/routeData.ts';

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
  line: TrackLine;
  forward: boolean;
  /** A partial track (switch, siding) runs only from `from` to `to` (our s); default: the whole line. */
  from?: number;
  to?: number;
  keys: TrackKey[];
  /**
   * Instead of keys: a true parallel to another (whole) track at this distance
   * (positive = left), so the spacing holds where that track swings out
   * steeply. Exact where our track is straight or the other runs beside ours.
   */
  parallel?: { to: string; distance: number };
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

/** A station of another line beside ours (our train passes it), e.g. on the main-line pair. */
export interface OtherStationDefinition {
  id: string;
  nameJa: string;
  nameKana: string;
  nameEn: string;
  line: TrackLine;
  kit: 'small';
  s0: number;
  platforms: PlatformDefinition[];
}

export interface LineDefinition {
  id: string;
  line: { nameJa: string; nameEn: string };
  /** Heading of our track at s = 0 (radians, 0 = east, π/2 = north). */
  heading: number;
  alignment: AlignmentPiece[];
  tracks: TrackDefinition[];
  stations: StationDefinition[];
  otherStations?: OtherStationDefinition[];
  /** The parallel line, named on the platform signs. */
  parallelLine?: LineName;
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
/**
 * Main-line pair (our direction, other direction): beyond the parallel line
 * where it swings out at the stations, so it passes them straight.
 */
const MAIN = -5 * D;
/**
 * After the last curve the main-line pair swings away to the right in a wide
 * S (a 2.1-km sine ramp, R ≥ 470 m; past JY03 at 70–210 m) to a small station
 * of its own 1.5 km beside our line: out of sight from the Yamanote line in
 * the haze (the user's wish, 18.12.2026). It stays out there to the end.
 */
const MAIN_OUT = MAIN - 1480;
const MAIN_SWING = [2230, 4330] as const;
const MAIN_NAME = '本線 (main line, our direction)';
/** Platform start of the main-line station. */
const S_MAIN = 4430;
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

/** Parallel line, other direction: one track further right beside the centre siding (JY02–JY03). */
function shiftedOther(): TrackKey[] {
  const keys = parallelKeys(-2 * D, -D - ISLAND).filter((k) => k.s < 1700 || k.s > 2500);
  keys.push({ s: 1750, offset: -3 * D }, { s: 2280, offset: -3 * D });
  return keys.sort((a, b) => a.s - b.s);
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
    // Beyond JY03 the line runs on (the Yamanote track towards JY04, not built yet), as far as the main-line station.
    { kind: 'straight', length: 2680 },
  ],
  tracks: [
    // Outer loop: 4 m beside us, 8 m between JY02 and JY03 to make room for the centre siding.
    { name: '外回り (outer loop)', line: 'yamanote', forward: false, keys: [{ s: 0, offset: -D }, { s: 1600, offset: -D }, { s: 1750, offset: -2 * D }, { s: 2280, offset: -2 * D }, { s: 2430, offset: -D }] },
    { name: '並行線 (parallel line, our direction)', line: 'parallel', forward: true, keys: parallelKeys(D, ISLAND) },
    { name: '並行線 (parallel line, other direction)', line: 'parallel', forward: false, keys: shiftedOther() },
    // Double crossover between the loops after JY01.
    { name: '渡り線 1 (crossover)', line: 'yamanote', forward: true, from: 600, to: 680, keys: [{ s: 600, offset: 0 }, { s: 680, offset: -D }] },
    { name: '渡り線 2 (crossover)', line: 'yamanote', forward: false, from: 720, to: 800, keys: [{ s: 720, offset: -D }, { s: 800, offset: 0 }] },
    // Storage sidings of the parallel line between JY01 and JY02, ending in buffer stops.
    { name: '留置線 1 (storage siding)', line: 'parallel', forward: true, from: 760, to: 1110, keys: [{ s: 760, offset: D }, { s: 840, offset: 2 * D }] },
    { name: '留置線 2 (storage siding)', line: 'parallel', forward: true, from: 870, to: 1100, keys: [{ s: 870, offset: 2 * D }, { s: 950, offset: 3 * D }] },
    // PLACEHOLDER(main-line): main-line pair without platforms (name and use invented).
    { name: MAIN_NAME, line: 'main', forward: true, keys: [{ s: MAIN_SWING[0], offset: MAIN }, { s: MAIN_SWING[1], offset: MAIN_OUT }] },
    // A true parallel, so the pair stays 4 m apart in the steep part of the swing.
    { name: '本線 (main line, other direction)', line: 'main', forward: false, keys: [], parallel: { to: MAIN_NAME, distance: -D } },
    // Storage siding of the main line between JY01 and JY02 (in the gap left of it), buffer stop at the end.
    { name: '留置線 3 (main-line storage siding)', line: 'main', forward: true, from: 740, to: 1120, keys: [{ s: 740, offset: MAIN }, { s: 820, offset: MAIN + D }] },
    // Centre siding between the loops (JY02–JY03), joined to ours and to the outer loop.
    { name: '中線 (centre siding)', line: 'yamanote', forward: true, from: 1760, to: 2280, keys: [{ s: 1760, offset: 0 }, { s: 1840, offset: -D }, { s: 2200, offset: -D }, { s: 2280, offset: -2 * D }] },
  ],
  stations: [
    { id: 'JY01', nameJa: '千代橋', nameKana: 'ちよばし', nameEn: 'Chiyobashi', s0: S1, track: '2', platforms: pairedIslands(), ours: 0 },
    { id: 'JY02', nameJa: '花見坂', nameKana: 'はなみざか', nameEn: 'Hanamizaka', s0: S2, track: '2', platforms: pairedIslands(), ours: 0 },
    { id: 'JY03', nameJa: '青葉町', nameKana: 'あおばちょう', nameEn: 'Aobacho', s0: S3, track: '2', platforms: pairedIslands(), ours: 0 },
  ],
  // PLACEHOLDER(main-station): invented small station on the main-line pair, two side platforms
  // (相対式 2面2線) with an underpass, in the style of the user's mod pictures (18.12.2026).
  otherStations: [
    {
      id: 'M01',
      nameJa: '萩野原',
      nameKana: 'はぎのはら',
      nameEn: 'Haginohara',
      line: 'main',
      kit: 'small',
      s0: S_MAIN,
      platforms: [
        { tracks: '1', left: MAIN_OUT + E + SIDE_WIDTH_M, right: MAIN_OUT + E },
        { tracks: '2', left: MAIN_OUT - D - E, right: MAIN_OUT - D - E - SIDE_WIDTH_M },
      ],
    },
  ],
  // PLACEHOLDER(parallel-line-name): invented name; colour like the blue line beside the Yamanote in Tokyo.
  parallelLine: { nameJa: '浜手線', nameEn: 'Hamate Line', colour: '#00b2e5' },
  // Next station after the built line (also in the train's destination display).
  beyond: { after: { id: 'JY04', nameJa: '若松', nameKana: 'わかまつ', nameEn: 'Wakamatsu' } },
};
