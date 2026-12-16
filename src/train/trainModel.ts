/** Loads the generated train models (public/models/, see tools/build-model.ts). */
import { type Group, type Material, Mesh, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** クハE235, cab car leading the inner loop (cab at +z). */
export const E235_CAB_CAR_MODEL = 'e235-kuha.glb';
/** サハE235, trailer behind the cab car (car 10), no pantograph. */
export const E235_TRAILER_MODEL = 'e235-saha.glb';
/** モハE235, motor car with a lowered pantograph (car 9). */
export const E235_MOTOR_CAR_MODEL = 'e235-moha.glb';
/** クハE234, cab car at the other end (car 1), cab at +z like car 11; other antennas. */
export const E235_CAB_CAR_E234_MODEL = 'e235-kuha234.glb';
/** Far-view version (LOD, simple bogies) of a car model; same axes. */
export function farModel(name: string): string {
  return name.replace(/\.glb$/, '-far.glb');
}
/** Driver's cab (inside), in the axes of the cab-car models. */
export const E235_CAB_MODEL = 'e235-cab.glb';

/**
 * The .glb keeps its name across deployments and GitHub Pages lets browsers
 * cache it for 10 minutes; ?v=<build> gives each deployment a URL no cache
 * has seen, so a phone never shows an old model next to new code.
 */
export function modelUrl(name: string): string {
  return `${import.meta.env.BASE_URL}models/${name}?v=${__BUILD_ID__}`;
}

/**
 * Surfaces laid on others (meshes named `decalN…`, tools/model/parts.ts:
 * paint fields, glass, lettering) only a few millimetres proud: drawn with a
 * depth offset that grows with N, so they do not flicker at a distance,
 * where the depth buffer cannot tell millimetres apart.
 */
export function offsetDecals(root: Object3D): void {
  root.traverse((obj) => {
    const n = Number(/decal(\d)/.exec(obj.name)?.[1] ?? 0);
    if (!n || !(obj instanceof Mesh)) return;
    const material = (obj.material as Material).clone();
    material.polygonOffset = true;
    material.polygonOffsetFactor = -n;
    material.polygonOffsetUnits = -4 * n;
    obj.material = material;
  });
}

export async function loadModel(name: string): Promise<Group> {
  const gltf = await new GLTFLoader().loadAsync(modelUrl(name));
  offsetDecals(gltf.scene);
  return gltf.scene;
}
