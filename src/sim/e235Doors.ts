/**
 * Passenger door centres along the whole eleven-car train, measured from the
 * front coupling plane (the train's front s). Engine-free.
 */
import { CAR_COUNT, CAR_LENGTH_M } from './e235.ts';
import { BODY_END_GAP_M, BODY_LENGTH_CAB_CAR_M, doorCentres } from './e235Body.ts';
import { CAB_DOOR_CENTRES_FROM_FRONT_M } from './e235Side.ts';

/** The cab face stands this far behind the coupling plane at each end of the train. */
export const CAB_FACE_BEHIND_END_M = CAR_LENGTH_M - BODY_END_GAP_M - BODY_LENGTH_CAB_CAR_M;

/** Door centres from the train front, increasing (4 per car and side; the same on both sides). */
export function trainDoorCentresFromFront(): number[] {
  const out: number[] = [];
  const cab = CAB_DOOR_CENTRES_FROM_FRONT_M.map((u) => CAB_FACE_BEHIND_END_M + u);
  out.push(...cab);
  for (let car = 1; car < CAR_COUNT - 1; car++) out.push(...doorCentres().map((u) => car * CAR_LENGTH_M + BODY_END_GAP_M + u));
  out.push(...cab.map((u) => CAR_COUNT * CAR_LENGTH_M - u).reverse());
  return out;
}
