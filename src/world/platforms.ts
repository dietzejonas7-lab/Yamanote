/**
 * Graybox platforms along the tracks (outlines from the line data, extruded)
 * with the station kit (edges, platform doors, canopies, name signs,
 * stairwells, benches, lights, track signs) and a stop marker at each of our stop positions. Built once: only a few platforms.
 */
import { BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path, Shape, Vector2 } from 'three';
import { CAB_EYE_BEHIND_FRONT_M } from '../sim/e235.ts';
import { createCanopies } from './platformCanopy.ts';
import { createPlatformDetails, type PlatformDoors } from './platformDetails.ts';
import { createPlatformFurniture } from './platformFurniture.ts';
import { createStairwells, stairwellHoles } from './platformStairs.ts';
import { isLeftOfUs, platformOutline } from './platformOutline.ts';
import type { RouteData } from './routeData.ts';
import { canopyLayout, signFaces } from './stationLayout.ts';
import { createStationSigns } from './stationSign.ts';
import { DECK_THICKNESS_M, DECK_TOP_BELOW_RAIL_M, PLATFORM_EDGE_OFFSET_M, PLATFORM_HEIGHT_M } from './trackConstants.ts';
import type { TrackPath } from './trackPath.ts';

/** The graybox reaches down to the underside of the placeholder deck. */
const BASE_BELOW_RAIL_M = DECK_TOP_BELOW_RAIL_M + DECK_THICKNESS_M;

// PLACEHOLDER(stop-marker-11): look and place of the stop marker board.
// It stands beside the driver's position when the train is at the stop.
// Behind the platform doors (src/world/platformDetails.ts).
const MARKER_INSET_M = 0.95;
const MARKER_POST_M = 1.6;
const MARKER_BOARD_M = 0.45;

function platformMesh(outline: [number, number][], holes: [number, number][][], material: MeshStandardMaterial): Mesh {
  // Shape space (x, −z); rotateX(−90°) maps it back to world x/z and the
  // extrusion depth to +y.
  const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)));
  for (const h of holes) shape.holes.push(new Path(h.map(([x, z]) => new Vector2(x, -z))));
  const geometry = new ExtrudeGeometry(shape, { depth: PLATFORM_HEIGHT_M + BASE_BELOW_RAIL_M, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -BASE_BELOW_RAIL_M, 0);
  return new Mesh(geometry, material);
}

function stopMarker(path: TrackPath, s: number, side: 1 | -1, post: MeshStandardMaterial, board: MeshStandardMaterial) {
  const q = path.sample(s - CAB_EYE_BEHIND_FRONT_M);
  const offset = side * (PLATFORM_EDGE_OFFSET_M + MARKER_INSET_M);
  const marker = new Group();
  marker.position.set(q.x + q.dz * offset, PLATFORM_HEIGHT_M, q.z - q.dx * offset);
  // Local +z along the track: the board faces the approaching train.
  marker.rotation.y = Math.atan2(q.dx, q.dz);
  const pole = new Mesh(new BoxGeometry(0.08, MARKER_POST_M, 0.08), post);
  pole.position.y = MARKER_POST_M / 2;
  const plate = new Mesh(new BoxGeometry(MARKER_BOARD_M, MARKER_BOARD_M, 0.03), board);
  plate.position.y = MARKER_POST_M + MARKER_BOARD_M / 2;
  marker.add(pole, plate);
  return marker;
}

/** `stops[i]` is the stop position (train front) at route.stations[i]. */
export function createPlatforms(route: RouteData, path: TrackPath, stops: readonly number[]): { group: Group; doors: PlatformDoors } {
  const group = new Group();
  group.name = 'platforms';
  const concrete = new MeshStandardMaterial({ color: 0xb4b2ab, roughness: 0.95 });
  for (const p of route.platforms) {
    // Stairwell openings: (lateral, s) corners → world x/z.
    const holes = stairwellHoles(p).map((h) =>
      h.map(([o, s]): [number, number] => {
        const q = path.sample(s);
        return [q.x + q.dz * o, q.z - q.dx * o];
      }),
    );
    group.add(platformMesh(platformOutline(path, p), holes, concrete));
  }
  group.add(createStairwells(route.platforms, path), createPlatformFurniture(route, path));
  const details = createPlatformDetails(route, path);
  group.add(details.group, createCanopies(route.platforms, path));
  route.stations.forEach((st, i) => {
    const faces = signFaces(route, i);
    for (const p of route.platforms.filter((pl) => pl.station === st.id)) {
      const c = canopyLayout(p);
      group.add(createStationSigns(path, faces, c.centre, c.signs));
    }
  });
  const post = new MeshStandardMaterial({ color: 0x5d5f5c, roughness: 0.8 });
  const board = new MeshStandardMaterial({ color: 0xf0c419, roughness: 0.6 });
  route.stations.forEach((st, i) => {
    const p = route.platforms.find((pl) => pl.id === st.platform);
    const s = stops[i];
    if (p && s !== undefined) group.add(stopMarker(path, s, isLeftOfUs(p) ? 1 : -1, post, board));
  });
  return { group, doors: details.doors };
}
