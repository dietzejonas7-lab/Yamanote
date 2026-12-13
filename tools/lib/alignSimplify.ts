/**
 * Removes every curve that is not needed to stay within the tolerance: a
 * curve stays only where a straight would leave the OSM data by more than
 * the tolerance. Each removal is refitted locally (alignFit.ts).
 */
import type { Chain, Element } from './alignGeom.ts';
import { elementPositions, fitWindow, maxAbs, project } from './alignFit.ts';
import type { P2 } from './geom.ts';

/** Skip curves whose estimated removal error exceeds this many tolerances. */
const HOPELESS_FACTOR = 6;

/** Turn of a curve group transition–arc–transition around arc index i (radians). */
export function curveTurn(els: readonly Element[], i: number): number {
  const a = els[i]!;
  return a.kappa * (a.length + ((els[i - 1]?.length ?? 0) + (els[i + 1]?.length ?? 0)) / 2);
}

/**
 * Removes the curve (transition–arc–transition) around arc `i` and merges
 * the straights on both sides. The neighbouring curves (or the start
 * heading) take half of its turn each, so the rest keeps its heading.
 */
export function removeCurve(chain: Chain, i: number): Chain {
  const els = chain.elements.map((e) => ({ ...e }));
  const half = curveTurn(els, i) / 2;
  const addTurn = (j: number) => {
    const arc = els[j]!;
    const eff = arc.length + (els[j - 1]!.length + els[j + 1]!.length) / 2;
    if (eff <= 0) arc.length = 1;
    arc.kappa += half / Math.max(eff, 1);
  };
  let start = chain.start;
  if (els[i - 4]?.kind === 'arc') addTurn(i - 4);
  else start = { ...start, phi: start.phi + half };
  if (els[i + 4]?.kind === 'arc') addTurn(i + 4);
  const length = els.slice(i - 2, i + 3).reduce((sum, e) => sum + e.length, 0);
  els.splice(i - 2, 5, { kind: 'straight', length, kappa: 0 });
  return { start, elements: els };
}

export interface SimplifyOptions {
  tolerance: number;
  log?: (msg: string) => void;
}

/**
 * Removes curves, smallest turn first, as long as every check point stays
 * within the tolerance (or within the deviation it already had, where the
 * fit could not reach the tolerance). Repeats until nothing changes.
 */
export function simplifyChain(chain: Chain, ref: readonly P2[], check: readonly P2[], opt: SimplifyOptions): Chain {
  let current = chain;
  const limit = Math.max(opt.tolerance, maxAbs(project(current, check).offset));
  const deg = (r: number) => ((r * 180) / Math.PI).toFixed(2);

  // Tries to remove `count` consecutive curves starting at arc index i.
  const tryRemove = (i: number, count: 1 | 2, what: string): boolean => {
    const els = current.elements;
    const pos = elementPositions(current);
    const last = i + 4 * (count - 1);
    // Quick estimate: a straight across the span between the neighbouring
    // curves misses a turn θ by about θ·span/4. Skip hopeless cases.
    const sPrev = i >= 4 ? pos[i - 4]! : 0;
    const sNext = last + 4 < els.length ? pos[last + 4]! : pos[pos.length - 1]!;
    let turn = 0;
    for (let k = i; k <= last; k += 4) turn += Math.abs(curveTurn(els, k));
    if ((turn * (sNext - sPrev)) / 4 > HOPELESS_FACTOR * opt.tolerance) return false;
    let trial = current;
    for (let k = last; k >= i; k -= 4) trial = removeCurve(trial, k);
    const from = Math.max(i - 6, 0);
    const to = Math.min(last + 6, els.length - 1) - 4 * count;
    trial = fitWindow(trial, ref, from, to, { end: 'tie' });
    const dev = maxAbs(project(trial, check).offset);
    const ok = dev <= limit;
    opt.log?.(`  ${ok ? 'removed' : 'kept'} ${what}: without it max ${dev.toFixed(2)} m`);
    if (ok) current = trial;
    return ok;
  };
  // Arc index nearest to position s (indices shift after every removal).
  const arcNear = (s: number): number => {
    const pos = elementPositions(current);
    let best = -1;
    current.elements.forEach((e, k) => {
      if (e.kind === 'arc' && (best < 0 || Math.abs(pos[k]! - s) < Math.abs(pos[best]! - s))) best = k;
    });
    return best >= 0 && Math.abs(pos[best]! - s) <= 20 ? best : -1;
  };
  const arcs = () => {
    const pos = elementPositions(current);
    return current.elements.flatMap((e, i) =>
      e.kind === 'arc' ? [{ s: pos[i]!, turn: Math.abs(curveTurn(current.elements, i)) }] : [],
    );
  };

  for (let pass = 0; pass < 10; pass++) {
    let changed = false;
    // Single curves, smallest turn first.
    for (const c of arcs().sort((a, b) => a.turn - b.turn)) {
      const i = arcNear(c.s);
      if (i >= 0 && tryRemove(i, 1, `curve at s≈${c.s.toFixed(0)} (${deg(c.turn)}°)`)) changed = true;
    }
    if (changed) continue;
    // Pairs (e.g. a small S-curve that shifts the track sideways).
    const list = arcs();
    const pairs = list.slice(1).map((c, k) => ({ s: list[k]!.s, s2: c.s, turn: list[k]!.turn + c.turn }));
    for (const p of pairs.sort((a, b) => a.turn - b.turn)) {
      const i = arcNear(p.s);
      if (i >= 0 && i + 4 < current.elements.length && arcNear(p.s2) === i + 4 &&
        tryRemove(i, 2, `curves at s≈${p.s.toFixed(0)}+${p.s2.toFixed(0)} (${deg(p.turn)}°)`)) changed = true;
    }
    if (!changed) break;
  }
  return current;
}
