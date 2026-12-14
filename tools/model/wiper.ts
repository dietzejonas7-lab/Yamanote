/**
 * Windscreen wiper geometry (arm, blade, pivot cap) from the front-view data
 * in src/sim/e235Front.ts, shared by the cab-car front and the cab model.
 */
import { CylinderGeometry, type BufferGeometry, type Group } from 'three';
import { DRIVER_WIPER_INDEX, WIPER_PIVOT_RADIUS_M, WIPERS, type Wiper } from '../../src/sim/e235Front.ts';
import { Parts } from './parts.ts';
import { beam } from './shapes.ts';

/** Name of the moving wiper node in the models (origin at its pivot). */
export const DRIVER_WIPER_NODE = 'wiperDriver';

/** Arm, blade and pivot cap in front of the face at zFace, shifted by −origin in x and y. */
export function wiperGeoms(w: Wiper, zFace: number, origin: readonly [number, number] = [0, 0]): BufferGeometry[] {
  const [ox, oy] = origin;
  const { pivot: [px, py], tip: [tx, ty], blade: [[ax, ay], [bx, by]] } = w;
  const hub = new CylinderGeometry(WIPER_PIVOT_RADIUS_M, WIPER_PIVOT_RADIUS_M, 0.03, 12);
  hub.rotateX(Math.PI / 2);
  hub.translate(px - ox, py - oy, zFace + 0.02);
  return [
    beam([px - ox, py - oy, zFace + 0.02], [tx - ox, ty - oy, zFace + 0.02], 0.022, 0.015),
    beam([ax - ox, ay - oy, zFace + 0.034], [bx - ox, by - oy, zFace + 0.034], 0.012, 0.02),
    hub,
  ];
}

/** The fixed wipers (all but the moving one) into `parts`. */
export function addFixedWipers(parts: Parts, zFace: number): void {
  WIPERS.forEach((w, i) => {
    if (i !== DRIVER_WIPER_INDEX) parts.add('wheel', wiperGeoms(w, zFace), 'wiper');
  });
}

/** The moving wiper as its own node, origin at its pivot; the game turns it about z. */
export function buildDriverWiper(zFace: number): Group {
  const w = WIPERS[DRIVER_WIPER_INDEX]!;
  const parts = new Parts();
  parts.add('wheel', wiperGeoms(w, zFace, w.pivot), 'wiper');
  const node = parts.build(DRIVER_WIPER_NODE);
  node.position.set(w.pivot[0], w.pivot[1], 0);
  return node;
}
