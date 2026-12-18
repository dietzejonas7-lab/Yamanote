/**
 * A flat ribbon swept along the track between two profile points, with
 * texture coordinates in metres / tile (u = s, v = distance along the
 * ribbon's line from its foot nearest (0, 0)), so ribbons cut into pieces
 * keep one texture grid: for textured surfaces such as asphalt or a fence mesh. Same conventions as
 * src/world/sweep.ts: (lateral, up), positive lateral = left; the face looks
 * to the left of the way from `a` to `b` (seen looking along +s).
 */
import { BufferAttribute, BufferGeometry } from 'three';
import { stations } from './sweep.ts';
import type { TrackPath, TrackSample } from './trackPath.ts';

export function ribbon(
  path: TrackPath,
  s0: number,
  s1: number,
  step: number,
  a: readonly [number, number],
  b: readonly [number, number],
  tile: number,
): BufferGeometry {
  const ss = stations(s0, s1, step);
  const n = ss.length;
  const positions = new Float32Array(n * 2 * 3);
  const normals = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nl = (b[1] - a[1]) / len;
  const nh = -(b[0] - a[0]) / len;
  const v0 = (a[0] * (b[0] - a[0]) + a[1] * (b[1] - a[1])) / len;
  const q: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  ss.forEach((s, j) => {
    path.sample(s, q);
    const lx = q.dz;
    const lz = -q.dx;
    [a, b].forEach(([l, h], k) => {
      const v = j * 2 + k;
      positions.set([q.x + lx * l, q.y + h, q.z + lz * l], v * 3);
      normals.set([lx * nl, nh, lz * nl], v * 3);
      uvs.set([s / tile, (v0 + k * len) / tile], v * 2);
    });
  });
  const indices = new Uint32Array((n - 1) * 6);
  for (let j = 0; j < n - 1; j++) {
    const i = j * 2;
    indices.set([i, i + 1, i + 2, i + 1, i + 3, i + 2], j * 6);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('normal', new BufferAttribute(normals, 3));
  g.setAttribute('uv', new BufferAttribute(uvs, 2));
  g.setIndex(new BufferAttribute(indices, 1));
  g.computeBoundingSphere();
  return g;
}
