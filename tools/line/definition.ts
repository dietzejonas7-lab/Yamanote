/**
 * The invented line: a piece of a Yamanote-like ring on a viaduct with three
 * invented stations. Our track (inner loop) is the reference; the outer loop
 * and a parallel line pair run beside it as offsets.
 *
 * Track order left → right in our direction of travel (Japan runs on the
 * left): parallel line (our direction) | ours | outer loop | parallel line
 * (other direction), 4 m apart. At stations the tracks swing out around the
 * platforms on sine ramps (tools/line/build.ts).
 */
import { ISLAND_WIDTH_M, PASSING_CLEARANCE_M, SIDE_WIDTH_M, TRACK_SPACING_M } from './standards.ts';
import { PLATFORM_EDGE_OFFSET_M as E } from '../../src/world/trackConstants.ts';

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
}

const D = TRACK_SPACING_M;
/** Island between two tracks: their distance. */
const ISLAND = ISLAND_WIDTH_M + 2 * E;
/** A side platform with a passing track behind it: distance of that track from the platform's own. */
const SIDE_AND_PASS = E + SIDE_WIDTH_M + PASSING_CLEARANCE_M;

// Station sections (platform start s); every platform is PLATFORM_LENGTH_M long.
const S1 = 300;
const S2 = 1350;
const S3 = 2600;
// S3: island between ours and the outer loop.
const S3_OUTER = -(ISLAND_WIDTH_M + 2 * E);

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
    {
      name: '外回り (outer loop)',
      line: 'yamanote',
      forward: false,
      keys: [
        { s: 0, offset: -D },
        { s: 2430, offset: -D },
        { s: 2580, offset: S3_OUTER },
        { s: 2850, offset: S3_OUTER },
        { s: 3000, offset: -D },
      ],
    },
    {
      name: '並行線 (parallel line, our direction)',
      line: 'parallel',
      forward: true,
      keys: [
        { s: 0, offset: ISLAND },
        { s: 550, offset: ISLAND },
        { s: 700, offset: D },
        { s: 1180, offset: D },
        { s: 1330, offset: SIDE_AND_PASS },
        { s: 1600, offset: SIDE_AND_PASS },
        { s: 1750, offset: D },
      ],
    },
    {
      name: '並行線 (parallel line, other direction)',
      line: 'parallel',
      forward: false,
      keys: [
        { s: 0, offset: -D - ISLAND },
        { s: 550, offset: -D - ISLAND },
        { s: 700, offset: -2 * D },
        { s: 1180, offset: -2 * D },
        { s: 1330, offset: -D - SIDE_AND_PASS },
        { s: 1600, offset: -D - SIDE_AND_PASS },
        { s: 1750, offset: -2 * D },
        { s: 2430, offset: -2 * D },
        { s: 2580, offset: S3_OUTER - D },
        { s: 2850, offset: S3_OUTER - D },
        { s: 3000, offset: -2 * D },
      ],
    },
  ],
  stations: [
    {
      // Interchange with the parallel line: two island platforms.
      id: 'JY01',
      nameJa: '千代橋',
      nameKana: 'ちよばし',
      nameEn: 'Chiyobashi',
      s0: S1,
      track: '2',
      platforms: [
        { tracks: '1;2', left: ISLAND - E, right: E },
        { tracks: '3;4', left: -D - E, right: -D - ISLAND + E },
      ],
      ours: 0,
    },
    {
      // Two side platforms; the parallel line passes behind them.
      id: 'JY02',
      nameJa: '花見坂',
      nameKana: 'はなみざか',
      nameEn: 'Hanamizaka',
      s0: S2,
      track: '1',
      platforms: [
        { tracks: '1', left: E + SIDE_WIDTH_M, right: E },
        { tracks: '2', left: -D - E, right: -D - E - SIDE_WIDTH_M },
      ],
      ours: 0,
    },
    {
      // One island platform between the two loops (platform on our right).
      id: 'JY03',
      nameJa: '青葉町',
      nameKana: 'あおばちょう',
      nameEn: 'Aobacho',
      s0: S3,
      track: '1',
      platforms: [{ tracks: '1;2', left: -E, right: S3_OUTER + E }],
      ours: 0,
    },
  ],
};
