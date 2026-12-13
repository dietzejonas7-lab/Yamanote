/** Short console summary of a raw Overpass file (raw data is never opened directly). */
import { statSync } from 'node:fs';
import { projection } from '../../src/geo/project.ts';
import { indexElements, loadOverpassFile, type OsmIndex, type OsmWay } from './osm.ts';

function wayLength(way: OsmWay, idx: OsmIndex): number {
  let len = 0;
  let prev: { east: number; north: number } | undefined;
  for (const id of way.nodes) {
    const n = idx.nodes.get(id);
    if (!n) continue;
    const p = projection.forward(n);
    if (prev) len += Math.hypot(p.east - prev.east, p.north - prev.north);
    prev = p;
  }
  return len;
}

function countBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    out.set(k, [...(out.get(k) ?? []), it]);
  }
  return out;
}

export function summarizeOsmFile(path: string, maxRows = 25): string {
  const data = loadOverpassFile(path);
  const idx = indexElements(data.elements);
  const lines: string[] = [];
  const kb = (statSync(path).size / 1024).toFixed(0);
  lines.push(`${path}: ${kb} KB, OSM base ${data.osm3s?.timestamp_osm_base ?? '?'}`);
  lines.push(`elements: ${idx.nodes.size} nodes, ${idx.ways.size} ways, ${idx.relations.size} relations`);

  const ways = [...idx.ways.values()];
  const rails = ways.filter((w) => w.tags?.railway === 'rail');
  const missingNodes = rails.reduce((n, w) => n + w.nodes.filter((id) => !idx.nodes.has(id)).length, 0);
  const totalKm = rails.reduce((s, w) => s + wayLength(w, idx), 0) / 1000;
  lines.push(`\nrail ways: ${rails.length}, ${totalKm.toFixed(1)} km, missing node refs: ${missingNodes}`);
  const byName = [...countBy(rails, (w) => w.tags?.name ?? '(no name)')].sort(
    (a, b) => b[1].length - a[1].length,
  );
  for (const [name, ws] of byName.slice(0, maxRows)) {
    const km = ws.reduce((s, w) => s + wayLength(w, idx), 0) / 1000;
    const refs = [...new Set(ws.map((w) => w.tags?.['railway:track_ref']).filter(Boolean))];
    lines.push(`  ${String(ws.length).padStart(4)} × ${km.toFixed(2)} km  ${name}${refs.length ? `  track_ref: ${refs.join(',')}` : ''}`);
  }
  if (byName.length > maxRows) lines.push(`  … ${byName.length - maxRows} more names`);

  const platforms = [...ways, ...idx.relations.values()].filter(
    (e) => e.tags?.railway === 'platform' || e.tags?.public_transport === 'platform',
  );
  lines.push(`\nplatforms (ways/relations): ${platforms.length}`);
  for (const p of platforms.slice(0, maxRows)) {
    lines.push(`  ${p.type} ${p.id}: ref=${p.tags?.ref ?? '-'} name=${p.tags?.name ?? '-'}`);
  }
  if (platforms.length > maxRows) lines.push(`  … ${platforms.length - maxRows} more`);

  const nodes = [...idx.nodes.values()];
  const byRailway = countBy(nodes.filter((n) => n.tags?.railway), (n) => n.tags?.railway ?? '');
  lines.push(`\nrailway nodes: ${[...byRailway].map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
  const stations = (byRailway.get('station') ?? []).map((n) => n.tags?.name ?? '?');
  lines.push(`stations: ${[...new Set(stations)].join(', ')}`);
  const stops = nodes.filter((n) => n.tags?.public_transport === 'stop_position');
  const stopNames = countBy(stops, (n) => n.tags?.name ?? '?');
  const stopList = [...stopNames].sort((a, b) => b[1].length - a[1].length).slice(0, maxRows);
  lines.push(`stop positions: ${stops.length} (${stopList.map(([k, v]) => `${k} ${v.length}`).join(', ')}, …)`);

  const routes = [...idx.relations.values()]
    .filter((r) => r.tags?.route)
    .sort((a, b) => (a.tags?.name ?? '').localeCompare(b.tags?.name ?? ''));
  const full = routes.filter((r) => r.members);
  const tagsOnly = routes.filter((r) => !r.members);
  lines.push(`\nroute relations: ${routes.length} (${full.length} with members, ${tagsOnly.length} tags only)`);
  for (const r of full) {
    const memberWays = (r.members ?? []).filter((m) => m.type === 'way');
    const present = memberWays.filter((m) => idx.ways.has(m.ref)).length;
    lines.push(
      `  ${r.id} ${r.tags?.route}: ${r.tags?.name ?? '-'} [${r.tags?.['name:en'] ?? '-'}] ` +
        `ways ${present}/${memberWays.length} in corridor`,
    );
  }
  const otherNames = [...new Set(tagsOnly.map((r) => r.tags?.name ?? '?'))];
  lines.push(`  tags only: ${otherNames.slice(0, maxRows * 2).join(', ')}${otherNames.length > maxRows * 2 ? ', …' : ''}`);
  return lines.join('\n');
}
