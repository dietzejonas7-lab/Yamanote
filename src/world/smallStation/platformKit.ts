/**
 * Small station kit, on the platforms (after the user's mod pictures):
 * station name boards and the clock under the canopy, platform numbers and
 * emergency stop buttons on the columns, the yellow 出口 sign over the
 * stair, wooden benches along the fence, a convex mirror at the departure
 * end and horn speakers.
 */
import {
  CylinderGeometry,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  type BufferGeometry,
  type Matrix4,
} from "three";
import { boxAt, instancedBoxes } from "../kitBoxes.ts";
import type { StationName } from "../routeData.ts";
import { PLATFORM_HEIGHT_M } from "../trackConstants.ts";
import type { TrackPath } from "../trackPath.ts";
import { shaftRect, type Underpass } from "./access.ts";
import { facedGeometry } from "./boards.ts";
import { mergedMesh } from "./geom.ts";
import {
  COLUMN_HALF_GAP_M,
  KERB_M,
  lateralAt,
  smallCanopy,
  type SmallPlatform,
} from "./layout.ts";
import type { SmallStationMaterials } from "./materials.ts";
import {
  clockTexture,
  emergencySignTexture,
  exitBoardTexture,
  nameBoardTexture,
  numberBoardTexture,
} from "./signTextures.ts";
import { span } from "./underpass.ts";

const TOP = PLATFORM_HEIGHT_M;
// PLACEHOLDER(small-station-furniture): sizes and places by eye from the mod pictures.
const TIE_BOTTOM_M = TOP + 2.9;
const ROOF_UNDERSIDE_M = TOP + 3.6;
const BENCH_LENGTH_M = 1.8;

function board(material: MeshStandardMaterial, geometries: BufferGeometry[]) {
  material.emissiveMap = material.map;
  return mergedMesh(geometries, material);
}

function cylinders(
  geometry: CylinderGeometry,
  list: Matrix4[],
  material: MeshStandardMaterial,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, Math.max(1, list.length));
  list.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.count = list.length;
  mesh.computeBoundingSphere();
  return mesh;
}

export function createSmallPlatformKit(
  path: TrackPath,
  platforms: readonly SmallPlatform[],
  u: Underpass,
  station: StationName & { id: string },
  m: SmallStationMaterials,
): Group {
  const group = new Group();
  group.name = "small-station-platform-kit";
  const glow = (map: MeshStandardMaterial["map"], k = 0.25) =>
    new MeshStandardMaterial({
      map,
      roughness: 0.5,
      emissive: 0xffffff,
      emissiveIntensity: k,
    });
  const names: BufferGeometry[] = [];
  const exits: BufferGeometry[] = [];
  const clocks: BufferGeometry[] = [];
  const stops: BufferGeometry[] = [];
  const black: Matrix4[] = [];
  const wood: Matrix4[] = [];
  const yellow: Matrix4[] = [];
  const red: Matrix4[] = [];
  const rims: Matrix4[] = [];
  const mirrors: Matrix4[] = [];
  const horns: Matrix4[] = [];
  platforms.forEach((sp, i) => {
    const L = (v: number) => lateralAt(sp, v);
    const c = sp.width / 2;
    const frames = smallCanopy(sp.platform).frames;
    const n = frames.length;
    const toTrack = sp.side === 1 ? 0 : 1; // box face looking at the track
    const trackColumn = c - COLUMN_HALF_GAP_M;
    const flight = u.flights.find(
      (f) => f.where === "platform" && Math.abs(f.centre - L(c)) < 0.01,
    );
    const stair = flight ? shaftRect(flight) : undefined;
    // Name boards hanging along the middle, a quarter bay after a frame.
    for (const s of [frames[3]!, frames[n - 4]!].map((f) => f + 2)) {
      names.push(
        facedGeometry(
          span(
            path,
            s - 0.8,
            s + 0.8,
            L(c) - 0.04,
            L(c) + 0.04,
            TOP + 2.35,
            TOP + 2.85,
          ),
          [0, 1],
          [0.02, 0.85],
        ),
      );
      for (const d of [-0.6, 0.6])
        black.push(
          span(
            path,
            s + d - 0.015,
            s + d + 0.015,
            L(c) - 0.015,
            L(c) + 0.015,
            TOP + 2.85,
            ROOF_UNDERSIDE_M,
          ),
        );
    }
    // Platform number on the track-side column, near both ends.
    const numbers: BufferGeometry[] = [];
    for (const s of [frames[1]!, frames[n - 2]!]) {
      const l = L(trackColumn - 0.35);
      numbers.push(
        facedGeometry(
          span(
            path,
            s - 0.03,
            s + 0.03,
            l - 0.225,
            l + 0.225,
            TOP + 2.45,
            TOP + 3.05,
          ),
          [4, 5],
          [0.02, 0.02],
        ),
      );
    }
    group.add(board(glow(numberBoardTexture(String(i + 1)), 0.2), numbers));
    // Exit sign under the tie beam of the frame in front of the stair entry.
    if (flight) {
      const ahead = frames.filter(
        (s) => (s - flight.entry) * -flight.down > 0.3,
      );
      const s = flight.down === -1 ? Math.min(...ahead) : Math.max(...ahead);
      exits.push(
        facedGeometry(
          span(
            path,
            s - 0.04,
            s + 0.04,
            L(c) - 1.05,
            L(c) + 1.05,
            TOP + 2.3,
            TOP + 2.8,
          ),
          [4, 5],
          [0.002, 0.5],
        ),
      );
      for (const d of [-0.8, 0.8])
        black.push(
          span(
            path,
            s - 0.015,
            s + 0.015,
            L(c) + d - 0.015,
            L(c) + d + 0.015,
            TOP + 2.8,
            TIE_BOTTOM_M,
          ),
        );
    }
    // Clock under the middle frame.
    const mid = frames[Math.floor(n / 2) + 1]!;
    clocks.push(
      facedGeometry(
        span(
          path,
          mid - 0.05,
          mid + 0.05,
          L(c) - 0.25,
          L(c) + 0.25,
          TOP + 2.35,
          TOP + 2.85,
        ),
        [4, 5],
        [0.01, 0.01],
      ),
    );
    black.push(
      span(
        path,
        mid - 0.015,
        mid + 0.015,
        L(c) - 0.015,
        L(c) + 0.015,
        TOP + 2.85,
        TIE_BOTTOM_M,
      ),
    );
    // Emergency stop buttons on the track-side column, facing the track.
    for (const s of [frames[2]!, frames[n - 3]!]) {
      const face = L(trackColumn - 0.1);
      const out = (d: number) => face + (L(0) > L(1) ? d : -d);
      stops.push(
        facedGeometry(
          span(path, s - 0.14, s + 0.14, face, out(0.02), TOP + 1.5, TOP + 2.0),
          [toTrack],
          [0.02, 0.6],
        ),
      );
      yellow.push(
        span(path, s - 0.11, s + 0.11, face, out(0.12), TOP + 1.1, TOP + 1.4),
      );
      red.push(
        span(
          path,
          s - 0.04,
          s + 0.04,
          out(0.12),
          out(0.16),
          TOP + 1.21,
          TOP + 1.29,
        ),
      );
    }
    // Benches along the fence in every third bay, not beside the stair.
    const back = sp.width - KERB_M - 0.1;
    for (let k = 1; k + 1 < n; k += 3) {
      const s = (frames[k]! + frames[k + 1]!) / 2;
      if (stair && s > stair.s0 - 2 && s < stair.s1 + 2) continue;
      const [a, b] = [s - BENCH_LENGTH_M / 2, s + BENCH_LENGTH_M / 2];
      wood.push(
        span(path, a, b, L(back - 0.45), L(back - 0.05), TOP + 0.4, TOP + 0.44),
      );
      wood.push(
        span(
          path,
          a,
          b,
          L(back - 0.08),
          L(back - 0.02),
          TOP + 0.52,
          TOP + 0.86,
        ),
      );
      for (const e of [a + 0.15, b - 0.15]) {
        black.push(
          span(
            path,
            e - 0.025,
            e + 0.025,
            L(back - 0.42),
            L(back - 0.08),
            TOP,
            TOP + 0.4,
          ),
        );
        black.push(
          span(
            path,
            e - 0.025,
            e + 0.025,
            L(back - 0.06),
            L(back - 0.02),
            TOP + 0.4,
            TOP + 0.86,
          ),
        );
      }
    }
    // Convex mirror on a pole at the departure end, behind the tactile strip.
    const ms = sp.forward ? sp.platform.s1 - 2 : sp.platform.s0 + 2;
    black.push(
      span(
        path,
        ms - 0.035,
        ms + 0.035,
        L(1.45) - 0.035,
        L(1.45) + 0.035,
        TOP,
        TOP + 2.4,
      ),
    );
    rims.push(boxAt(path, ms, L(1.45), TOP + 2.75, [1, 1, 1], 0, Math.PI / 2));
    mirrors.push(
      boxAt(path, ms, L(1.45), TOP + 2.75, [1, 1, 1], 0, Math.PI / 2),
    );
    // Horn speakers on the back columns of every fourth frame, sounding along the platform.
    for (let k = 2; k < n; k += 4)
      horns.push(
        boxAt(
          path,
          frames[k]!,
          L(c + COLUMN_HALF_GAP_M + 0.22),
          TOP + 2.6,
          [1, 1, 1],
          0,
          (k % 8 === 2 ? 1 : -1) * (Math.PI / 2),
        ),
      );
  });
  group.add(
    board(glow(nameBoardTexture(station), 0.35), names),
    board(glow(exitBoardTexture(), 0.3), exits),
    board(glow(emergencySignTexture(), 0.15), stops),
  );
  // The clock shows the device's time, redrawn when the minute changes.
  const clock = clockTexture(new Date());
  const clockMesh = board(glow(clock.texture, 0.2), clocks);
  let minute = -1;
  clockMesh.onBeforeRender = () => {
    const now = new Date();
    if (now.getMinutes() !== minute) {
      minute = now.getMinutes();
      clock.redraw(now);
    }
  };
  group.add(clockMesh);
  const steel = new MeshStandardMaterial({ color: 0xb9bcbd, roughness: 0.5 });
  const small = [
    instancedBoxes(
      yellow,
      new MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5 }),
    ),
    instancedBoxes(
      red,
      new MeshStandardMaterial({ color: 0xd7191c, roughness: 0.4 }),
    ),
    cylinders(
      new CylinderGeometry(0.4, 0.4, 0.05, 24),
      rims,
      new MeshStandardMaterial({ color: 0xe8772e, roughness: 0.5 }),
    ),
    cylinders(
      new CylinderGeometry(0.36, 0.36, 0.08, 24),
      mirrors,
      new MeshStandardMaterial({ color: 0xd5dde0, roughness: 0.1 }),
    ),
    cylinders(new CylinderGeometry(0.16, 0.05, 0.34, 12), horns, steel),
  ];
  // Signs and small parts cast no shadow (fewer draw calls).
  for (const o of [...group.children, ...small]) o.userData.noShadow = true;
  group.add(
    ...small,
    instancedBoxes(black, m.black),
    instancedBoxes(
      wood,
      new MeshStandardMaterial({ color: 0xb8773d, roughness: 0.7 }),
    ),
  );
  return group;
}
