/** Loads the generated train models (public/models/, see tools/build-model.ts). */
import type { Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Placeholder middle car of phase 2, step 2. */
export const E235_PROXY_MODEL = 'e235-proxy.glb';

export function modelUrl(name: string): string {
  return `${import.meta.env.BASE_URL}models/${name}`;
}

export async function loadModel(name: string): Promise<Group> {
  const gltf = await new GLTFLoader().loadAsync(modelUrl(name));
  return gltf.scene;
}
