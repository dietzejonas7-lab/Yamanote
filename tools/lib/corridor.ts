/**
 * Extent of the OSM download for the first route section
 * Tokyo (JY01) → Kanda (JY02) → Akihabara (JY03).
 *
 * This is a query window, not a real-world size: it covers all three stations
 * with several hundred metres of margin beyond Tokyo (south, towards Yurakucho)
 * and Akihabara (north, towards Okachimachi) and all parallel tracks.
 * Widen it (and re-fetch) when the route grows.
 */
export interface BBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export const CORRIDOR_ID = 'tokyo-akihabara';

export const CORRIDOR_BBOX: Readonly<BBox> = Object.freeze({
  south: 35.67,
  west: 139.758,
  north: 35.708,
  east: 139.782,
});

export const RAW_OSM_FILE = `data/raw/osm-${CORRIDOR_ID}.json`;
export const RAW_OSM_META_FILE = `data/raw/osm-${CORRIDOR_ID}.meta.json`;
