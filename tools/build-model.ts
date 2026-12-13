/**
 * Builds the train models and writes them as .glb to public/models/.
 * The game only loads the .glb files; run this after changing a generator.
 *
 *   npm run model            # write the files, print a short summary
 *   npm run model -- --check # exit 1 if a committed file is out of date
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Box3, Mesh, type Object3D } from 'three';
import { exportGlb } from './lib/glb.ts';
import { MODELS } from './model/models.ts';

function summary(object: Object3D): string {
  let meshes = 0;
  let triangles = 0;
  object.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    meshes++;
    const g = o.geometry;
    triangles += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  });
  const box = new Box3().setFromObject(object);
  const f = (n: number) => n.toFixed(3);
  return (
    `${meshes} meshes, ${triangles} triangles, ` +
    `x ${f(box.min.x)}…${f(box.max.x)}, y ${f(box.min.y)}…${f(box.max.y)}, z ${f(box.min.z)}…${f(box.max.z)} m`
  );
}

const check = process.argv.includes('--check');
let stale = 0;
for (const { file, build } of MODELS) {
  const object = build();
  const glb = await exportGlb(object);
  const same = existsSync(file) && Buffer.compare(readFileSync(file), Buffer.from(glb)) === 0;
  if (check) {
    if (!same) stale++;
    console.log(`${same ? 'ok   ' : 'STALE'} ${file}`);
  } else {
    writeFileSync(file, glb);
    console.log(`${file}: ${glb.byteLength} bytes${same ? ' (unchanged)' : ''}; ${summary(object)}`);
  }
}
if (stale > 0) {
  console.error(`${stale} model file(s) out of date: run npm run model`);
  process.exit(1);
}
