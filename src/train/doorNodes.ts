/**
 * Names of the door-leaf meshes in the car models: one mesh per side of the
 * car, direction the leaves slide open and material, so that all leaves of a
 * side that slide the same way move together. Shared by the model generator
 * (tools/model/) and the game. Engine-free.
 */
import { DOOR_LEAVES_WIDTH_M } from '../sim/e235Body.ts';

/** A leaf slides this far to open fully: its own width (half the door). */
export const DOOR_LEAF_TRAVEL_M = DOOR_LEAVES_WIDTH_M / 2;

/**
 * side: +1 = model +x, −1 = model −x. dir: the way the leaf slides open,
 * +1 = model +z, −1 = model −z. role: what part of the leaf (one material).
 */
export function doorLeafMesh(side: 1 | -1, dir: 1 | -1, role: string): string {
  return `doorLeaf_${side > 0 ? 'L' : 'R'}${dir > 0 ? 'F' : 'B'}_${role}`;
}

export function parseDoorLeaf(name: string): { side: 1 | -1; dir: 1 | -1 } | null {
  const m = /^doorLeaf_([LR])([FB])_/.exec(name);
  return m ? { side: m[1] === 'L' ? 1 : -1, dir: m[2] === 'F' ? 1 : -1 } : null;
}

/** Key of the leaf group, e.g. doorLeaf_LF (for merging the far-view model). */
export function doorLeafGroup(name: string): string | null {
  const m = /^(doorLeaf_[LR][FB])_/.exec(name);
  return m ? m[1]! : null;
}
