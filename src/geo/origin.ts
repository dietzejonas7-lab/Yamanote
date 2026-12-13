import type { LatLon } from './enu.ts';

/**
 * Fixed WGS84 datum of the local metric frame. It is an arbitrary round
 * reference point near Tokyo Station (Yaesu side), not the position of a
 * real feature. All processed data in data/processed/ is expressed relative
 * to it: never change it without rebuilding the world data.
 *
 * Distance to the farthest Yamanote station (Ikebukuro) is about 8 km, where
 * the tangent-plane projection is still distortion-free at mm level.
 */
export const ORIGIN: Readonly<LatLon> = Object.freeze({ lat: 35.68, lon: 139.77 });
