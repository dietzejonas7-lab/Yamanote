/** Builds the meshes of one world chunk: rails, sleepers, graybox viaduct deck (all tracks of our level). */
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
  DECK_TAPER,
  DECK_THICKNESS_M,
  DECK_TOP_BELOW_RAIL_M,
  DECK_WIDTH_M,
  RAIL_CENTRE_OFFSET_M,
  RAIL_HEAD_WIDTH_M,
  RAIL_HEIGHT_M,
  SLEEPER_HEIGHT_M,
  SLEEPER_LENGTH_M,
  SLEEPER_WIDTH_M,
} from './trackConstants.ts';
import { boxProfile, sweepProfile, type SweepGeometry } from './sweep.ts';
import type { TrackPath } from './trackPath.ts';
import type { SideTrack } from './routeData.ts';
import { deckEdges, sideTrackPath, sideTracksIn } from './sideTracks.ts';
import { sleeperLayout } from './sleepers.ts';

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

export function toGeometry(parts: SweepGeometry[]): BufferGeometry {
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

/**
 * Rails, sleepers and the graybox deck of [s0, s1]: our track and the side
 * tracks beside it; the deck reaches across all of them.
 */
export function buildTrackChunk(path: TrackPath, s0: number, s1: number, mats: TrackMaterials, sideTracks: readonly SideTrack[] = []): Group {
  const group = new Group();
  const o = path.sample(s0);
  const origin = { x: o.x, y: o.y, z: o.z };
  group.position.set(origin.x, origin.y, origin.z);

  const runs: { path: TrackPath; s0: number; s1: number }[] = [
    { path, s0, s1 },
    ...sideTracksIn(sideTracks, s0, s1).map((r) => ({ path: sideTrackPath(path, r.track), s0: r.s0, s1: r.s1 })),
  ];
  const rails = runs.flatMap((r) =>
    [-1, 1].map((side) =>
      sweepProfile(r.path, r.s0, r.s1, SWEEP_STEP_M, boxProfile(side * RAIL_CENTRE_OFFSET_M, RAIL_HEAD_WIDTH_M, 0, -RAIL_HEIGHT_M), origin),
    ),
  );
  group.add(new Mesh(toGeometry(rails), mats.rail));

  const deckTop = -DECK_TOP_BELOW_RAIL_M;
  const edges = deckEdges(sideTracks, s0, s1, DECK_WIDTH_M / 2, DECK_TAPER);
  const edgeAt = (e: number[], s: number) => {
    const u = s - Math.floor(s0);
    const i = Math.min(Math.max(Math.floor(u), 0), e.length - 2);
    return e[i]! + (e[i + 1]! - e[i]!) * (u - i);
  };
  const deckProfile = (s: number) => {
    const left = edgeAt(edges.left, s);
    const right = edgeAt(edges.right, s);
    return boxProfile((left + right) / 2, left - right, deckTop, deckTop - DECK_THICKNESS_M);
  };
  const deck = sweepProfile(path, s0, s1, SWEEP_STEP_M, deckProfile, origin);
  group.add(new Mesh(toGeometry([deck]), mats.deck));

  const places = sleeperLayout(sideTracks, s0, s1);
  const sleepers = new InstancedMesh(new BoxGeometry(SLEEPER_LENGTH_M, SLEEPER_HEIGHT_M, SLEEPER_WIDTH_M), mats.sleeper, places.length);
  const dummy = new Object3D();
  const p = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  places.forEach((pl, k) => {
    path.sample(pl.s, p);
    // Left normal of the heading (dx, dz) is (dz, -dx); the sleeper turns by atan(slope) towards it.
    const turn = Math.atan(pl.slope);
    const hx = Math.cos(turn) * p.dx + Math.sin(turn) * p.dz;
    const hz = Math.cos(turn) * p.dz - Math.sin(turn) * p.dx;
    dummy.position.set(
      p.x + p.dz * pl.offset - origin.x,
      p.y - RAIL_HEIGHT_M - SLEEPER_HEIGHT_M / 2 - origin.y,
      p.z - p.dx * pl.offset - origin.z,
    );
    dummy.rotation.set(0, Math.atan2(hx, hz), 0);
    dummy.scale.set(pl.length / SLEEPER_LENGTH_M, 1, 1);
    dummy.updateMatrix();
    sleepers.setMatrixAt(k, dummy.matrix);
  });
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
