/**
 * Local East-North-Up projection on the WGS84 ellipsoid.
 *
 * forward(): geodetic → ECEF → ENU relative to the origin (exact).
 * Points are taken on the ellipsoid surface (h = 0); heights are handled
 * separately as profiles. Within a few km the horizontal components are a
 * distortion-free metric frame (scale error < 1e-6).
 *
 * Three.js axes: x = east, y = up, z = south → see enuToWorld().
 */

export interface LatLon {
  /** Latitude in degrees (WGS84). */
  lat: number;
  /** Longitude in degrees (WGS84). */
  lon: number;
}

export interface Enu {
  east: number;
  north: number;
  /** Height above the tangent plane (negative away from the origin due to curvature). */
  up: number;
}

const A = 6378137; // WGS84 semi-major axis [m]
const F = 1 / 298.257223563; // WGS84 flattening
const E2 = F * (2 - F); // first eccentricity squared
const DEG = Math.PI / 180;

type Vec3 = [number, number, number];

function toEcef(p: LatLon, h = 0): Vec3 {
  const phi = p.lat * DEG;
  const lam = p.lon * DEG;
  const sinPhi = Math.sin(phi);
  const n = A / Math.sqrt(1 - E2 * sinPhi * sinPhi);
  return [
    (n + h) * Math.cos(phi) * Math.cos(lam),
    (n + h) * Math.cos(phi) * Math.sin(lam),
    (n * (1 - E2) + h) * sinPhi,
  ];
}

function fromEcef([x, y, z]: Vec3): LatLon & { h: number } {
  const lon = Math.atan2(y, x);
  const p = Math.hypot(x, y);
  let phi = Math.atan2(z, p * (1 - E2));
  let h = 0;
  for (let i = 0; i < 6; i++) {
    const sinPhi = Math.sin(phi);
    const n = A / Math.sqrt(1 - E2 * sinPhi * sinPhi);
    h = p / Math.cos(phi) - n;
    phi = Math.atan2(z, p * (1 - (E2 * n) / (n + h)));
  }
  return { lat: phi / DEG, lon: lon / DEG, h };
}

export interface EnuProjection {
  readonly origin: Readonly<LatLon>;
  forward(p: LatLon): Enu;
  /** Inverse for points on the ellipsoid surface (h = 0), given east/north. */
  inverse(east: number, north: number): LatLon;
}

export function createEnuProjection(origin: Readonly<LatLon>): EnuProjection {
  const phi0 = origin.lat * DEG;
  const lam0 = origin.lon * DEG;
  const sp = Math.sin(phi0);
  const cp = Math.cos(phi0);
  const sl = Math.sin(lam0);
  const cl = Math.cos(lam0);
  const o = toEcef(origin);

  return {
    origin,
    forward(p) {
      const q = toEcef(p);
      const dx = q[0] - o[0];
      const dy = q[1] - o[1];
      const dz = q[2] - o[2];
      return {
        east: -sl * dx + cl * dy,
        north: -sp * cl * dx - sp * sl * dy + cp * dz,
        up: cp * cl * dx + cp * sl * dy + sp * dz,
      };
    },
    inverse(east, north) {
      // Find the surface point whose tangent-plane coordinates are (east, north):
      // move along "up" until the ellipsoidal height is zero.
      let up = 0;
      let result: LatLon & { h: number } = { lat: origin.lat, lon: origin.lon, h: 0 };
      for (let i = 0; i < 5; i++) {
        const q: Vec3 = [
          o[0] - sl * east - sp * cl * north + cp * cl * up,
          o[1] + cl * east - sp * sl * north + cp * sl * up,
          o[2] + cp * north + sp * up,
        ];
        result = fromEcef(q);
        up -= result.h;
      }
      return { lat: result.lat, lon: result.lon };
    },
  };
}

/** Maps ENU metres to Three.js world axes (x = east, z = south). */
export function enuToWorld(p: { east: number; north: number }): { x: number; z: number } {
  return { x: p.east, z: -p.north };
}
