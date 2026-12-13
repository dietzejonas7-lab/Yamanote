/**
 * Front of the E235-0 cab car, measured on a near-frontal free photo
 * (docs/E235_DIMENSIONS.md, photo C3; scale from the known roof height and
 * sill height, ≈ ±3 cm). Heights above the top of rail; x from the centre
 * line. The depth of the front (bulges, inclination) is not measured: the
 * face is modelled flat and vertical.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

// PLACEHOLDER(e235-front-geometry): all values in this file.

/** Width of the flat front face; the body is 2.95 m wide behind it. */
export const FRONT_FACE_WIDTH_M = 2.77;
/** Depth of the rounded corner between car side and front face (plan view). */
export const FRONT_CORNER_DEPTH_M = 0.17;
/** Radius of the upper corners of the front outline (front view). */
export const FRONT_TOP_CORNER_M = 0.36;

/** Green border around the black band: at the top and at the sides. */
export const FRONT_BORDER_TOP_M = 0.105;
export const FRONT_BORDER_SIDE_M = 0.06;
/** Lower edge of the solid black band (top: roof contour − border). */
export const BLACK_BAND_BOTTOM_M = 2.04;
/** Windscreen: bottom edge, divider to the panel above it. */
export const WINDSCREEN_BOTTOM_M = 2.235;
export const WINDSCREEN_TOP_M = 3.22;
/** Destination LED in the panel above the windscreen. */
export const FRONT_LED_WIDTH_M = 1.05;
export const FRONT_LED_BOTTOM_M = 3.28;
export const FRONT_LED_TOP_M = 3.43;
/** Head/tail lamps: centre height, lateral offset of the centres, size. */
export const LAMP_CENTRE_M = 3.37;
export const LAMP_OFFSET_M = 0.89;
export const LAMP_WIDTH_M = 0.13;
export const LAMP_HEIGHT_M = 0.1;
/** Halftone dots from black (top) to green (bottom); dot pitch not measured. */
export const GRADIENT_TOP_M = BLACK_BAND_BOTTOM_M;
export const GRADIENT_BOTTOM_M = 1.5;
export const GRADIENT_DOT_PITCH_M = 0.036;
/** Lower edge of the green mask: a lip, sloping from CHIN_TOP to CHIN_BOTTOM. */
export const CHIN_BOTTOM_M = 1.29;
export const CHIN_TOP_M = 1.4;
export const CHIN_DEPTH_M = 0.05;
/** Green ends here; below it the black skirt (trapezoid). */
export const SKIRT_TOP_M = 1.08;
export const SKIRT_BOTTOM_M = 0.45;
export const SKIRT_BOTTOM_WIDTH_M = 2.5;
/**
 * Coupler height. The photo gives ≈ 1.0 m but the coupler sits back in the
 * skirt, so the measurement is unreliable; 0.88 m is the usual JR height
 * (not yet sourced for the E235).
 */
export const COUPLER_HEIGHT_M = 0.88;
