/**
 * Reference geometry around the model in the viewer: rails and a platform
 * slab with the game's values, to check heights and clearances by eye.
 */
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { PLATFORM_EDGE_OFFSET_M, PLATFORM_HEIGHT_M } from '../world/platformOutline.ts';
import { RAIL_CENTRE_OFFSET_M, RAIL_HEAD_WIDTH_M, RAIL_HEIGHT_M } from '../world/trackConstants.ts';

/** Viewer choices (no real-world values): stretch of track and platform shown. */
const LENGTH_M = 30;
const PLATFORM_DEPTH_M = 4;
const GROUND_BELOW_RAIL_M = 0.6;

function box(w: number, h: number, l: number, x: number, yTop: number, material: MeshStandardMaterial): Mesh {
  const mesh = new Mesh(new BoxGeometry(w, h, l), material);
  mesh.position.set(x, yTop - h / 2, 0);
  return mesh;
}

/** Model axes: +x = left in the direction of travel, where our platforms are. */
export function createSurroundings(): Group {
  const steel = new MeshStandardMaterial({ color: 0x6b6660, roughness: 0.4, metalness: 0.6 });
  const concrete = new MeshStandardMaterial({ color: 0x9a9893, roughness: 0.9 });
  const ground = new MeshStandardMaterial({ color: 0x77736b, roughness: 1 });
  const group = new Group();
  for (const side of [1, -1]) {
    group.add(box(RAIL_HEAD_WIDTH_M, RAIL_HEIGHT_M, LENGTH_M, side * RAIL_CENTRE_OFFSET_M, 0, steel));
  }
  const platformHeight = PLATFORM_HEIGHT_M + GROUND_BELOW_RAIL_M;
  const platformX = PLATFORM_EDGE_OFFSET_M + PLATFORM_DEPTH_M / 2;
  group.add(box(PLATFORM_DEPTH_M, platformHeight, LENGTH_M, platformX, PLATFORM_HEIGHT_M, concrete));
  group.add(box(40, 0.1, LENGTH_M + 10, 0, -GROUND_BELOW_RAIL_M, ground));
  return group;
}
