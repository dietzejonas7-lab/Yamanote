/**
 * Running gear and roof equipment of the E235-0 for the model generator.
 * Metres; heights above the top of rail.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

// PLACEHOLDER(e235-bogie): wheel diameter and wheelbase as usual for JR East
// commuter cars (860 mm, 2100 mm), not yet sourced for the E235 bogies
// (DT80 / TR264). Photo C4 gives a wheelbase of ≈ 2.0–2.1 m.
export const WHEEL_DIAMETER_M = 0.86;
export const WHEELBASE_M = 2.1;
/** Wheel back to back is not modelled; wheels sit centred on the rails. */
export const WHEEL_WIDTH_M = 0.125;

// PLACEHOLDER(e235-roof-equipment): air-conditioning unit. Length measured
// on photo C2 (≈ 5.06 m, there apparently ≈ 1.6 m off the car centre; the
// direction is unknown, so it is centred here); top ≈ 4.0 m like the
// AU726A of the E233 (4016.5 mm); width unknown. The E235 carries the AU737.
export const AC_LENGTH_M = 5.06;
export const AC_WIDTH_M = 2.2;
export const AC_TOP_M = 4.0;
// PLACEHOLDER(e235-roof-equipment): shape of the housing. Photos C4 and U2
// show a long rounded hood with ribs at the end towards the cab (+z) and the
// vents at the other end; C2, C4 and the TF3 mod (≈) dark grille panels on
// the sloping rear part, checkered vents along the lower sides and a round
// fan grille on top (TF3 only). Heights, lengths and counts are estimates.
/** Height of the vertical side wall, horizontal radius of the rounded top edges. */
export const AC_SIDE_TOP_M = 3.8;
export const AC_TOP_CORNER_M = 0.5;
/** Hood: length, number of ribs follows from the steps, rib height, end height factor. */
export const AC_HOOD_M = 1.2;
export const AC_RIB_HEIGHT_M = 0.018;
export const AC_HOOD_END_FACTOR = 0.15;
/** Sloping rear (condenser) part: length, height of the rear end face as a share. */
export const AC_REAR_SLOPE_M = 1.4;
export const AC_REAR_HEIGHT_FACTOR = 0.55;
export const AC_GRILLE_PANELS = 6;
export const AC_FAN_RADIUS_M = 0.3;
export const AC_VENT_SIZE_M = 0.035;

/** Height of the lowered pantograph PS33H (Wikipedia ja E235系: 3950 mm). */
export const PANTOGRAPH_LOWERED_M = 3.95;
// PLACEHOLDER(e235-roof-equipment): pantograph above the bogie centre at the
// end of the モハE235 towards car 1; collector head width.
export const PANTOGRAPH_HEAD_WIDTH_M = 1.7;
/** Base frame height above the roof crown (on insulators), lateral place of the roof cable. */
export const PANTOGRAPH_BASE_M = 0.16;
export const PANTOGRAPH_CABLE_X_M = 0.9;

// PLACEHOLDER(e235-underfloor): boxes under the floor (type, size, place
// per car unknown) and the gangway bellows.
export const UNDERFLOOR_BOTTOM_M = 0.45;
/** Panel width of the box covers, air reservoir (radius, length; TF3 mod ≈). */
export const UNDERFLOOR_PANEL_M = 0.75;
export const AIR_TANK_RADIUS_M = 0.2;
export const AIR_TANK_LENGTH_M = 1.5;
// PLACEHOLDER(e235-underfloor): step under the crew door (photo C4 shows a
// step there, the TF3 mod a short ladder): lowest rung, rung count.
export const CREW_STEP_BOTTOM_M = 0.5;
export const CREW_STEP_RUNGS = 2;
export const GANGWAY_WIDTH_M = 1.2;
export const GANGWAY_TOP_M = 3.05;
