/**
 * E259 series (Narita Express), six-car set: dimensions and formation.
 * Sources: Wikipedia ja JR東日本E259系電車 (infobox and text) and
 * en E259 series, read 16.12.2026; details in docs/E259_DIMENSIONS.md.
 * Model axes as for the E235: origin on top of rail midway between the
 * coupling planes, +z = the car's front (the cab end of a cab car).
 */

/** 全長 of an intermediate car (ja infobox): coupling plane to coupling plane. */
export const E259_MIDDLE_CAR_LENGTH_M = 20.5;
/** 全長 of an end car (ja infobox), rear coupling plane to the front coupler. */
export const E259_CAB_CAR_LENGTH_M = 21.43;
/** 車体長: end cars 21,000 mm (ja text), intermediate cars 20 m (en infobox). */
export const E259_BODY_LENGTH_CAB_M = 21.0;
export const E259_BODY_LENGTH_MIDDLE_M = 20.0;
/** Gap between body end and coupling plane: (20.5 − 20.0) / 2. */
export const E259_END_GAP_M = (E259_MIDDLE_CAR_LENGTH_M - E259_BODY_LENGTH_MIDDLE_M) / 2;
/** 車体幅 2,946 mm (ja/en). */
export const E259_BODY_WIDTH_M = 2.946;
/** 屋根高さ 3,655 mm (ja infobox; en "height"). */
export const E259_ROOF_TOP_M = 3.655;
/** 床面高さ 1,140 mm (ja). */
export const E259_FLOOR_HEIGHT_M = 1.14;
/** Passenger windows: 745 mm high, continuous band (連続窓, ja). */
export const E259_WINDOW_HEIGHT_M = 0.745;
/** Passenger doors: single leaf, 935 mm wide (ja); two per side, one on the Green car. */
export const E259_DOOR_WIDTH_M = 0.935;
/** Seat pitch: ordinary 1,020 mm (ja; en says 1,030), Green 1,160 mm. */
export const E259_SEAT_PITCH_M = 1.02;
export const E259_GREEN_SEAT_PITCH_M = 1.16;
/** Pantograph PS33D, folded height 3,980 mm above rail (ja). */
export const E259_PANTOGRAPH_LOWERED_M = 3.98;

// PLACEHOLDER(e259-body): not in the sources; set after photos of the
// E235 and typical JR East bodies, to be measured on the mod screenshots.
export const E259_BODY_BOTTOM_M = 1.0;
export const E259_ROOF_EDGE_M = 3.38;
export const E259_ROOF_FILLET_M = 0.22;
/** Lower edge of the black window band (window bottom a little above it). */
export const E259_BAND_BOTTOM_M = 1.96;
export const E259_WINDOW_BOTTOM_M = 2.0;
export const E259_DOOR_TOP_M = 3.04;
/** Door centre from the body end (vestibule at each car end). */
export const E259_DOOR_FROM_END_M = 1.05;
/** Nose: length of the tapering front, cab room behind it. */
export const E259_NOSE_LENGTH_M = 2.3;
export const E259_CAB_LENGTH_M = 1.6;
// PLACEHOLDER(e259-bogie): bogie centre distance (not in the sources).
export const E259_BOGIE_CENTRES_M = 14.0;

/** Car types of the set; model file stem in public/models/. */
export type E259CarType = 'kuha258' | 'moha258' | 'moha259' | 'moha259-500' | 'kuro259';

export interface E259Car {
  /** 号車: car 1 at the Tokyo end, car 6 (Green car) at the Narita end. */
  number: number;
  type: E259CarType;
  /** Single-arm pantographs on the roof (ja 編成表; car 5 has a spare one). */
  pantographs: number;
}

/** 6-car set, 4M2T (ja 編成表). */
export const E259_FORMATION: readonly E259Car[] = [
  { number: 1, type: 'kuha258', pantographs: 0 },
  { number: 2, type: 'moha258', pantographs: 0 },
  { number: 3, type: 'moha259', pantographs: 1 },
  { number: 4, type: 'moha258', pantographs: 0 },
  { number: 5, type: 'moha259-500', pantographs: 2 },
  { number: 6, type: 'kuro259', pantographs: 0 },
];

/** Length of the set over the couplers: 2 × 21.43 + 4 × 20.5 = 124.86 m (ja 編成長). */
export const E259_SET_LENGTH_M = 2 * E259_CAB_CAR_LENGTH_M + 4 * E259_MIDDLE_CAR_LENGTH_M;
