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

/** Height of the lowered pantograph PS33H (Wikipedia ja E235系: 3950 mm). */
export const PANTOGRAPH_LOWERED_M = 3.95;
// PLACEHOLDER(e235-roof-equipment): pantograph above the bogie centre at the
// end of the モハE235 towards car 1; collector head width.
export const PANTOGRAPH_HEAD_WIDTH_M = 1.7;

// PLACEHOLDER(e235-underfloor): boxes under the floor (type, size, place
// per car unknown) and the gangway bellows.
export const UNDERFLOOR_BOTTOM_M = 0.45;
export const GANGWAY_WIDTH_M = 1.2;
export const GANGWAY_TOP_M = 3.05;
