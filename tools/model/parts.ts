/**
 * Collects geometry per material and merges it into one mesh per material,
 * so a car is a handful of draw calls.
 */
import { BufferGeometry, Uint8BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createMaterials, type MaterialName } from './materials.ts';
import { doorLeafGroup } from '../../src/train/doorNodes.ts';

export class Parts {
  private readonly byKey = new Map<string, { material: MaterialName; geoms: BufferGeometry[] }>();

  /**
   * Adds geometry under a mesh name (default: the material name). Every
   * geometry must be indexed and carry the same attributes as the others of
   * that mesh; uv coordinates are dropped.
   */
  add(material: MaterialName, geoms: BufferGeometry | BufferGeometry[], mesh: string = material): void {
    let entry = this.byKey.get(mesh);
    if (!entry) {
      entry = { material, geoms: [] };
      this.byKey.set(mesh, entry);
    }
    for (const g of Array.isArray(geoms) ? geoms : [geoms]) {
      if (g.getAttribute('uv')) g.deleteAttribute('uv');
      entry.geoms.push(g.index ? g : g.setIndex([...Array(g.getAttribute('position').count).keys()]));
    }
  }

  /**
   * Far-view build (LOD): everything in one mesh, each part coloured with its
   * material's colour as vertex colours, one plain material; parts with a
   * material in `keep` (lit ones) stay meshes of their own. Few draw calls.
   * Parts added under a mesh name starting with `decalN` (paint, glass and
   * lettering laid on a surface) go into one mesh per N, named `decalN`; the
   * game draws it with a depth offset (src/train/trainModel.ts).
   */
  buildMerged(name: string, keep: readonly MaterialName[]): Group {
    const materials = createMaterials();
    const group = new Group();
    group.name = name;
    const merged: BufferGeometry[] = [];
    const decals = new Map<string, BufferGeometry[]>();
    // Door leaves stay one mesh per leaf group, so the game can still slide them.
    const leaves = new Map<string, BufferGeometry[]>();
    for (const [mesh, { material, geoms }] of this.byKey) {
      const g = mergeGeometries(geoms);
      if (!g) throw new Error(`cannot merge geometry of ${mesh}`);
      if (keep.includes(material)) {
        const m = new Mesh(g, materials[material]);
        m.name = mesh;
        group.add(m);
        continue;
      }
      const c = materials[material].color;
      const n = g.getAttribute('position').count;
      const rgb = [c.r, c.g, c.b].map((v) => Math.round(v * 255));
      g.setAttribute('color', new Uint8BufferAttribute(Array.from({ length: n }, () => rgb).flat(), 3, true));
      const leaf = doorLeafGroup(mesh);
      const decal = /^decal\d/.exec(mesh)?.[0];
      if (leaf) leaves.set(leaf, [...(leaves.get(leaf) ?? []), g]);
      else if (decal) decals.set(decal, [...(decals.get(decal) ?? []), g]);
      else merged.push(g);
    }
    const far = new MeshStandardMaterial({ name: 'far', vertexColors: true, roughness: 0.6 });
    const all = mergeGeometries(merged);
    if (!all) throw new Error(`cannot merge ${name}`);
    const body = new Mesh(all, far);
    body.name = 'far';
    group.add(body);
    for (const [decal, geoms] of [...decals].sort(([a], [b]) => a.localeCompare(b))) {
      const g = mergeGeometries(geoms);
      if (!g) throw new Error(`cannot merge ${decal}`);
      const m = new Mesh(g, new MeshStandardMaterial({ name: decal, vertexColors: true, roughness: 0.6 }));
      m.name = decal;
      group.add(m);
    }
    for (const [leaf, geoms] of leaves) {
      const g = mergeGeometries(geoms);
      if (!g) throw new Error(`cannot merge ${leaf}`);
      const m = new Mesh(g, far);
      m.name = `${leaf}_far`;
      group.add(m);
    }
    return group;
  }

  /** One group with one mesh per name, in the order they were first used. */
  build(name: string): Group {
    const materials = createMaterials();
    const group = new Group();
    group.name = name;
    for (const [mesh, { material, geoms }] of this.byKey) {
      const merged = mergeGeometries(geoms);
      if (!merged) throw new Error(`cannot merge geometry of ${mesh}`);
      const m = new Mesh(merged, materials[material]);
      m.name = mesh;
      group.add(m);
    }
    return group;
  }
}
