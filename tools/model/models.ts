/** The generated models: output file (served from public/) and generator. */
import type { Object3D } from 'three';
import { buildCab } from './cab.ts';
import { buildE259CabCar, buildE259MiddleCar } from './e259/cars.ts';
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
  // Far-view versions (LOD): simple bogies.
  { file: 'public/models/e235-kuha-far.glb', build: () => buildCabCar('far') },
  { file: 'public/models/e235-saha-far.glb', build: () => buildTrailerCar('far') },
  { file: 'public/models/e235-moha-far.glb', build: () => buildMotorCarWithPantograph('far') },
  { file: 'public/models/e235-kuha234-far.glb', build: () => buildCabCarE234('far') },
  // E259 (Narita Express), static: merged, one detail level.
  { file: 'public/models/e259-kuha258.glb', build: () => buildE259CabCar(false, 'e259-kuha258', 'クハE258-1') },
  { file: 'public/models/e259-kuro259.glb', build: () => buildE259CabCar(true, 'e259-kuro259', 'クロE259-1') },
  { file: 'public/models/e259-moha258.glb', build: () => buildE259MiddleCar(-1, 0, 'e259-moha258', 'モハE258-1') },
  { file: 'public/models/e259-moha258-500.glb', build: () => buildE259MiddleCar(-1, 0, 'e259-moha258-500', 'モハE258-501') },
  { file: 'public/models/e259-moha259.glb', build: () => buildE259MiddleCar(1, 1, 'e259-moha259', 'モハE259-1') },
  { file: 'public/models/e259-moha259-500.glb', build: () => buildE259MiddleCar(1, 2, 'e259-moha259-500', 'モハE259-501') },
];
