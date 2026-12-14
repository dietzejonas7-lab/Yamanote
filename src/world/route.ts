/** The processed route bundled with the app (data/processed, built by tools/build-world.ts). */
import routeJson from '../../data/processed/route-tokyo-akihabara.json';
import type { RouteData } from './routeData.ts';

export function loadRoute(): RouteData {
  const route = routeJson as RouteData;
  if (route.version !== 3) throw new Error(`unsupported route data version ${String(route.version)}`);
  return route;
}
