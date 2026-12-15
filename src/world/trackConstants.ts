/**
 * Track and viaduct dimensions used by the track generator.
 * y = 0 is the top of rail (Schienenoberkante) of our track.
 */

/** Cape gauge, distance between the inner faces of the rail heads (fact). */
export const GAUGE_M = 1.067;

// PLACEHOLDER(track-profile): rail and sleeper dimensions are not sourced yet.
export const RAIL_HEAD_WIDTH_M = 0.065;
export const RAIL_HEIGHT_M = 0.15;
export const SLEEPER_LENGTH_M = 2.0;
export const SLEEPER_WIDTH_M = 0.24;
export const SLEEPER_HEIGHT_M = 0.17;
export const SLEEPER_SPACING_M = 0.6;

// PLACEHOLDER(viaduct-height): height of the top of rail above street level.
export const VIADUCT_RAIL_HEIGHT_M = 8;
// PLACEHOLDER(viaduct-deck): one graybox deck under all tracks of our level, reaching
// DECK_WIDTH_M / 2 beyond the outer ones (real viaducts: separate structures, unknown).
export const DECK_WIDTH_M = 4;
/** Where tracks end or leave, the deck narrows by at most this much per metre of s (no steps). */
export const DECK_TAPER = 0.5;
export const DECK_TOP_BELOW_RAIL_M = 0.45;
export const DECK_THICKNESS_M = 1.0;

/** Distance from the track centreline to the centre of each rail head. */
export const RAIL_CENTRE_OFFSET_M = (GAUGE_M + RAIL_HEAD_WIDTH_M) / 2;

// PLACEHOLDER(platform-height): platform top above top of rail.
export const PLATFORM_HEIGHT_M = 1.1;
// PLACEHOLDER(platform-edge-offset): platform edge from the track centreline.
export const PLATFORM_EDGE_OFFSET_M = 1.5;
