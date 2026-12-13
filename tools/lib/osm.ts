/** Minimal types and helpers for Overpass JSON (`out body`). */
import { readFileSync } from 'node:fs';

export type Tags = Record<string, string>;

export interface OsmNode {
  type: 'node';
  id: number;
  lat: number;
  lon: number;
  tags?: Tags;
}

export interface OsmWay {
  type: 'way';
  id: number;
  nodes: number[];
  tags?: Tags;
}

export interface OsmMember {
  type: 'node' | 'way' | 'relation';
  ref: number;
  role: string;
}

export interface OsmRelation {
  type: 'relation';
  id: number;
  /** Missing when the relation was fetched with `out tags`. */
  members?: OsmMember[];
  tags?: Tags;
}

export type OsmElement = OsmNode | OsmWay | OsmRelation;

export interface OverpassResponse {
  version: number;
  generator: string;
  osm3s?: { timestamp_osm_base?: string; copyright?: string };
  elements: OsmElement[];
  remark?: string;
}

export interface OsmIndex {
  nodes: Map<number, OsmNode>;
  ways: Map<number, OsmWay>;
  relations: Map<number, OsmRelation>;
}

/** Indexes elements by id. Later duplicates (Overpass may repeat elements) are merged by id. */
export function indexElements(elements: OsmElement[]): OsmIndex {
  const index: OsmIndex = { nodes: new Map(), ways: new Map(), relations: new Map() };
  for (const el of elements) {
    if (el.type === 'node') index.nodes.set(el.id, { ...index.nodes.get(el.id), ...el });
    else if (el.type === 'way') index.ways.set(el.id, { ...index.ways.get(el.id), ...el });
    else index.relations.set(el.id, { ...index.relations.get(el.id), ...el });
  }
  return index;
}

export function loadOverpassFile(path: string): OverpassResponse {
  const data = JSON.parse(readFileSync(path, 'utf8')) as OverpassResponse;
  if (!Array.isArray(data.elements)) throw new Error(`${path}: no "elements" array`);
  return data;
}
