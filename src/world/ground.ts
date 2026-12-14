/** Graybox street level below the viaduct with a 10 m grid as scale reference. */
import { GridHelper, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { VIADUCT_RAIL_HEIGHT_M } from './trackConstants.ts';

const SIZE_M = 10000;

export function createGround(centreX: number, centreZ: number): Group {
  const group = new Group();
  group.name = 'ground';
  const y = -VIADUCT_RAIL_HEIGHT_M;
  const plane = new Mesh(new PlaneGeometry(SIZE_M, SIZE_M), new MeshStandardMaterial({ color: 0x8f8d86, roughness: 1 }));
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(centreX, y, centreZ);
  const grid = new GridHelper(SIZE_M, SIZE_M / 10, 0x76746d, 0x84827b);
  grid.position.set(centreX, y + 0.02, centreZ);
  group.add(plane, grid);
  return group;
}
