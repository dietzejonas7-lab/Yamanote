/**
 * Car body of the E235-0 for the model generator (tools/model/). Metres;
 * heights above the top of rail. Sources and status of every value:
 * docs/E235_DIMENSIONS.md.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */
import { CAR_LENGTH_M } from './e235.ts';

/** 車体長 of a middle car / of a cab car (Wikipedia ja E235系). */
export const BODY_LENGTH_M = 19.5;
export const BODY_LENGTH_CAB_CAR_M = 19.57;
/** Coupling plane to the body end of a middle car (derived). */
export const BODY_END_GAP_M = (CAR_LENGTH_M - BODY_LENGTH_M) / 2;
/** 車体幅 (Wikipedia ja E235系). */
export const BODY_WIDTH_M = 2.95;
/**
 * 全高 3620 mm (Wikipedia ja E235系). The E233 gives the same 3620 mm as
 * 車体高 measured to the roof top (屋根上面), so this is taken as the roof.
 */
export const ROOF_TOP_M = 3.62;
/** 床面高さ (Wikipedia en E235 series; ja E233系). */
export const FLOOR_HEIGHT_M = 1.13;

// PLACEHOLDER(e235-body-section): lower edge of the body side; the real
// cross-section (side sill, roof curve) comes from photos in step 5.
export const BODY_BOTTOM_M = 1.0;

/** Passenger doors per side and car (Wikipedia ja E235系). */
export const DOORS_PER_SIDE = 4;
// PLACEHOLDER(check-e235-doors): pitch 4940 mm as on the E233, first door
// centre 2340 mm from the body end (derived from the E231-500), clear width
// 1300 mm (E231-500); see docs/E235_DIMENSIONS.md.
export const DOOR_PITCH_M = 4.94;
export const DOOR_FIRST_CENTRE_M = 2.34;
export const DOOR_CLEAR_WIDTH_M = 1.3;
// PLACEHOLDER(door-height): clear height of the passenger doors.
export const DOOR_HEIGHT_M = 1.85;

/** Door centres of a middle car, from one body end, increasing. */
export function doorCentres(): number[] {
  return Array.from({ length: DOORS_PER_SIDE }, (_, i) => DOOR_FIRST_CENTRE_M + i * DOOR_PITCH_M);
}

/**
 * 黄緑6号 („uguisu“ green), Munsell 7.5GY 6.5/7.8; sRGB as given by
 * Wikipedia ja „黄緑6号“. PLACEHOLDER(e235-colors): the E235 wears a film in
 * this colour; whether it looks the same needs photos.
 */
export const LINE_GREEN = 0x7bab4f;
// PLACEHOLDER(e235-colors): unpainted stainless steel as a plain colour.
export const STAINLESS = 0xb4b8bc;
