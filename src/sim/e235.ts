/**
 * Series E235-0 (Yamanote Line), 11 cars. All real-world constants of the
 * train live here; driving performance follows in phase 1, step 5.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

export const CAR_COUNT = 11;
/** Distance between coupler centres of one car (project context). */
export const CAR_LENGTH_M = 20.0;
export const TRAIN_LENGTH_M = CAR_COUNT * CAR_LENGTH_M;

// PLACEHOLDER(bogie-spacing): distance between the two bogie centres of a car
// (typical for JR East 20 m cars, not yet verified for the E235).
export const BOGIE_CENTRE_DISTANCE_M = 13.8;
/**
 * Front end of the train to the centre of its first bogie. Derived from the
 * two values above; the cab end of the lead car may differ.
 */
export const FRONT_TO_BOGIE_M = (CAR_LENGTH_M - BOGIE_CENTRE_DISTANCE_M) / 2;

// PLACEHOLDER(cab-eye-position): driver's eye relative to the front end of the
// train: distance behind it, height above top of rail, lateral offset
// (positive = left in the direction of travel).
export const CAB_EYE_BEHIND_FRONT_M = 1.5;
export const CAB_EYE_HEIGHT_M = 2.4;
export const CAB_EYE_LATERAL_M = 0;
