import { describe, expect, it } from 'vitest';
import { buildCorridorQuery } from './overpassQuery.ts';

describe('buildCorridorQuery', () => {
  const q = buildCorridorQuery({ south: 1, west: 2, north: 3, east: 4 }, 60);

  it('requests JSON with the given timeout', () => {
    expect(q.startsWith('[out:json][timeout:60];')).toBe(true);
  });

  it('applies the bbox in Overpass order (south, west, north, east)', () => {
    expect(q).toContain('way["railway"~"^(rail|platform|platform_edge)$"](1,2,3,4);');
  });

  it('fetches route relations without recursing into their members', () => {
    const routePart = q.slice(q.indexOf('rel(bw)'));
    expect(routePart).not.toMatch(/>\s*;/);
  });

  it('outputs all routes as tags only and full members only for the selected lines', () => {
    expect(q).toContain('.routes out tags qt;');
    expect(q).toContain('rel.routes["name"~"山手線|京浜東北線"];');
  });
});
