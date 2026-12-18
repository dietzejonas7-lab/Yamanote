/**
 * Trains standing on sidings: for now one 209-500 eight-car set (Musashino
 * Line) on the main-line storage siding. Placed once, never moves.
 */
import { Group, Matrix4, type Object3D, Vector3 } from 'three';
import { enableShadows } from '../render/scene.ts';
import { S209_BOGIE_CENTRES_M, S209_CAR_LENGTH_M, S209_FORMATION } from '../sim/s209.ts';
import { S209_MODELS } from '../train/s209Models.ts';
import { lightEnd } from '../train/ledDisplay.ts';
import { loadModel } from '../train/trainModel.ts';
import type { RouteData } from './routeData.ts';
import { sideTrackEnd, sideTrackPath } from './sideTracks.ts';
import type { TrackPath, TrackSample } from './trackPath.ts';

/** The siding, and how far before its buffer stop the front coupler stands (world design choice). */
export const PARKED_SIDING = '留置線 3 (main-line storage siding)';
const BUFFER_CLEARANCE_M = 8;

export interface ParkedCar {
  model: string;
  /** Centre of the car (midway between its coupling planes) along our s. */
  s: number;
  /** The model's +z (cab end, car 1 end) points to the rear (towards smaller s). */
  turned: boolean;
}

/** Car 1 towards the buffer stop, car 8 last and turned, so both cabs face outwards. */
export function s209Cars(sFront: number): ParkedCar[] {
  return S209_FORMATION.map((type, i) => ({
    model: S209_MODELS[type],
    s: sFront - (i + 0.5) * S209_CAR_LENGTH_M,
    turned: type === 'kuha208',
  }));
}

const a: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
const b: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };

/** Model matrix of a car centred at s on `path`, body on the chord through its bogie centres. */
function placeCar(path: TrackPath, car: ParkedCar, out: Matrix4): Matrix4 {
  path.sample(car.s + S209_BOGIE_CENTRES_M / 2, a);
  path.sample(car.s - S209_BOGIE_CENTRES_M / 2, b);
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
  const siding = route.sideTracks.find((t) => t.name === PARKED_SIDING);
  if (!siding) return { group, ready: Promise.resolve() };
  const sidingPath = sideTrackPath(path, siding);
  const cars = s209Cars(sideTrackEnd(siding) - BUFFER_CLEARANCE_M);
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
      // PLACEHOLDER(parked-lamps): typical for powered sets on sidings, not checked.
      lightEnd([obj], 'tail');
      group.add(obj);
    }
  })().catch((e: unknown) => console.error('parked trains:', e));
  return { group, ready };
}
