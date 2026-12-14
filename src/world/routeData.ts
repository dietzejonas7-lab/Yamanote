/**
 * Format of data/processed/route-*.json, written by tools/build-world.ts and
 * read by the game. World metres: x = east, z = south (see src/geo).
 * Types only – no runtime code, no Three.js.
 */

export interface RouteData {
  version: 3;
  id: string;
  origin: { lat: number; lon: number };
  source: { osmBase: string | null; relation: number; license: string };
  /** Sample spacing of the centreline in metres. */
  stepM: number;
  /** Track length in metres (s runs from 0 to length in the direction of travel). */
  length: number;
  /** Centreline at s = i * stepM (the last sample is at s = length), sampled from `alignment`. */
  x: number[];
  z: number[];
  /** The track as straights, transition curves and arcs, fitted to OSM. */
  alignment: AlignmentData;
  /** OSM ways along the track with the tags relevant for the world. */
  ways: WaySpan[];
  /** All stops of the OSM route relation inside the data window. */
  stops: StopData[];
  /** Stations of the playable route in travel order. */
  stations: StationData[];
  platforms: PlatformData[];
  /** The other tracks on our viaduct level beside ours. */
  sideTracks: SideTrack[];
}

/**
 * A track beside ours as its lateral offset from our centreline (positive =
 * left in the direction of travel), one value per metre of our s from s0.
 */
export interface SideTrack {
  name: string;
  trackRef?: string;
  osmIds: number[];
  s0: number;
  offsets: number[];
}

export interface AlignmentData {
  /** Fit tolerance and achieved distance of the OSM nodes from the track (m). */
  toleranceM: number;
  maxDeviationM: number;
  rmsDeviationM: number;
  elements: AlignmentElement[];
}

export interface AlignmentElement {
  kind: 'straight' | 'transition' | 'arc';
  s0: number;
  length: number;
  /** Curvature (1 / radius, positive = turning left) at the start and end; linear in between. */
  k0: number;
  k1: number;
}

export interface WaySpan {
  osmId: number;
  s0: number;
  s1: number;
  /** OSM layer (relative stacking order, not a height). */
  layer: number;
  bridge?: string;
  maxspeedKmh?: number;
  trackRef?: string;
}

export interface StopData {
  osmNode: number;
  name: string;
  /** Position of the OSM stop_position node along the track. */
  s: number;
}

export interface StationData {
  /** Station number, e.g. JY01. */
  id: string;
  nameJa: string;
  nameEn: string;
  /** Track number our train uses at this station. */
  track: string;
  stopS: number;
  /** Key of the platform at our track (PlatformData.osm). */
  platform?: string;
}

export interface PlatformData {
  /** OSM element key, e.g. "way/128292761" or "relation/12550237". */
  osm: string;
  ref?: string;
  station?: string;
  /** True when the platform edge runs directly along our track. */
  adjacent: boolean;
  /** Extent along the track. */
  s0: number;
  s1: number;
  side: 'left' | 'right';
  /** Smallest lateral distance of the outline from the track centreline (m). */
  minOffset: number;
  layer: number;
  /** Outer outline in world x/z (closed rings repeat no point). */
  outline: [number, number][];
}
