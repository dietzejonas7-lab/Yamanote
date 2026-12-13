/** Builds the meshes of one world chunk: rails, sleepers, graybox viaduct deck. */
import {
  BufferAttribute,
  BufferGeometry,
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import {
  DECK_THICKNESS_M,
  DECK_TOP_BELOW_RAIL_M,
  DECK_WIDTH_M,
  RAIL_CENTRE_OFFSET_M,
  RAIL_HEAD_WIDTH_M,
  RAIL_HEIGHT_M,
  SLEEPER_HEIGHT_M,
  SLEEPER_LENGTH_M,
  SLEEPER_SPACING_M,
  SLEEPER_WIDTH_M,
} from './trackConstants.ts';
import { boxProfile, sweepProfile, type SweepGeometry } from './sweep.ts';
import type { TrackPath } from './trackPath.ts';

/** Sweep resolution along s (the centreline is sampled every metre). */
const SWEEP_STEP_M = 1;

export interface TrackMaterials {
  rail: MeshStandardMaterial;
  sleeper: MeshStandardMaterial;
  deck: MeshStandardMaterial;
}

export function createTrackMaterials(): TrackMaterials {
  return {
    rail: new MeshStandardMaterial({ color: 0x8f8c86, metalness: 0.3, roughness: 0.5 }),
    sleeper: new MeshStandardMaterial({ color: 0x8c8a84, roughness: 0.95 }),
    deck: new MeshStandardMaterial({ color: 0x77756f, roughness: 1 }),
  };
}

function toGeometry(parts: SweepGeometry[]): BufferGeometry {
  const vCount = parts.reduce((n, p) => n + p.positions.length, 0);
  const iCount = parts.reduce((n, p) => n + p.indices.length, 0);
  const positions = new Float32Array(vCount);
  const normals = new Float32Array(vCount);
  const indices = new Uint32Array(iCount);
  let vo = 0;
  let io = 0;
  for (const p of parts) {
    positions.set(p.positions, vo);
    normals.set(p.normals, vo);
    for (let i = 0; i < p.indices.length; i++) indices[io + i] = p.indices[i]! + vo / 3;
    vo += p.positions.length;
    io += p.indices.length;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('normal', new BufferAttribute(normals, 3));
  g.setIndex(new BufferAttribute(indices, 1));
  g.computeBoundingSphere();
  return g;
}

export function buildTrackChunk(path: TrackPath, s0: number, s1: number, mats: TrackMaterials): Group {
  const group = new Group();
  const o = path.sample(s0);
  const origin = { x: o.x, y: o.y, z: o.z };
  group.position.set(origin.x, origin.y, origin.z);

  const rails = [-1, 1].map((side) =>
    sweepProfile(path, s0, s1, SWEEP_STEP_M,
      boxProfile(side * RAIL_CENTRE_OFFSET_M, RAIL_HEAD_WIDTH_M, 0, -RAIL_HEIGHT_M), origin),
  );
  group.add(new Mesh(toGeometry(rails), mats.rail));

  const deckTop = -DECK_TOP_BELOW_RAIL_M;
  const deck = sweepProfile(path, s0, s1, SWEEP_STEP_M,
    boxProfile(0, DECK_WIDTH_M, deckTop, deckTop - DECK_THICKNESS_M), origin);
  group.add(new Mesh(toGeometry([deck]), mats.deck));

  // Sleepers on a global grid along s so that chunk borders do not shift them.
  const first = Math.ceil(s0 / SLEEPER_SPACING_M - 0.5);
  const last = Math.ceil(s1 / SLEEPER_SPACING_M - 0.5) - 1;
  const count = Math.max(0, last - first + 1);
  const sleepers = new InstancedMesh(
    new BoxGeometry(SLEEPER_LENGTH_M, SLEEPER_HEIGHT_M, SLEEPER_WIDTH_M),
    mats.sleeper,
    count,
  );
  const dummy = new Object3D();
  for (let k = 0; k < count; k++) {
    const p = path.sample((first + k + 0.5) * SLEEPER_SPACING_M);
    dummy.position.set(p.x - origin.x, p.y - RAIL_HEIGHT_M - SLEEPER_HEIGHT_M / 2 - origin.y, p.z - origin.z);
    dummy.rotation.set(0, Math.atan2(p.dx, p.dz), 0);
    dummy.updateMatrix();
    sleepers.setMatrixAt(k, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.computeBoundingSphere();
  group.add(sleepers);
  return group;
}

/** Frees the GPU buffers of a chunk (materials are shared and kept). */
export function disposeChunk(group: Group): void {
  group.traverse((obj) => {
    if (obj instanceof Mesh) obj.geometry.dispose();
  });
}
