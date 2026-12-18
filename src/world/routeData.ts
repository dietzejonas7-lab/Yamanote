/**
 * Format of data/processed/line.json, written by tools/build-world.ts from
 * the line definition (tools/line/) and read by the game. World metres:
 * x = east, z = south. Types only – no runtime code, no Three.js.
 *
 * The line and its stations are invented (Japanese commuter line at ground
 * level, built to typical JR values); only the train is modelled 1:1.
 */

export interface RouteData {
  version: 6;
  id: string;
  /** Line name as the train's displays show it. */
  line: { nameJa: string; nameEn: string };
  /** Sample spacing of the centreline in metres. */
  stepM: number;
  /** Track length in metres (s runs from 0 to length in the direction of travel). */
  length: number;
  /** Centreline at s = i * stepM (the last sample is at s = length), sampled from `alignment`. */
  x: number[];
  z: number[];
  /** Our track as straights, transition curves and arcs. */
  alignment: AlignmentElement[];
  /** Stations of the line in travel order (our train stops at each). */
  stations: StationData[];
  platforms: PlatformData[];
  /** Stations of the other lines beside ours (our train passes them), with their own platforms. */
  otherStations: OtherStationData[];
  /** The other tracks beside ours. */
  sideTracks: SideTrack[];
  /** The parallel line (other trains beside ours), for the platform signs. */
  parallelLine?: LineName;
  /** Stations beyond the built line (not built yet), for the station signs. */
  beyond?: { before?: StationName; after?: StationName };
}

export interface LineName {
  nameJa: string;
  nameEn: string;
  /** Line colour, CSS hex. */
  colour: string;
}

export interface StationName {
  /** Station number, e.g. JY01. */
  id: string;
  nameJa: string;
  nameKana: string;
  nameEn: string;
}

/** Which line a track belongs to: the loops, the parallel line, or the main line (passes the stations). */
export type TrackLine = 'yamanote' | 'parallel' | 'main';

/**
 * A track beside ours as its lateral offset from our centreline (positive =
 * left in the direction of travel), one value per metre of our s from s0.
 */
export interface SideTrack {
  name: string;
  /** Yamanote (outer loop) or the parallel line. */
  line: TrackLine;
  /** Trains run in our direction of travel (increasing s). */
  forward: boolean;
  s0: number;
  offsets: number[];
}

export interface AlignmentElement {
  kind: 'straight' | 'transition' | 'arc';
  s0: number;
  length: number;
  /** Curvature (1 / radius, positive = turning left) at the start and end; linear in between. */
  k0: number;
  k1: number;
}

export interface StationData extends StationName {
  /** Track number our train uses at this station. */
  track: string;
  /** Front of the train when stopped. */
  stopS: number;
  /** PlatformData.id of the platform at our track. */
  platform: string;
}

/**
 * A station of another line (e.g. the main-line pair): not served by our
 * train, built with its own station kit.
 */
export interface OtherStationData extends StationName {
  line: TrackLine;
  /** Station kit: 'small' = two side platforms (相対式) with an underpass and entrances outside. */
  kit: 'small';
  /** Its platforms, in the same form as ours (PlatformData.station = id). */
  platforms: PlatformData[];
}

/** A platform on the straight station section, between two lateral offsets from our centreline. */
export interface PlatformData {
  id: string;
  /** StationData.id */
  station: string;
  /** Track numbers along its edges, e.g. "1;2". */
  tracks: string;
  s0: number;
  s1: number;
  /** Left and right edge (offsets, left > right). */
  left: number;
  right: number;
}
