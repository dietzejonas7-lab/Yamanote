/** The stations of other lines, kept free of the city. Engine-free. */
import type { RouteData } from '../routeData.ts';
import { smallAccess } from '../smallStation/access.ts';
import { lateralAt, smallPlatforms } from '../smallStation/layout.ts';
import type { Rect } from './cityPlan.ts';

/** Room kept round the stations of other lines (their platforms, square and entrance). */
const STATION_MARGIN_M = 15;

/** The stations of other lines with their squares, kept free of the city. */
export function otherStationAreas(route: RouteData): Rect[] {
  return route.otherStations
    .filter((st) => st.kit === 'small')
    .map((st) => {
      const platforms = smallPlatforms(st.platforms, route.sideTracks, st.line);
      const { plaza } = smallAccess(platforms);
      const ls = [...platforms.flatMap((sp) => [lateralAt(sp, 0), lateralAt(sp, sp.width)]), plaza.inner, plaza.outer];
      const ss = [...st.platforms.flatMap((p) => [p.s0, p.s1]), plaza.s0, plaza.s1];
      const m = STATION_MARGIN_M;
      return { s0: Math.min(...ss) - m, s1: Math.max(...ss) + m, l0: Math.min(...ls) - m, l1: Math.max(...ls) + m };
    });
}
