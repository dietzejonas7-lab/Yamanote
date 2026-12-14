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
// AU726A of the E233 (4016.5 mm); width as in the TF3 mod (≈ 2.2 m).
// The E235 carries the AU737.
export const AC_LENGTH_M = 5.06;
export const AC_WIDTH_M = 2.2;
export const AC_TOP_M = 4.0;
// PLACEHOLDER(e235-roof-equipment): shape after the TF3 mod (≈, screenshots
// of the cab car from all sides, 14.12.2026): ribbed sloping ends at both
// ends; towards the cab (+z) a smooth cover with rounded top edges; towards
// the car end a part with a flat top, a round fan grille and grille panels
// on its sloping sides; vents along the low side wall. The mod's unit is
// only ≈ 3.3 m long: its proportions are used, the length stays the photo
// value. Photos C4 and U2 show ribs at the end towards the cab.
/** Top of the low side wall; half width of the flat top; ledge between wall and slope. */
export const AC_SIDE_TOP_M = 3.68;
export const AC_TOP_HALF_WIDTH_M = 0.55;
export const AC_LEDGE_M = 0.04;
/** Cover: horizontal radius of its rounded top edges, how far it stands proud of the fan part. */
export const AC_COVER_CORNER_M = 0.55;
export const AC_COVER_PROUD_M = 0.012;
/** Share of the length between the sloping ends taken by the cover (mod ≈ 45 %). */
export const AC_COVER_SHARE = 0.45;
/** Sloping ends: horizontal run, number of ribs, rib height. */
export const AC_END_SLOPE_M = 0.35;
export const AC_END_RIBS = 4;
export const AC_RIB_HEIGHT_M = 0.012;
/** Fan grille radius; grille panels: rows up the slope, pitch along the car; vent opening size. */
export const AC_FAN_RADIUS_M = 0.4;
export const AC_GRILLE_ROWS = 5;
export const AC_GRILLE_PITCH_M = 0.15;
export const AC_VENT_SIZE_M = 0.035;

/** Roof antenna on the cab car: place across (x, +x = left) and behind the front face. */
export interface RoofAntenna {
  kind: 'mast' | 'whip' | 'dome';
  x: number;
  fromFront: number;
}
// PLACEHOLDER(e235-roof-equipment): antennas on the cab car roof. Photo U2
// shows a thick mast at x = 0.41 m and a thin whip at x = −0.55 m behind the
// mask; the TF3 mod (≈) shows tapered masts on square base plates, a small
// dome and two more masts further back (≈ 4.3 m behind the front and near
// the rear end). Distances from the front and heights are estimates.
export const CAB_ROOF_ANTENNAS: readonly RoofAntenna[] = [
  { kind: 'mast', x: 0.41, fromFront: 1.07 },
  { kind: 'whip', x: -0.55, fromFront: 1.47 },
  { kind: 'dome', x: -0.44, fromFront: 1.16 },
  { kind: 'mast', x: 0.19, fromFront: 4.33 },
  { kind: 'mast', x: 0, fromFront: 15.9 },
];
/** Tapered mast (TF3 mod ≈): radii at foot and top, height above its base plate, plate size. */
export const ANTENNA_MAST_RADII_M: readonly [number, number] = [0.06, 0.045];
export const ANTENNA_MAST_HEIGHT_M = 0.28;
export const ANTENNA_PLATE_M = 0.22;
/** Whip (photo U2): radius and height above the roof; dome (TF3 mod ≈): radius and height. */
export const ANTENNA_WHIP_M: readonly [number, number] = [0.015, 0.3];
export const ANTENNA_DOME_M: readonly [number, number] = [0.065, 0.045];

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
