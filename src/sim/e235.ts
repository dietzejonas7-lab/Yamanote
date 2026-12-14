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

// PLACEHOLDER(cab-eye-position): camera in the cab relative to the front end of
// the train: distance behind it, height above top of rail, lateral offset
// (positive = left in the direction of travel). Over the driver's seat of the
// cab model (src/sim/e235Cab.ts: seat 0.8 m behind the front wall, crew door behind it, which is
// 0.3 m behind the coupling plane), a little behind and above a seated
// driver's eye like the cab view of the TF3 mod, so desk and instruments stay
// in the picture; on the seat's centre line 0.8 m left.
export const CAB_EYE_BEHIND_FRONT_M = 1.7;
export const CAB_EYE_HEIGHT_M = 2.8;
export const CAB_EYE_LATERAL_M = 0.8;

// ---------------------------------------------------------------------------
// Performance. Source unless marked: ja.wikipedia „JR東日本E235系電車“,
// infobox 0番台 (read 13.12.2026).

const KMH_PER_S = 1 / 3.6;

/** 編成重量 of the 11-car set (empty). */
export const TRAIN_MASS_KG = 340_800;
// PLACEHOLDER(train-load): passengers on board (mass), none for now.
export const PASSENGER_MASS_KG = 0;

/** 起動加速度 3.0 km/h/s. */
export const START_ACCEL_MS2 = 3.0 * KMH_PER_S;
/** 減速度 4.2 km/h/s (the infobox does not split service and emergency braking). */
export const MAX_SERVICE_DECEL_MS2 = 4.2 * KMH_PER_S;
// PLACEHOLDER(e235-brake): emergency brake, same as the maximum service brake.
export const EMERGENCY_DECEL_MS2 = 4.2 * KMH_PER_S;

/** 6M5T, 4 × MT79 per motor car, 140 kW each (1-hour rating). */
export const MOTOR_CARS = 6;
export const MOTORS_PER_CAR = 4;
export const MOTOR_POWER_W = 140_000;
// PLACEHOLDER(e235-traction): the rated motor power is used as power at the
// wheel above the speed where full starting acceleration needs more power.
export const TRACTION_POWER_W = MOTOR_CARS * MOTORS_PER_CAR * MOTOR_POWER_W;

/** 設計最高速度 120 km/h; 最高運転速度 on the Yamanote Line 90 km/h. */
export const DESIGN_MAX_SPEED_MS = 120 * KMH_PER_S;
export const LINE_MAX_SPEED_MS = 90 * KMH_PER_S;

// PLACEHOLDER(check-e235-notches): one-handle master controller P1–P5, N, B1–B7, EB
// (project context, „prüfen“); notches scale traction and braking linearly.
export const POWER_NOTCHES = 5;
export const BRAKE_NOTCHES = 7;

// PLACEHOLDER(control-response): time constant of the acceleration following
// the controller (traction build-up, brake cylinder pressure).
export const RESPONSE_TIME_S = 0.5;

// PLACEHOLDER(running-resistance): running resistance as deceleration
// a = A + C·v² (v in m/s); about 0.04 m/s² (0.14 km/h/s) at 90 km/h.
export const RESISTANCE_A_MS2 = 0.01;
export const RESISTANCE_C_PER_M = 4.8e-5;
