/**
 * Small station kit (side platforms at a main-line stop, after the user's mod
 * pictures of 18.12.2026): builds every station of route.otherStations with
 * kit 'small'. Built once, like the Yamanote platforms.
 */
import { Group } from 'three';
import type { RouteData } from '../routeData.ts';
import type { TrackPath } from '../trackPath.ts';
import { shaftRect, smallAccess } from './access.ts';
import { createSmallPlatformBody } from './body.ts';
import { createSmallPlatformCanopies } from './canopy.ts';
import { createSmallPlatformFences } from './fence.ts';
import { smallPlatforms } from './layout.ts';
import { createSmallStationMaterials } from './materials.ts';
import { createPlaza, padRect } from './plaza.ts';
import { createPlazaFurniture } from './plazaFurniture.ts';
import { createSmallPlatformKit } from './platformKit.ts';
import { createUnderpass } from './underpass.ts';

export function createSmallStations(route: RouteData, path: TrackPath): Group {
  const group = new Group();
  group.name = 'small-stations';
  const m = createSmallStationMaterials();
  for (const st of route.otherStations.filter((o) => o.kit === 'small')) {
    const platforms = smallPlatforms(st.platforms, route.sideTracks, st.line);
    const access = smallAccess(platforms);
    const onPlatforms = access.flights.filter((f) => f.where === 'platform');
    group.add(
      createSmallPlatformBody(path, platforms, onPlatforms.map(shaftRect), onPlatforms.map(padRect), m),
      createSmallPlatformFences(path, platforms, m),
      createSmallPlatformCanopies(path, platforms, m),
      createUnderpass(path, access, m),
      createPlaza(path, access, m),
      createPlazaFurniture(path, access, st),
      createSmallPlatformKit(path, platforms, access, st, m),
    );
  }
  return group;
}

/** Openings of the small stations' stair shafts in world (x, z): holes in the ground. */
export function smallStationOpenings(route: RouteData, path: TrackPath): [number, number][][] {
  return route.otherStations
    .filter((o) => o.kit === 'small')
    .flatMap((st) => smallAccess(smallPlatforms(st.platforms, route.sideTracks, st.line)).flights.map(shaftRect))
    .map((r) =>
      ([[r.l1, r.s0], [r.l1, r.s1], [r.l0, r.s1], [r.l0, r.s0]] as const).map(([o, s]): [number, number] => {
        const q = path.sample(s);
        return [q.x + q.dz * o, q.z - q.dx * o];
      }),
    );
}
