/** Loads the generated train models (public/models/, see tools/build-model.ts). */
import type { Group } from 'three';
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

export async function loadModel(name: string): Promise<Group> {
  const gltf = await new GLTFLoader().loadAsync(modelUrl(name));
  return gltf.scene;
}
