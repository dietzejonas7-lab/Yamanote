/**
 * Trains standing on sidings: for now one E259 (Narita Express) six-car set
 * on the main-line storage siding. Placed once, never moves.
 */
import { Group, Matrix4, type Object3D, Vector3 } from 'three';
import { enableShadows } from '../render/scene.ts';
import {
  E259_BOGIE_CENTRES_M,
  E259_CAB_CAR_LENGTH_M,
  E259_FORMATION,
  E259_MIDDLE_CAR_LENGTH_M,
} from '../sim/e259.ts';
import { E259_MODELS } from '../train/e259Models.ts';
import { lightEnd } from '../train/ledDisplay.ts';
import { loadModel } from '../train/trainModel.ts';
import type { RouteData } from './routeData.ts';
import { sideTrackEnd, sideTrackPath } from './sideTracks.ts';
import type { TrackPath, TrackSample } from './trackPath.ts';

/** The siding, and how far before its buffer stop the front coupler stands (world design choice). */
export const NEX_SIDING = '留置線 3 (main-line storage siding)';
const BUFFER_CLEARANCE_M = 8;

export interface ParkedCar {
  model: string;
  /** Centre of the car (midway between its coupling planes) along our s. */
  s: number;
  /** The model's +z (cab end) points to the rear (towards smaller s). */
  turned: boolean;
}

/** Car 6 (Green car) towards the buffer stop, car 1 last; cab cars face outwards. */
export function nexCars(sFront: number): ParkedCar[] {
  const cars: ParkedCar[] = [];
  let plane = sFront;
  for (const car of [...E259_FORMATION].reverse()) {
    const cab = car.type === 'kuro259' || car.type === 'kuha258';
    const length = cab ? E259_CAB_CAR_LENGTH_M : E259_MIDDLE_CAR_LENGTH_M;
    cars.push({ model: E259_MODELS[car.type], s: plane - length / 2, turned: car.type === 'kuha258' });
    plane -= length;
  }
  return cars;
}

const a: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
const b: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };

/** Model matrix of a car centred at s on `path`, body on the chord through its bogie centres. */
function placeCar(path: TrackPath, car: ParkedCar, out: Matrix4): Matrix4 {
  path.sample(car.s + E259_BOGIE_CENTRES_M / 2, a);
  path.sample(car.s - E259_BOGIE_CENTRES_M / 2, b);
  const f = new Vector3(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
  const l = new Vector3(f.z, 0, -f.x).normalize();
  const u = new Vector3().crossVectors(f, l);
  if (car.turned) {
    f.negate();
    l.negate();
  }
  return out.makeBasis(l, u, f).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

export interface ParkedTrains {
  group: Group;
  ready: Promise<void>;
}

export function createParkedTrains(route: RouteData, path: TrackPath): ParkedTrains {
  const group = new Group();
  group.name = 'parked-trains';
  const siding = route.sideTracks.find((t) => t.name === NEX_SIDING);
  if (!siding) return { group, ready: Promise.resolve() };
  const sidingPath = sideTrackPath(path, siding);
  const cars = nexCars(sideTrackEnd(siding) - BUFFER_CLEARANCE_M);
  const ready = (async () => {
    const files = [...new Set(cars.map((c) => c.model))];
    const models = new Map(await Promise.all(files.map(async (f) => [f, await loadModel(f)] as const)));
    for (const car of cars) {
      const obj: Object3D = models.get(car.model)!.clone(true);
      obj.matrixAutoUpdate = false;
      placeCar(sidingPath, car, obj.matrix);
      obj.matrixWorldNeedsUpdate = true;
      enableShadows(obj);
      // The set waits with its tail lamps on at both ends (only the cab cars have any).
      // PLACEHOLDER(e259-parked-lamps): typical for powered sets on sidings, not checked.
      lightEnd([obj], 'tail');
      group.add(obj);
    }
  })().catch((e: unknown) => console.error('parked trains:', e));
  return { group, ready };
}
