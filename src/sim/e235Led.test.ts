import { describe, expect, it } from 'vitest';
import { FLOWER_FRAME_S, FLOWER_ON_MS, LED_PAGE_S, createRearLed, frontLed, ledKey, rearLed, stepRearLed } from './e235Led.ts';

describe('E235 LED displays', () => {
  it('alternates the destination pages at the lead end', () => {
    expect(frontLed(0)).toEqual({ kind: 'destination', page: 0 });
    expect(frontLed(LED_PAGE_S + 0.1)).toEqual({ kind: 'destination', page: 1 });
    expect(frontLed(2 * LED_PAGE_S + 0.1)).toEqual({ kind: 'destination', page: 0 });
  });

  it('shows the flower at the rear end all the time (user decision)', () => {
    const st = createRearLed();
    stepRearLed(st, 0);
    expect(rearLed(st, 0, 11)).toEqual({ kind: 'flower', month: 11, frame: 0 });
  });

  it('can switch the rear end by speed as on the real train', () => {
    const st = createRearLed();
    stepRearLed(st, 0);
    expect(rearLed(st, 0, 11, false).kind).toBe('destination');
    stepRearLed(st, FLOWER_ON_MS * 0.9);
    expect(rearLed(st, 0, 11, false).kind).toBe('destination');
    stepRearLed(st, FLOWER_ON_MS);
    expect(rearLed(st, 0, 11, false)).toEqual({ kind: 'flower', month: 11, frame: 0 });
    // Slowing down for the next stop keeps the flower until the train stands.
    stepRearLed(st, 1);
    expect(rearLed(st, FLOWER_FRAME_S + 0.1, 11, false)).toEqual({ kind: 'flower', month: 11, frame: 1 });
    stepRearLed(st, 0);
    expect(rearLed(st, 0, 11, false).kind).toBe('destination');
  });

  it('keys each picture by what it shows', () => {
    expect(ledKey({ kind: 'destination', page: 1 })).not.toBe(ledKey({ kind: 'destination', page: 0 }));
    expect(ledKey({ kind: 'flower', month: 11, frame: 0 })).not.toBe(ledKey({ kind: 'flower', month: 11, frame: 1 }));
  });
});
