/** The generated models: output file (served from public/) and generator. */
import type { Object3D } from 'three';
import { buildCabCar, buildMotorCarWithPantograph, buildTrailerCar } from './e235Cars.ts';

export interface ModelSpec {
  /** Path in the repository; the game loads it from models/<name>. */
  file: string;
  build(): Object3D;
}

export const MODELS: ModelSpec[] = [
  { file: 'public/models/e235-kuha.glb', build: buildCabCar },
  { file: 'public/models/e235-saha.glb', build: buildTrailerCar },
  { file: 'public/models/e235-moha.glb', build: buildMotorCarWithPantograph },
];
