/**
 * Small station kit (side platforms at a main-line stop, after the user's mod
 * pictures of 18.12.2026): builds every station of route.otherStations with
 * kit 'small'. Built once, like the Yamanote platforms.
 */
import { Group } from 'three';
import type { RouteData } from '../routeData.ts';
import type { TrackPath } from '../trackPath.ts';
import { createSmallPlatformBody } from './body.ts';
import { createSmallPlatformCanopies } from './canopy.ts';
import { createSmallPlatformFences } from './fence.ts';
import { smallPlatforms } from './layout.ts';
import { createSmallStationMaterials } from './materials.ts';

export function createSmallStations(route: RouteData, path: TrackPath): Group {
  const group = new Group();
  group.name = 'small-stations';
  const m = createSmallStationMaterials();
  for (const st of route.otherStations.filter((o) => o.kit === 'small')) {
    const platforms = smallPlatforms(st.platforms, route.sideTracks, st.line);
    group.add(createSmallPlatformBody(path, platforms, m), createSmallPlatformFences(path, platforms, m), createSmallPlatformCanopies(path, platforms, m));
  }
  return group;
}
