/**
 * Station kit, canopy: a shallow gable roof over each island platform on one
 * row of columns along its centreline, with a cross beam under each half of
 * the roof at every column. Layout from src/world/stationLayout.ts.
 */
import { BoxGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { PlatformData } from './routeData.ts';
import { canopyLayout, ROOF_EAVE_HEIGHT_M, ROOF_RIDGE_HEIGHT_M, ROOF_THICKNESS_M, type CanopyLayout } from './stationLayout.ts';
import { sweepProfile, type Profile, type SweepGeometry } from './sweep.ts';
import { toGeometry } from './trackChunk.ts';
import { PLATFORM_HEIGHT_M } from './trackConstants.ts';
import type { TrackPath } from './trackPath.ts';

const ORIGIN = { x: 0, y: 0, z: 0 };
// PLACEHOLDER(platform-canopy): member sizes.
const COLUMN_SIZE_M = 0.3;
const BEAM_HEIGHT_M = 0.35;
const BEAM_DEPTH_M = 0.2;
const FASCIA_HEIGHT_M = 0.35;
const FASCIA_DEPTH_M = 0.12;

const Y_AXIS = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);

/** A flat four-point profile at s as two triangles (end caps of the roof halves). */
function cap(path: TrackPath, s: number, quad: Profile): SweepGeometry {
  const q = path.sample(s);
  const positions = new Float32Array(12);
  const normals = new Float32Array(12);
  quad.slice(0, 4).forEach(([l, h], i) => {
    positions.set([q.x + q.dz * l, q.y + h, q.z - q.dx * l], i * 3);
    normals.set([q.dx, 0, q.dz], i * 3);
  });
  return { positions, normals, indices: new Uint32Array([0, 1, 2, 0, 2, 3]) };
}

/** Roof halves (centre → eave, sloping down), as closed profiles: bottom from right to left, then top. */
function roofHalves(c: CanopyLayout): Profile[] {
  const ridge = PLATFORM_HEIGHT_M + ROOF_RIDGE_HEIGHT_M;
  const eave = PLATFORM_HEIGHT_M + ROOF_EAVE_HEIGHT_M;
  const t = ROOF_THICKNESS_M;
  return [
    [[c.centre, ridge], [c.left, eave], [c.left, eave + t], [c.centre, ridge + t], [c.centre, ridge]],
    [[c.right, eave], [c.centre, ridge], [c.centre, ridge + t], [c.right, eave + t], [c.right, eave]],
  ];
}

/** Box from its centre (lateral, height above rail) at s, rolled by `roll` about the track axis. */
function boxAt(path: TrackPath, s: number, lateral: number, y: number, size: Vector3, roll: number): Matrix4 {
  const q = path.sample(s);
  const rot = new Quaternion().setFromAxisAngle(Y_AXIS, Math.atan2(q.dx, q.dz)).multiply(new Quaternion().setFromAxisAngle(Z_AXIS, roll));
  return new Matrix4().compose(new Vector3(q.x + q.dz * lateral, y, q.z - q.dx * lateral), rot, size);
}

function instanced(list: Matrix4[], mat: MeshStandardMaterial): InstancedMesh {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), mat, list.length);
  list.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.computeBoundingSphere();
  return mesh;
}

export function createCanopies(platforms: readonly PlatformData[], path: TrackPath): Group {
  const group = new Group();
  group.name = 'canopies';
  const roofParts: SweepGeometry[] = [];
  const columns: Matrix4[] = [];
  const beams: Matrix4[] = [];
  for (const p of platforms) {
    const c = canopyLayout(p);
    for (const half of roofHalves(c)) {
      roofParts.push(sweepProfile(path, c.s0, c.s1, 5, half, ORIGIN), cap(path, c.s0, half), cap(path, c.s1, half));
    }
    // Fascia boards along both eaves, hanging below the roof edge.
    const eave = PLATFORM_HEIGHT_M + ROOF_EAVE_HEIGHT_M + ROOF_THICKNESS_M;
    for (const [lat, dir] of [[c.left, 1], [c.right, -1]] as const) {
      const l = lat + dir * FASCIA_DEPTH_M;
      const fascia: Profile = [[Math.min(lat, l), eave - FASCIA_HEIGHT_M], [Math.max(lat, l), eave - FASCIA_HEIGHT_M], [Math.max(lat, l), eave], [Math.min(lat, l), eave], [Math.min(lat, l), eave - FASCIA_HEIGHT_M]];
      roofParts.push(sweepProfile(path, c.s0, c.s1, 5, fascia, ORIGIN), cap(path, c.s0, fascia), cap(path, c.s1, fascia));
    }
    const rise = ROOF_RIDGE_HEIGHT_M - ROOF_EAVE_HEIGHT_M;
    const columnTop = PLATFORM_HEIGHT_M + ROOF_RIDGE_HEIGHT_M;
    for (const s of c.columns) {
      columns.push(boxAt(path, s, c.centre, (PLATFORM_HEIGHT_M + columnTop) / 2, new Vector3(COLUMN_SIZE_M, ROOF_RIDGE_HEIGHT_M, COLUMN_SIZE_M), 0));
      for (const edge of [c.left, c.right]) {
        const half = Math.abs(edge - c.centre);
        const slope = Math.atan2(rise, half);
        // Local +x points left: the left half falls towards +x, the right half rises.
        const roll = edge > c.centre ? -slope : slope;
        const midY = PLATFORM_HEIGHT_M + (ROOF_RIDGE_HEIGHT_M + ROOF_EAVE_HEIGHT_M) / 2 - BEAM_HEIGHT_M / 2;
        beams.push(boxAt(path, s, (c.centre + edge) / 2, midY, new Vector3(Math.hypot(half, rise), BEAM_HEIGHT_M, BEAM_DEPTH_M), roll));
      }
    }
  }
  const roofMat = new MeshStandardMaterial({ color: 0xc8cbcc, roughness: 0.7, metalness: 0.1, side: DoubleSide });
  const steel = new MeshStandardMaterial({ color: 0xdcdfde, roughness: 0.55, metalness: 0.15 });
  group.add(new Mesh(toGeometry(roofParts), roofMat), instanced(columns, steel), instanced(beams, steel));
  return group;
}
