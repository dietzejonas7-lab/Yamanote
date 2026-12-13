/**
 * Small dense Levenberg–Marquardt solver with a forward-difference Jacobian
 * and bounds (projected steps). Enough for ~200 parameters and a few
 * thousand residuals in the data pipeline.
 */

export interface LmProblem {
  /**
   * Residuals for p. During the Jacobian, `changed` names the one parameter
   * that differs from the point where `base` was computed: a problem may
   * recompute only the residuals that depend on it and copy the rest.
   */
  residuals(p: Float64Array, changed?: number, base?: Float64Array): Float64Array;
  /** Finite-difference step per parameter. */
  steps: Float64Array;
  /** Bounds per parameter (default: unbounded). */
  lower?: Float64Array;
  upper?: Float64Array;
}

export interface LmResult {
  p: Float64Array;
  /** Half the sum of squared residuals. */
  cost: number;
  iterations: number;
}

const halfSq = (r: Float64Array) => r.reduce((sum, v) => sum + v * v, 0) / 2;

export function levenbergMarquardt(
  prob: LmProblem,
  p0: Float64Array,
  maxIter = 50,
  relTol = 1e-10,
): LmResult {
  const n = p0.length;
  let p = Float64Array.from(p0);
  let r = prob.residuals(p);
  let cost = halfSq(r);
  let lambda = 1e-3;
  let it = 0;
  for (; it < maxIter; it++) {
    const m = r.length;
    // Jacobian, column by column.
    const J = new Float64Array(m * n);
    for (let j = 0; j < n; j++) {
      const h = prob.steps[j]!;
      const old = p[j]!;
      p[j] = old + h;
      const rj = prob.residuals(p, j, r);
      p[j] = old;
      for (let i = 0; i < m; i++) J[i * n + j] = (rj[i]! - r[i]!) / h;
    }
    // Normal equations A = JᵀJ, g = Jᵀr (rows are often zero after some column).
    const A = new Float64Array(n * n);
    const g = new Float64Array(n);
    for (let i = 0; i < m; i++) {
      const row = i * n;
      const ri = r[i]!;
      let last = n - 1;
      while (last >= 0 && J[row + last] === 0) last--;
      for (let a = 0; a <= last; a++) {
        const ja = J[row + a]!;
        if (ja === 0) continue;
        g[a]! += ja * ri;
        for (let b = a; b <= last; b++) A[a * n + b]! += ja * J[row + b]!;
      }
    }
    for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) A[a * n + b] = A[b * n + a]!;

    let improved = false;
    for (let tries = 0; tries < 12 && !improved; tries++) {
      const M = Float64Array.from(A);
      for (let a = 0; a < n; a++) M[a * n + a]! += lambda * M[a * n + a]! + 1e-12;
      const step = choleskySolve(M, g, n);
      if (!step) {
        lambda *= 10;
        continue;
      }
      const pNew = new Float64Array(n);
      for (let a = 0; a < n; a++) {
        const v = Math.max(p[a]! - step[a]!, prob.lower?.[a] ?? -Infinity);
        pNew[a] = Math.min(v, prob.upper?.[a] ?? Infinity);
      }
      const rNew = prob.residuals(pNew);
      const costNew = halfSq(rNew);
      if (costNew < cost) {
        const rel = (cost - costNew) / Math.max(cost, 1e-30);
        p = pNew;
        r = rNew;
        cost = costNew;
        lambda = Math.max(lambda / 3, 1e-9);
        improved = true;
        if (rel < relTol) return { p, cost, iterations: it + 1 };
      } else {
        lambda *= 4;
      }
    }
    if (!improved) break;
  }
  return { p, cost, iterations: it };
}

/** Solves M x = b for a symmetric positive definite M (n×n, row-major); null if not SPD. */
export function choleskySolve(M: Float64Array, b: Float64Array, n: number): Float64Array | null {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = M[i * n + j]!;
      for (let k = 0; k < j; k++) sum -= L[i * n + k]! * L[j * n + k]!;
      if (i === j) {
        if (!(sum > 0)) return null;
        L[i * n + i] = Math.sqrt(sum);
      } else {
        L[i * n + j] = sum / L[j * n + j]!;
      }
    }
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = b[i]!;
    for (let k = 0; k < i; k++) sum -= L[i * n + k]! * y[k]!;
    y[i] = sum / L[i * n + i]!;
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = y[i]!;
    for (let k = i + 1; k < n; k++) sum -= L[k * n + i]! * x[k]!;
    x[i] = sum / L[i * n + i]!;
  }
  return x;
}
