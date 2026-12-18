/**
 * Design values for the invented line: what a Japanese commuter line
 * typically has. Typical values, not one real place; each is marked
 * "(prüfen)" in docs/OPEN_QUESTIONS.md (line-standards) until a source for
 * the JR design rules is found.
 */
import { TRAIN_LENGTH_M } from '../../src/sim/e235.ts';

/** Centre distance of neighbouring tracks without a platform between them. */
export const TRACK_SPACING_M = 4.0;
/** Smallest radius of any track (also relative to ours when a side track swings out). */
export const MIN_RADIUS_M = 400;
/**
 * Smallest swing radius of switches and sidings (crossovers, branches), relative
 * to ours; about a No. 12 turnout (12番分岐器) of a Japanese main line (prüfen).
 */
export const TURNOUT_MIN_RADIUS_M = 250;
/** Island platform (島式) and side platform (相対式) widths (side: like the small station in the user's mod pictures). */
export const ISLAND_WIDTH_M = 9;
export const SIDE_WIDTH_M = 6;
/** Platform behind which another track passes without a stop: clearance of that track from its back. */
export const PASSING_CLEARANCE_M = 1.5;
/** Platforms take the 11-car train with a few metres to spare at each end. */
export const PLATFORM_LENGTH_M = Math.ceil(TRAIN_LENGTH_M + 10);
