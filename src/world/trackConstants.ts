/**
 * Track dimensions used by the track generator (ground-level track on ballast).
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

// PLACEHOLDER(ballast-bed): ground-level track on a ballast bed (the user's
// decision, 18.12.2026: no viaduct). Typical values, not from a source.
/** Surrounding ground (and the formation under the ballast) below the top of rail. */
export const GROUND_BELOW_RAIL_M = 0.6;
/** Top of the ballast between the sleepers below the top of rail. */
export const BALLAST_TOP_BELOW_RAIL_M = 0.25;
/** Half width of the flat ballast top: the beds of tracks 4 m apart just meet. */
export const BALLAST_HALF_WIDTH_M = 2.0;
/** Ballast shoulder slope, run per metre of fall. */
export const BALLAST_SLOPE = 1.5;

/** Distance from the track centreline to the centre of each rail head. */
export const RAIL_CENTRE_OFFSET_M = (GAUGE_M + RAIL_HEAD_WIDTH_M) / 2;

// PLACEHOLDER(platform-height): platform top above top of rail.
export const PLATFORM_HEIGHT_M = 1.1;
// PLACEHOLDER(platform-edge-offset): platform edge from the track centreline.
export const PLATFORM_EDGE_OFFSET_M = 1.5;
