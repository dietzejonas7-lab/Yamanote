/** The generated models: output file (served from public/) and generator. */
import type { Object3D } from 'three';
import { buildE235Proxy } from './e235Proxy.ts';

export interface ModelSpec {
  /** Path in the repository; the game loads it from models/<name>. */
  file: string;
  build(): Object3D;
}

export const MODELS: ModelSpec[] = [{ file: 'public/models/e235-proxy.glb', build: buildE235Proxy }];
