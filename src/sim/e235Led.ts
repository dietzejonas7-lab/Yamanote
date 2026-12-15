/**
 * What the full-colour LED displays at both ends of the E235 show (no
 * Three.js here): the lead end and, until the train is under way, the rear
 * end alternate between the line name and the direction; after departure the
 * rear end switches to the flower of the month (CLAUDE.md, user 14.12.2026:
 * the flowers only ever show at the rear cab car).
 */
import { LED_DISPLAY_HEIGHT_M } from './e235Front.ts';
import { SIDE_DISPLAY_M } from './e235Side.ts';

/**
 * Pixel matrix of the display between the tail lamps. Counted on the TF3 mod
 * screenshots (user, 14.12.2026): ≈ 48 rows over the panel height, pitch
 * square, display 467 : 82 px wide : high.
 * PLACEHOLDER(led-matrix-res): the real E235 resolution is not known.
 */
export const LED_ROWS = 48;
export const LED_COLS = 272;

/** Time each destination page stays on. PLACEHOLDER(led-page-time). */
export const LED_PAGE_S = 3;
/** The flower motifs change frame every 3 s (CLAUDE.md). */
export const FLOWER_FRAME_S = 3;
export const FLOWER_FRAMES = 2;
/**
 * Speed from which the rear display shows the flower after departure.
 * PLACEHOLDER(flower-switch-speed): real value unknown. Back to the destination once
 * the train stands (PLACEHOLDER as well).
 */
export const FLOWER_ON_MS = 20 / 3.6;
export const STANDING_MS = 0.05;
/**
 * User decision (14.12.2026): the rear end shows the flower all the time,
 * also standing, although the real train shows the destination there
 * until it is under way. false = switch by speed as on the real train.
 */
export const REAR_ALWAYS_FLOWER = true;

/**
 * The two destination pages, with their English lines. The line is invented
 * (tools/line/definition.ts): the direction names its third station and a
 * station further along the ring that is not built yet.
 */
export const DESTINATION_PAGES = [
  { ja: '山手線', en: 'Yamanote Line' },
  { ja: '青葉町・若松方面', en: 'For Aobacho & Wakamatsu' },
] as const;

export type LedContent = { kind: 'destination'; page: number } | { kind: 'flower'; month: number; frame: number };

export interface RearLedState {
  flowers: boolean;
}

export function createRearLed(): RearLedState {
  return { flowers: false };
}

/** Follows the train speed (m/s): flowers from FLOWER_ON_MS, back when standing. */
export function stepRearLed(st: RearLedState, v: number): void {
  if (v >= FLOWER_ON_MS) st.flowers = true;
  else if (v <= STANDING_MS) st.flowers = false;
}

function destination(t: number): LedContent {
  return { kind: 'destination', page: Math.floor(t / LED_PAGE_S) % DESTINATION_PAGES.length };
}

/** Lead end at time t (s). */
export function frontLed(t: number): LedContent {
  return destination(t);
}

/** Rear end at time t (s); month 1–12. */
export function rearLed(st: RearLedState, t: number, month: number, always = REAR_ALWAYS_FLOWER): LedContent {
  if (!st.flowers && !always) return destination(t);
  return { kind: 'flower', month, frame: Math.floor(t / FLOWER_FRAME_S) % FLOWER_FRAMES };
}

/** Same content, same picture: the display redraws only when this key changes. */
export function ledKey(c: LedContent): string {
  return c.kind === 'destination' ? `d${c.page}` : `f${c.month}.${c.frame}`;
}

/** LED pitch of the end display (square pixels). */
export const LED_PITCH_M = LED_DISPLAY_HEIGHT_M / LED_ROWS;

/**
 * Side destination displays of the cab cars (SIDE_DISPLAY_M, e235Side.ts).
 * PLACEHOLDER(e235-side-led): the same LED pitch as the end display is
 * assumed; layout (line name on a green field, then the direction, Japanese
 * and English pages alternating) not checked on the real train.
 */
export const SIDE_LED_ROWS = Math.round(SIDE_DISPLAY_M.height / LED_PITCH_M);
export const SIDE_LED_COLS = Math.round(SIDE_DISPLAY_M.width / LED_PITCH_M);
const [LINE, DIRECTION] = DESTINATION_PAGES;
export const SIDE_PAGES = [
  { line: LINE.ja, direction: DIRECTION.ja },
  { line: LINE.en, direction: DIRECTION.en },
] as const;

/** Page of the side displays at time t (s): 0 Japanese, 1 English. */
export function sideLed(t: number): number {
  return Math.floor(t / LED_PAGE_S) % SIDE_PAGES.length;
}
