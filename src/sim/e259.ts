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

// PLACEHOLDER(e259-body): not in the sources; estimated from photos on
// Wikimedia Commons (side views of クロE259-1, モハE258-1, モハE259-1,
// モハE259-501; fronts of Ne003/Ne007/Ne018, docs/E259_DIMENSIONS.md).
export const E259_BODY_BOTTOM_M = 0.95;
/** Roof arc and its rounded shoulder; the carmine roof starts at the shoulder (≈ 3.17 m). */
export const E259_ROOF_EDGE_M = 3.38;
export const E259_ROOF_FILLET_M = 0.3;
/**
 * Black window band from the window's lower edge up to the carmine roof
 * shoulder (ja Wikipedia, colour description), the glass at its foot. The
 * band top is the shoulder of the section (≈ 3.17 m, tools/model/e259/section.ts).
 */
export const E259_BAND_BOTTOM_M = 2.0;
export const E259_WINDOW_BOTTOM_M = 2.03;
export const E259_DOOR_TOP_M = 3.08;
/** Passenger door centre from the body end; middle cars have one door per side, at one end. */
export const E259_DOOR_FROM_END_M = 1.15;
/** Middle car window band: from the door end and from the far end (light grey field beyond it). */
export const E259_BAND_FROM_DOOR_END_M = 3.9;
export const E259_BAND_FROM_FAR_END_M = 1.6;
/**
 * Cab car: high cab under a raised dark canopy. Its top is the 全高 of the
 * end cars, 4,052.5 mm (ja infobox; taken as the canopy top, prüfen), the
 * body roof elsewhere 3,655 mm. Canopy length, nose length and the face
 * after photos (front Ne010, sides Ne003/クロE259-1, Wikimedia Commons).
 */
export const E259_CAB_TOP_M = 4.0525;
export const E259_CANOPY_FROM_TIP_M = 3.5;
export const E259_CANOPY_RAMP_M = 1.4;
export const E259_NOSE_LENGTH_M = 1.8;
export const E259_CREW_DOOR_FROM_TIP_M = 3.25;
export const E259_FRONT_DOOR_FROM_TIP_M = 4.35;
// PLACEHOLDER(e259-bogie): bogie centre distance (not in the sources).
export const E259_BOGIE_CENTRES_M = 14.0;

/** Car types of the set; model file stem in public/models/. */
export type E259CarType = 'kuha258' | 'moha258' | 'moha259' | 'moha258-500' | 'moha259-500' | 'kuro259';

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
  { number: 4, type: 'moha258-500', pantographs: 0 },
  { number: 5, type: 'moha259-500', pantographs: 2 },
  { number: 6, type: 'kuro259', pantographs: 0 },
];

/** Length of the set over the couplers: 2 × 21.43 + 4 × 20.5 = 124.86 m (ja 編成長). */
export const E259_SET_LENGTH_M = 2 * E259_CAB_CAR_LENGTH_M + 4 * E259_MIDDLE_CAR_LENGTH_M;
