/** Our s nearest to a point in the world (for streaming chunks around a free camera). Engine-free. */
import type { RouteData } from './routeData.ts';

const COARSE = 10;

/** s of the centreline sample nearest to (x, z): a coarse scan, then the samples around the best. */
export function nearestS(route: Pick<RouteData, 'x' | 'z' | 'stepM' | 'length'>, x: number, z: number): number {
  const n = route.x.length;
  const d2 = (i: number) => (route.x[i]! - x) ** 2 + (route.z[i]! - z) ** 2;
  let best = 0;
  for (let i = 0; i < n; i += COARSE) if (d2(i) < d2(best)) best = i;
  if (d2(n - 1) < d2(best)) best = n - 1;
  const lo = Math.max(0, best - COARSE);
  const hi = Math.min(n - 1, best + COARSE);
  for (let i = lo; i <= hi; i++) if (d2(i) < d2(best)) best = i;
  return Math.min(route.length, best * route.stepM);
}
