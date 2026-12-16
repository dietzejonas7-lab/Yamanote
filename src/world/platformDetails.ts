/**
 * Station kit, platform edges: the yellow tactile strip (点状ブロック) along
 * every served edge and hip-high platform doors (ホームドア) at the Yamanote
 * tracks, with an opening at each train door. Built once with the platforms.
 */
import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { platformDoorLayout, platformEdges, type PlatformEdge } from './platformEdges.ts';
import type { RouteData } from './routeData.ts';
import { boxProfile, sweepProfile, type SweepGeometry } from './sweep.ts';
import { PLATFORM_HEIGHT_M } from './trackConstants.ts';
import { toGeometry } from './trackChunk.ts';
import type { TrackPath } from './trackPath.ts';

// PLACEHOLDER(tactile-strip): width and distance from the edge. Japanese
// warning blocks are 30 cm wide and at least 80 cm from the edge; with
// platform doors they lie behind the doors.
const STRIP_WIDTH_M = 0.3;
const STRIP_INSET_M = 0.8;
const STRIP_INSET_WITH_DOORS_M = 1.1;
const STRIP_RAISE_M = 0.005;

// PLACEHOLDER(platform-doors): size and set-back of the hip-high doors.
const PSD_HEIGHT_M = 1.3;
const PSD_SETBACK_M = 0.5;
const PSD_DEPTH_M = 0.3;
const PSD_LEAF_M = 0.05;

const ORIGIN = { x: 0, y: 0, z: 0 };

function strip(path: TrackPath, e: PlatformEdge): SweepGeometry {
  const inset = (e.yamanote ? STRIP_INSET_WITH_DOORS_M : STRIP_INSET_M) + STRIP_WIDTH_M / 2;
  const top = PLATFORM_HEIGHT_M + STRIP_RAISE_M;
  return sweepProfile(path, e.platform.s0 + 0.3, e.platform.s1 - 0.3, 5, boxProfile(e.offset - e.side * inset, STRIP_WIDTH_M, top, top - 0.02), ORIGIN);
}

/** Instance matrix of a box from s0 to s1 along the track, centred at `lateral`, of the given width × height. */
function boxAlong(path: TrackPath, s0: number, s1: number, lateral: number, width: number, height: number, out: Matrix4) {
  const q = path.sample((s0 + s1) / 2);
  const pos = new Vector3(q.x + q.dz * lateral, PLATFORM_HEIGHT_M + height / 2, q.z - q.dx * lateral);
  const rot = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(q.dx, q.dz));
  return out.compose(pos, rot, new Vector3(width, height, s1 - s0));
}

/** The platform doors at our track: open them at the station where the train stands. */
export interface PlatformDoors {
  /** Opens the doors along our track at platform `platformId` by `open` (0…1); closes the others. */
  set(platformId: string, open: number): void;
}

export function createPlatformDetails(route: RouteData, path: TrackPath): { group: Group; doors: PlatformDoors } {
  const group = new Group();
  group.name = 'platform-details';
  const edges = platformEdges(route).filter((e) => e.served);

  const yellow = new MeshStandardMaterial({ color: 0xe8c020, roughness: 0.7 });
  group.add(new Mesh(toGeometry(edges.map((e) => strip(path, e))), yellow));

  const unit = new BoxGeometry(1, 1, 1);
  const housingMat = new MeshStandardMaterial({ color: 0xe6e8e8, roughness: 0.5, metalness: 0.1 });
  const leafMat = new MeshStandardMaterial({ color: 0xb9c4cc, roughness: 0.35, metalness: 0.2 });
  const housings: Matrix4[] = [];
  /** Leaves of the doors along our track, per platform: one instanced mesh each, re-laid when they move. */
  const ours = new Map<string, (open: number) => void>();
  const fixedLeaves: Matrix4[] = [];
  const leafH = PSD_HEIGHT_M - 0.1;
  for (const e of edges) {
    const { housings: hs, openings } = platformDoorLayout(e);
    const lat = e.offset - e.side * (PSD_SETBACK_M + PSD_DEPTH_M / 2);
    for (const [a, b] of hs) housings.push(boxAlong(path, a, b, lat, PSD_DEPTH_M, PSD_HEIGHT_M, new Matrix4()));
    if (openings.length === 0) continue;
    // Two leaves meet in the middle of the opening; open, each slides its own width into the housing.
    const lay = (open: number, out: (m: Matrix4, i: number) => void) =>
      openings.forEach(([a, b], k) => {
        const m = (a + b) / 2;
        const shift = open * (m - a);
        out(boxAlong(path, a - shift, m - 0.005 - shift, lat, PSD_LEAF_M, leafH, new Matrix4()), 2 * k);
        out(boxAlong(path, m + 0.005 + shift, b + shift, lat, PSD_LEAF_M, leafH, new Matrix4()), 2 * k + 1);
      });
    if (e.yamanote && e.forward) {
      const mesh = new InstancedMesh(unit, leafMat, openings.length * 2);
      lay(0, (m, i) => mesh.setMatrixAt(i, m));
      mesh.computeBoundingSphere();
      group.add(mesh);
      let shown = 0;
      ours.set(e.platform.id, (open) => {
        if (open === shown) return;
        shown = open;
        lay(open, (m, i) => mesh.setMatrixAt(i, m));
        mesh.instanceMatrix.needsUpdate = true;
      });
    } else lay(0, (m) => fixedLeaves.push(m));
  }
  for (const [list, mat] of [[housings, housingMat], [fixedLeaves, leafMat]] as const) {
    if (list.length === 0) continue;
    const mesh = new InstancedMesh(unit, mat, list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return {
    group,
    doors: {
      set(platformId, open) {
        for (const [id, move] of ours) move(id === platformId ? open : 0);
      },
    },
  };
}
