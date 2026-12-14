/** The generated models: output file (served from public/) and generator. */
import type { Object3D } from 'three';
import { buildCab } from './cab.ts';
import { buildCabCar, buildCabCarE234, buildMotorCarWithPantograph, buildTrailerCar } from './e235Cars.ts';

export interface ModelSpec {
  /** Path in the repository; the game loads it from models/<name>. */
  file: string;
  build(): Object3D;
}

export const MODELS: ModelSpec[] = [
  { file: 'public/models/e235-kuha.glb', build: buildCabCar },
  { file: 'public/models/e235-saha.glb', build: buildTrailerCar },
  { file: 'public/models/e235-moha.glb', build: buildMotorCarWithPantograph },
  { file: 'public/models/e235-kuha234.glb', build: buildCabCarE234 },
  { file: 'public/models/e235-cab.glb', build: buildCab },
];
