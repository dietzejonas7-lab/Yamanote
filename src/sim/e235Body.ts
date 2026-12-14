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

// PLACEHOLDER(e235-body-section): cross-section measured on free photos
// (docs/E235_DIMENSIONS.md, photo C4, ±3 cm): lower edge of the body side
// ≈ 0.995 m, silhouette of the roof edge seen from the side ≈ 3.38–3.44 m.
// The roof is a circular arc through the roof top that would meet the
// vertical side at ROOF_EDGE_M, rounded off with ROOF_FILLET_M.
export const BODY_BOTTOM_M = 1.0;
export const ROOF_EDGE_M = 3.41;
export const ROOF_FILLET_M = 0.15;
// PLACEHOLDER(e235-roof-ribs): longitudinal ribs of the roof sheet as in the
// TF3 mod (≈): pitch, half width of the ribbed area (smooth strips outside
// it), rib height. Real count and profile unknown.
export const ROOF_RIB_PITCH_M = 0.055;
export const ROOF_RIB_HALF_SPAN_M = 1.05;
export const ROOF_RIB_HEIGHT_M = 0.005;
// PLACEHOLDER(e235-roof-ribs): raised flat strips along both roof edges, just
// outside the ribs (TF3 mod, top view of car 2: |x| ≈ 1.03–1.28 m, ending
// ≈ 0.3 m before the car ends); thickness estimated.
export const ROOF_EDGE_STRIP_M = { x: [1.07, 1.32] as const, inset: 0.35, thickness: 0.015 };

/**
 * Lower body narrowing (裾絞り, as on all widened JR East bodies): how far
 * the side wall lies inside the full half width, by height (height, inset).
 * Measured on the silhouette of the front in photo U2 (±1 cm), both sides
 * averaged; above 1.7 m the side is vertical.
 */
export const SIDE_TAPER_M: readonly (readonly [number, number])[] = [
  [0.95, 0.118],
  [1.0, 0.11],
  [1.1, 0.09],
  [1.2, 0.075],
  [1.3, 0.058],
  [1.4, 0.038],
  [1.5, 0.022],
  [1.6, 0.01],
  [1.7, 0],
];

/** Passenger doors per side and car (Wikipedia ja E235系). */
export const DOORS_PER_SIDE = 4;
// PLACEHOLDER(check-e235-doors): pitch 4940 mm as on the E233, first door
// centre 2340 mm from the body end (derived from the E231-500), clear width
// 1300 mm (E231-500); see docs/E235_DIMENSIONS.md.
export const DOOR_PITCH_M = 4.94;
export const DOOR_FIRST_CENTRE_M = 2.34;
export const DOOR_CLEAR_WIDTH_M = 1.3;
// PLACEHOLDER(door-height): visible door leaves on photo C4, 1.13–2.97 m.
export const DOOR_HEIGHT_M = 1.84;
// PLACEHOLDER(e235-side-layout): measured on photos C2/C4 (≈ ±3 cm), see
// docs/E235_DIMENSIONS.md. Visible width of both door leaves together.
export const DOOR_LEAVES_WIDTH_M = 1.32;
/** Window in each door leaf: width, centre from the door centre, bottom, top. */
export const DOOR_WINDOW_WIDTH_M = 0.39;
export const DOOR_WINDOW_OFFSET_M = 0.35;
export const DOOR_WINDOW_BOTTOM_M = 1.93;
export const DOOR_WINDOW_TOP_M = 2.74;
/** Green panel above each door (same width as the door), bottom and top. */
export const DOOR_PANEL_BOTTOM_M = 3.03;
export const DOOR_PANEL_TOP_M = 3.31;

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
