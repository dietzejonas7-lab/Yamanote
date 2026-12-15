/** The line bundled with the app (data/processed/line.json, built by tools/build-world.ts). */
import routeJson from '../../data/processed/line.json';
import type { RouteData } from './routeData.ts';

export function loadRoute(): RouteData {
  const route = routeJson as RouteData;
  if (route.version !== 4) throw new Error(`unsupported route data version ${String(route.version)}`);
  return route;
}
