import { describe, expect, it } from 'vitest';
import { createWiper, stepWiper, WIPER_CYCLE_S, WIPER_SWEEP_DEG, wiperAngle } from './wiper.ts';

describe('wiper', () => {
  it('stays parked while off', () => {
    const w = createWiper();
    stepWiper(w, 1);
    expect(wiperAngle(w)).toBe(0);
  });

  it('sweeps fully out at half a stroke and back', () => {
    const w = createWiper();
    w.on = true;
    stepWiper(w, WIPER_CYCLE_S / 2);
    expect(wiperAngle(w)).toBeCloseTo((WIPER_SWEEP_DEG * Math.PI) / 180, 6);
    stepWiper(w, WIPER_CYCLE_S / 2 - 1e-9);
    expect(wiperAngle(w)).toBeCloseTo(0, 6);
  });

  it('finishes its stroke and parks when switched off', () => {
    const w = createWiper();
    w.on = true;
    stepWiper(w, WIPER_CYCLE_S * 0.3);
    w.on = false;
    stepWiper(w, WIPER_CYCLE_S * 0.5);
    expect(w.phase).toBeGreaterThan(0);
    stepWiper(w, WIPER_CYCLE_S * 0.3);
    expect(w.phase).toBe(0);
    expect(wiperAngle(w)).toBe(0);
  });
});
