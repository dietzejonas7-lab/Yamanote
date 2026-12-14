/**
 * Windscreen wiper geometry (arm, blade, pivot cap) from the front-view data
 * in src/sim/e235Front.ts, shared by the cab-car front and the cab model.
 */
import { CylinderGeometry, type BufferGeometry, type Group } from 'three';
import { WIPER_PIVOT_RADIUS_M, WIPERS, type Wiper, wiperNodeName } from '../../src/sim/e235Front.ts';
import { Parts } from './parts.ts';
import { beam } from './shapes.ts';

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

/**
 * All wipers, each as its own node `wiper<index>` with its origin at the
 * pivot, so the game can turn any of them about z.
 */
export function buildWipers(zFace: number): Group[] {
  return WIPERS.map((w, i) => {
    const parts = new Parts();
    parts.add('wheel', wiperGeoms(w, zFace, w.pivot), 'wiper');
    const node = parts.build(wiperNodeName(i));
    node.position.set(w.pivot[0], w.pivot[1], 0);
    return node;
  });
}
