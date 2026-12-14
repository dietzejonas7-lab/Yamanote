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

// PLACEHOLDER(e235-roof-equipment): air-conditioning unit (the E235 carries
// the AU737). Decision of the user (14.12.2026): the roof garden follows the
// TF3 mod (≈, screenshots of the cab car from all sides) even where photos
// differ, with sensible proportions. Mod: ≈ 3.3 × 2.2 m, centre ≈ 10.5 m
// behind the front of the cab car (photo C2 had given ≈ 5.06 m for the
// motor car); top ≈ 4.05 m (mod side view; the AU726A of the E233 has 4016.5 mm).
export const AC_LENGTH_M = 3.3;
export const AC_WIDTH_M = 2.2;
export const AC_TOP_M = 4.05;
/**
 * Centre of the unit (z, model axes; mod ≈): cab car, and the middle cars
 * (mod side views of cars 2 and 3: ≈ 0.8 m off the car centre, away from the cab).
 */
export const AC_CAB_CAR_Z_M = -0.71;
export const AC_MIDDLE_CAR_Z_M = -0.8;
// PLACEHOLDER(e235-roof-equipment): shape after the TF3 mod: ribbed sloping
// ends at both ends; one rounded cross-section (low side wall, rounded top
// edges, flat top); towards the cab (+z) a smooth cover, towards the car end
// the fan part with a round fan grille on top and grille panels on both
// rounded sides; slots and vents along the low side wall.
/** Top of the low side wall; horizontal radius of the rounded top edges, in steps (one grille row each). */
export const AC_SIDE_TOP_M = 3.69;
export const AC_TOP_CORNER_M = 0.55;
export const AC_TOP_CORNER_STEPS = 8;
/** How far the cover stands proud of the fan part; its share of the length between the sloping ends. */
export const AC_COVER_PROUD_M = 0.01;
export const AC_COVER_SHARE = 0.45;
/** Sloping ends: horizontal run, number of ribs, rib height. */
export const AC_END_SLOPE_M = 0.33;
export const AC_END_RIBS = 4;
export const AC_RIB_HEIGHT_M = 0.012;
/** Fan grille radius; grille panel pitch along the car; vent opening size. */
export const AC_FAN_RADIUS_M = 0.4;
export const AC_GRILLE_PITCH_M = 0.1;
export const AC_VENT_SIZE_M = 0.035;

/** Roof antenna on the cab car: place across (x, +x = left) and behind the front face. */
export interface RoofAntenna {
  kind: 'mast' | 'dome';
  x: number;
  fromFront: number;
}
// PLACEHOLDER(e235-roof-equipment): antennas on the cab car roof as in the
// TF3 mod (≈, measured on its top view; user decision as above): tapered
// masts on square base plates near the front, ≈ 4.3 m behind it and near
// the rear end, a small dome near the front. Photo U2 shows a thick mast at
// x = 0.41 m and a thin whip at x = −0.55 m instead.
export const CAB_ROOF_ANTENNAS: readonly RoofAntenna[] = [
  { kind: 'mast', x: 0.875, fromFront: 1.23 },
  { kind: 'dome', x: -0.44, fromFront: 1.16 },
  { kind: 'mast', x: 0.19, fromFront: 4.33 },
  { kind: 'mast', x: 0, fromFront: 15.9 },
];
// PLACEHOLDER(e235-roof-equipment): the other cab car, クハE234 (car 1), has
// other antennas in the TF3 mod (≈, measured on its side view from above,
// door pitch as scale): masts ≈ 1.6, 4.5 and 7.5 m behind the front (the last
// just ahead of the air conditioner), none behind it; the dome ≈ 2.2 m behind
// the front close to the left roof edge. The front mast at x ≈ 0.41 m matches
// photo U2.
export const CAB_E234_ROOF_ANTENNAS: readonly RoofAntenna[] = [
  { kind: 'mast', x: 0.41, fromFront: 1.6 },
  { kind: 'dome', x: -0.95, fromFront: 2.2 },
  { kind: 'mast', x: -0.22, fromFront: 4.5 },
  { kind: 'mast', x: 0, fromFront: 7.5 },
];
/** Tapered mast: radii at foot and top, height above its base plate, plate size. */
export const ANTENNA_MAST_RADII_M: readonly [number, number] = [0.07, 0.055];
export const ANTENNA_MAST_HEIGHT_M = 0.28;
export const ANTENNA_PLATE_M = 0.26;
/** Dome: radius and height. */
export const ANTENNA_DOME_M: readonly [number, number] = [0.075, 0.05];

/** Height of the lowered pantograph PS33H (Wikipedia ja E235系: 3950 mm). */
export const PANTOGRAPH_LOWERED_M = 3.95;
// PLACEHOLDER(e235-roof-equipment): pantograph after the TF3 mod (user
// decision 14.12.2026): above the bogie centre at the end of the モハE235
// towards the cab car (+z, mod car 3; Wikipedia does not say which end);
// collector head width; base frame on four insulators standing on two slabs
// along the car; arm lengths in the mod's ratio; surge arrester beside it.
export const PANTOGRAPH_HEAD_WIDTH_M = 1.7;
/** Base frame height above the roof crown (on insulators). */
export const PANTOGRAPH_BASE_M = 0.16;
/** Insulators at ±x, ±z around the pantograph centre. */
export const PANTOGRAPH_INSULATOR_X_M = 0.5;
export const PANTOGRAPH_INSULATOR_Z_M = 0.55;
/** Slabs under the insulators: width, half length. */
export const PANTOGRAPH_SLAB_M: readonly [number, number] = [0.32, 0.8];
/** Lower and upper arm (hinge → knee → head). */
export const PANTOGRAPH_ARMS_M: readonly [number, number] = [1.0, 1.38];
/** Surge arrester: radius, height, place (x, z from the pantograph centre towards the car end). */
export const ARRESTER_M: readonly [number, number] = [0.085, 0.22];
export const ARRESTER_AT_M: readonly [number, number] = [0.48, 1.0];
/** Flat cable runs on the roof: width; lateral place of the two runs. */
export const ROOF_CABLE_WIDTH_M = 0.07;
export const ROOF_CABLE_X_M: readonly [number, number] = [-0.75, 0.78];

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

/*
 * Between the cars (TF3 mod, user 14.12.2026; PLACEHOLDER(e235-car-ends)):
 * stainless anti-fall plates beside the gangway, standing out from each body
 * end into the gap near both car sides, and jumper hoses hanging in U-shapes
 * from the underframe ends, three on each side, meeting in the coupling plane.
 */
export const END_COVER_M = { out: 0.16, bottom: 1.15, top: 2.28, thickness: 0.02, inset: 0.06 };
/** Jumper hoses: lateral positions, socket height and set-back from the body end, lowest points, radius. */
export const JUMPER_HOSES_M = { x: [0.5, 0.65, 0.8], socketY: 0.92, socketIn: 0.3, low: [0.58, 0.46, 0.34], radius: 0.022 };
