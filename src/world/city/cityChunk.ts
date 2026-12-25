/**
 * Builds one 250 m chunk of the city in small steps (a generator that yields
 * between steps), so the chunk manager can spread the work over frames:
 * lots and buildings block by block, the buildings' geometry, the railway
 * fence, the ground. Per chunk: buildings near the line (casting shadows),
 * the others, the ground, the fence.
 */
import { Group, Mesh, type MeshStandardMaterial } from 'three';
import { chunkBounds } from '../chunkRange.ts';
import { buildingFor, type BuildingSpec } from './buildingSpec.ts';
import { writeBuilding } from './buildingMesh.ts';
import { asphalt, centreLines, GroundWriter, groundMesh, lotTop } from './cityGround.ts';
import type { CityLayout } from './cityLayout.ts';
import type { Lot } from './cityLots.ts';
import { MeshWriter } from './meshWriter.ts';
import { fenceMesh, fenceSection, newFence } from './railwayFence.ts';

/** Buildings written between two yields. */
const BUILDINGS_PER_STEP = 15;
const LOTS_PER_STEP = 60;
const MAX_VERTICES = 60000;
/** Ground and fence are made in sections of this length. */
const SECTION_M = 50;

/**
 * Mesh writers of one kind, a new one once the last is full: keeps 16-bit
 * indices and makes each mesh quick to hand over (one per frame).
 */
class WriterPool {
  private readonly full: MeshWriter[] = [];
  private current = new MeshWriter();
  get(): MeshWriter {
    if (this.current.vertexCount > MAX_VERTICES) {
      this.full.push(this.current);
      this.current = new MeshWriter();
    }
    return this.current;
  }
  all(): MeshWriter[] {
    return [...this.full, this.current].filter((w) => w.vertexCount > 0);
  }
}

export interface CityMaterials {
  facade: MeshStandardMaterial;
  ground: MeshStandardMaterial;
  fence: MeshStandardMaterial;
}

export function* buildCityChunk(layout: CityLayout, m: CityMaterials, index: number, total: number, length: number): Generator<void, Group> {
  const { s0, s1 } = chunkBounds(index, length);
  const first = index === 0;
  const last = index === total - 1;
  const { sMin, sMax } = layout.land.plan;
  const a = first ? sMin : s0;
  const b = last ? sMax : s1;

  const lots: Lot[] = [];
  const buildings: BuildingSpec[] = [];
  for (const block of layout.blocksIn(s0, s1, first, last)) {
    for (const lot of layout.lotsOf(block)) {
      lots.push(lot);
      const bld = buildingFor(layout.land, lot);
      if (bld) buildings.push(bld);
    }
    yield;
  }

  const near = new WriterPool();
  const far = new WriterPool();
  for (let k = 0; k < buildings.length; k += BUILDINGS_PER_STEP) {
    for (const bld of buildings.slice(k, k + BUILDINGS_PER_STEP)) writeBuilding((bld.detail === 2 ? near : far).get(), bld);
    yield;
  }
  const fence = newFence();
  for (let s = a; s < b; s += SECTION_M) {
    fenceSection(layout, s, Math.min(b, s + SECTION_M), near.get(), fence);
    yield;
  }

  const ground = new GroundWriter();
  for (let s = a; s < b; s += SECTION_M) {
    asphalt(ground, layout, s, Math.min(b, s + SECTION_M));
    yield;
  }
  for (let k = 0; k < lots.length; k += LOTS_PER_STEP) {
    for (const lot of lots.slice(k, k + LOTS_PER_STEP)) lotTop(ground, layout, lot);
    yield;
  }
  centreLines(ground, layout, a, b);
  yield;

  const chunk = new Group();
  chunk.name = `city-${index}`;
  for (const [pool, name] of [[near, 'city-near'], [far, 'city-far']] as const) {
    for (const w of pool.all()) {
      const mesh = new Mesh(w.toGeometry(), m.facade);
      mesh.name = name;
      // Far buildings' shadows would fall outside the shadowed area round the camera anyway.
      mesh.castShadow = pool === near;
      mesh.receiveShadow = true;
      chunk.add(mesh);
      yield;
    }
  }
  const groundM = groundMesh(ground, m.ground);
  groundM.receiveShadow = true;
  chunk.add(groundM, fenceMesh(fence, m.fence));
  return chunk;
}
