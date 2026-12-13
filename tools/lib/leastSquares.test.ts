import { describe, expect, it } from 'vitest';
import { choleskySolve, levenbergMarquardt } from './leastSquares.ts';

describe('choleskySolve', () => {
  it('solves a symmetric positive definite system', () => {
    const M = Float64Array.from([4, 2, 0, 2, 5, 1, 0, 1, 3]);
    const x = choleskySolve(M, Float64Array.from([2, 3, 4]), 3)!;
    // Check M x = b.
    expect(4 * x[0]! + 2 * x[1]!).toBeCloseTo(2, 12);
    expect(2 * x[0]! + 5 * x[1]! + x[2]!).toBeCloseTo(3, 12);
    expect(x[1]! + 3 * x[2]!).toBeCloseTo(4, 12);
  });

  it('rejects a matrix that is not positive definite', () => {
    expect(choleskySolve(Float64Array.from([1, 2, 2, 1]), Float64Array.from([1, 1]), 2)).toBeNull();
  });
});

describe('levenbergMarquardt', () => {
  const xs = Array.from({ length: 20 }, (_, i) => i / 4);
  const ys = xs.map((x) => 2 * Math.exp(0.3 * x));
  const residuals = (p: Float64Array) => Float64Array.from(xs.map((x, i) => p[0]! * Math.exp(p[1]! * x) - ys[i]!));

  it('fits a non-linear model', () => {
    const res = levenbergMarquardt({ residuals, steps: Float64Array.from([1e-6, 1e-8]) }, Float64Array.from([1, 0.1]));
    expect(res.p[0]).toBeCloseTo(2, 6);
    expect(res.p[1]).toBeCloseTo(0.3, 6);
  });

  it('respects bounds', () => {
    const res = levenbergMarquardt(
      { residuals, steps: Float64Array.from([1e-6, 1e-8]), upper: Float64Array.from([Infinity, 0.25]) },
      Float64Array.from([1, 0.1]),
    );
    expect(res.p[1]).toBeLessThanOrEqual(0.25);
  });
});
