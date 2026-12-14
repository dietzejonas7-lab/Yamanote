/** Streams track chunks around the camera position s. */
import type { Group, Object3D } from 'three';
import { chunkBounds, chunkCount, wantedChunks } from './chunkRange.ts';
import { enableShadows } from '../render/scene.ts';
import { buildTrackChunk, createTrackMaterials, disposeChunk } from './trackChunk.ts';
import type { TrackPath } from './trackPath.ts';
import type { SideTrack } from './routeData.ts';

export interface ChunkManager {
  /** Builds missing chunks (at most `maxBuilds` per call) and drops far ones. */
  update(s: number, maxBuilds?: number): void;
  readonly loadedCount: number;
}

export function createChunkManager(parent: Object3D, path: TrackPath, sideTracks: readonly SideTrack[] = []): ChunkManager {
  const mats = createTrackMaterials();
  const loaded = new Map<number, Group>();
  const total = chunkCount(path.length);

  return {
    update(s, maxBuilds = 1) {
      const wanted = wantedChunks(s, path.length);
      const keep = new Set(wanted);
      for (const [i, group] of loaded) {
        if (keep.has(i)) continue;
        parent.remove(group);
        disposeChunk(group);
        loaded.delete(i);
      }
      let built = 0;
      for (const i of wanted) {
        if (loaded.has(i) || i >= total) continue;
        if (built >= maxBuilds) break;
        const { s0, s1 } = chunkBounds(i, path.length);
        const group = buildTrackChunk(path, s0, s1, mats, sideTracks);
        group.name = `chunk-${i}`;
        enableShadows(group);
        parent.add(group);
        loaded.set(i, group);
        built++;
      }
    },
    get loadedCount() {
      return loaded.size;
    },
  };
}
