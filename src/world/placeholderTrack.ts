/**
 * SCAFFOLD ONLY: a straight test track running north from the origin.
 * It exists to check rendering, fullscreen and frame rate on the phone and is
 * replaced by the OSM-based track generator in phase 1 (see docs/PHASE1.md).
 *
 * Conventions used here and later by the real generator:
 * - y = 0 is the top of rail (Schienenoberkante); the track profile y(s) will
 *   describe the rail-top height along s.
 * - The track runs along -z (north) with s = 0 at the origin.
 */
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  GridHelper,
} from 'three';

/** Cape gauge, distance between the inner faces of the rail heads (fact). */
export const GAUGE_M = 1.067;

// PLACEHOLDER(track-profile): rail and sleeper dimensions are not sourced yet.
const RAIL_HEAD_WIDTH_M = 0.065;
const RAIL_HEIGHT_M = 0.15;
const SLEEPER_LENGTH_M = 2.0;
const SLEEPER_WIDTH_M = 0.24;
const SLEEPER_HEIGHT_M = 0.17;
const SLEEPER_SPACING_M = 0.6;
const GROUND_Y_M = -0.5;

export const PLACEHOLDER_TRACK_LENGTH_M = 1000;

export function createPlaceholderTrack(length: number = PLACEHOLDER_TRACK_LENGTH_M): Group {
  const group = new Group();
  group.name = 'placeholder-track';

  const ground = new Mesh(
    new PlaneGeometry(4000, 4000),
    new MeshStandardMaterial({ color: 0x6f6d64, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y_M;
  group.add(ground);

  // 10 m grid as a scale reference while there is no real environment.
  const grid = new GridHelper(4000, 400, 0x4d4c46, 0x5d5b54);
  grid.position.y = GROUND_Y_M + 0.01;
  group.add(grid);

  const railMaterial = new MeshStandardMaterial({ color: 0x9a9894, metalness: 0.3, roughness: 0.5 });
  const railCentreOffset = (GAUGE_M + RAIL_HEAD_WIDTH_M) / 2;
  for (const side of [-1, 1]) {
    const rail = new Mesh(new BoxGeometry(RAIL_HEAD_WIDTH_M, RAIL_HEIGHT_M, length), railMaterial);
    rail.position.set(side * railCentreOffset, -RAIL_HEIGHT_M / 2, -length / 2);
    group.add(rail);
  }

  const sleeperCount = Math.floor(length / SLEEPER_SPACING_M);
  const sleepers = new InstancedMesh(
    new BoxGeometry(SLEEPER_LENGTH_M, SLEEPER_HEIGHT_M, SLEEPER_WIDTH_M),
    new MeshStandardMaterial({ color: 0x8c8a84, roughness: 0.95 }),
    sleeperCount,
  );
  const dummy = new Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    dummy.position.set(0, -RAIL_HEIGHT_M - SLEEPER_HEIGHT_M / 2, -(i + 0.5) * SLEEPER_SPACING_M);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  group.add(sleepers);

  return group;
}
