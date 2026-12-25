/**
 * The invented city round the line (phase 5, first part): streets, lots and
 * buildings laid out from the line and a city plan, streamed in the same
 * 250 m chunks as the track and built a few milliseconds per frame
 * (src/world/city/cityChunk.ts).
 */
import { Group, type Mesh, type Object3D } from 'three';
import { chunkCount, wantedChunks } from '../chunkRange.ts';
import type { RouteData } from '../routeData.ts';
import { meshTexture } from '../smallStation/textures.ts';
import { roadTexture } from './cityTextures.ts';
import type { TrackPath } from '../trackPath.ts';
import { buildCityChunk, type CityMaterials } from './cityChunk.ts';
import { createGroundMaterial } from './cityGround.ts';
import { createCityLayout, type CityLayout } from './cityLayout.ts';
import { createFacadeMaterial } from './facadeMaterial.ts';
import { createFenceMaterial } from './railwayFence.ts';
import { otherStationAreas } from './stationAreas.ts';

/** Time per frame spent on building chunks (rendering choice: a few ms of the 16 ms frame). */
const BUILD_BUDGET_MS = 4;

export interface City {
  readonly group: Group;
  readonly layout: CityLayout;
  /**
   * Drops far chunks and goes on building the missing ones round s, nearest
   * first, for about `budgetMs` (Infinity: all of them now).
   */
  update(s: number, budgetMs?: number): void;
}

function dispose(group: Group): void {
  group.traverse((o: Object3D) => {
    if ((o as Mesh).isMesh) (o as Mesh).geometry.dispose();
  });
}

export function createCity(route: RouteData, path: TrackPath): City {
  const layout = createCityLayout(route, path, otherStationAreas(route));
  const materials: CityMaterials = {
    facade: createFacadeMaterial(),
    ground: createGroundMaterial(roadTexture()),
    fence: createFenceMaterial(meshTexture()),
  };
  const group = new Group();
  group.name = 'city';
  const loaded = new Map<number, Group>();
  const total = chunkCount(route.length);
  let job: { index: number; steps: Generator<void, Group> } | undefined;

  return {
    group,
    layout,
    update(s, budgetMs = BUILD_BUDGET_MS) {
      const wanted = wantedChunks(s, route.length);
      const keep = new Set(wanted);
      for (const [i, chunk] of loaded) {
        if (keep.has(i)) continue;
        group.remove(chunk);
        dispose(chunk);
        loaded.delete(i);
      }
      if (job && !keep.has(job.index)) job = undefined;
      const end = performance.now() + budgetMs;
      for (;;) {
        if (!job) {
          const index = wanted.find((i) => !loaded.has(i) && i < total);
          if (index === undefined) break;
          job = { index, steps: buildCityChunk(layout, materials, index, total, route.length) };
        }
        const step = job.steps.next();
        if (step.done) {
          group.add(step.value);
          loaded.set(job.index, step.value);
          job = undefined;
        }
        if (performance.now() >= end) break;
      }
    },
  };
}
