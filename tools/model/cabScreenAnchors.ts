/**
 * Empty nodes in front of the two desk screens, named `screen_<id>`, with the
 * screen size in userData (glTF extras). The game hangs its canvas displays
 * on them (src/train/cabScreens.ts): local +x = right as the driver sees it,
 * +y = up the face, +z = towards the driver.
 */
import { Object3D } from 'three';
import { FACE_ITEMS, faceItemAlong, facePoint, HOUSING_TILT_DEG } from '../../src/sim/e235Cab.ts';
import type { CabFrame } from './cabRoom.ts';

/** Gap between the dark screen surface and the display drawn over it. */
const DISPLAY_LIFT_M = 0.006;

export function buildScreenAnchors(f: CabFrame): Object3D[] {
  const tilt = (HOUSING_TILT_DEG * Math.PI) / 180;
  return FACE_ITEMS.flatMap((it) => {
    if (!it.screen) return [];
    const node = new Object3D();
    node.name = `screen_${it.screen}`;
    const p = facePoint(faceItemAlong(it), DISPLAY_LIFT_M);
    node.position.set(it.x, p.y, f.zFront - p.d);
    // A plane facing +z, tipped onto the face, then turned half round so it reads the right way up.
    node.rotation.set(-(Math.PI / 2 + tilt), 0, Math.PI);
    node.userData = { width: it.w, height: it.h };
    return [node];
  });
}
