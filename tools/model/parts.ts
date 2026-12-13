/**
 * Collects geometry per material and merges it into one mesh per material,
 * so a car is a handful of draw calls.
 */
import { BufferGeometry, Group, Mesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createMaterials, type MaterialName } from './materials.ts';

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
