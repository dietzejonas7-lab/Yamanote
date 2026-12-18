/** Small mesh builder for the E259 front: quad strips and fans, each face wound towards a hint direction. */
import { BufferGeometry, Float32BufferAttribute } from 'three';

export type P3 = [number, number, number];

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export class MeshBuilder {
  pos: number[] = [];
  index: number[] = [];

  /** Quads between rows a[i] and b[i]; each quad's normal points along hint(i). */
  strip(a: P3[], b: P3[], hint: (i: number) => P3): this {
    const base = this.pos.length / 3;
    for (const p of [...a, ...b]) this.pos.push(...p);
    const n = a.length;
    for (let i = 0; i + 1 < n; i++) {
      const c = cross(sub(a[i + 1]!, a[i]!), sub(b[i]!, a[i]!));
      const [i0, i1, j0, j1] = [base + i, base + i + 1, base + n + i, base + n + i + 1];
      if (dot(c, hint(i)) >= 0) this.index.push(i0, i1, j1, i0, j1, j0);
      else this.index.push(i0, j1, i1, i0, j0, j1);
    }
    return this;
  }

  /** Fan from `center` over the closed ring, facing along `hint`. */
  fan(center: P3, ring: P3[], hint: P3): this {
    const base = this.pos.length / 3;
    this.pos.push(...center);
    for (const p of ring) this.pos.push(...p);
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      const [a, b] = [base + 1 + i, base + 1 + ((i + 1) % ring.length)];
      if (dot(cross(sub(p, center), sub(q, center)), hint) >= 0) this.index.push(base, a, b);
      else this.index.push(base, b, a);
    });
    return this;
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

/** Mirror image in x (winding turned so that faces keep pointing outwards). */
export function mirrorX(g: BufferGeometry): BufferGeometry {
  const m = g.clone();
  m.scale(-1, 1, 1);
  const idx = m.getIndex()!;
  for (let i = 0; i < idx.count; i += 3) {
    const b = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, b);
  }
  m.computeVertexNormals();
  return m;
}
