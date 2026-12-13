import { describe, expect, it } from 'vitest';
import { formatDecimal, formatMetres, formatStopError, formatToStop } from './format.ts';

describe('HUD formatting', () => {
  it('uses a decimal comma and a real minus sign, never "−0"', () => {
    expect(formatDecimal(3.14159, 2)).toBe('3,14');
    expect(formatDecimal(-2.5, 1)).toBe('−2,5');
    expect(formatDecimal(-0.001, 2)).toBe('0,00');
  });

  it('shows centimetres close to the stop and whole metres far away', () => {
    expect(formatMetres(1234.4)).toBe('1234 m');
    expect(formatMetres(45.67)).toBe('45,7 m');
    expect(formatMetres(4.267)).toBe('4,27 m');
  });

  it('describes the distance to the stop and the stop error', () => {
    expect(formatToStop(12.3)).toBe('12,3 m');
    expect(formatToStop(-0.35)).toBe('0,35 m zu weit');
    expect(formatStopError(0.002)).toBe('genau am Halt');
    expect(formatStopError(0.12)).toBe('0,12 m zu weit');
    expect(formatStopError(-1.5)).toBe('1,50 m zu kurz');
  });
});
