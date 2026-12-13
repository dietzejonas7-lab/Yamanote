/**
 * Round speedometer (SVG in the HTML overlay) with needle and digital value.
 * Not the E235 cab display yet (phase 2): a plain HUD instrument.
 */
import { LINE_MAX_SPEED_MS } from '../sim/e235.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_KMH = 120;
const START_DEG = 135;
const SWEEP_DEG = 270;
const C = 100;

function angle(kmh: number): number {
  return START_DEG + (SWEEP_DEG * Math.min(Math.max(kmh, 0), MAX_KMH)) / MAX_KMH;
}

function polar(r: number, deg: number): string {
  const a = (deg * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
}

function dial(): string {
  const parts: string[] = [`<circle class="speedo-face" cx="${C}" cy="${C}" r="96"/>`];
  const limit = LINE_MAX_SPEED_MS * 3.6;
  parts.push(
    `<path class="speedo-limit" d="M ${polar(88, angle(limit))} A 88 88 0 0 1 ${polar(88, angle(MAX_KMH))}"/>`,
  );
  for (let v = 0; v <= MAX_KMH; v += 5) {
    const major = v % 10 === 0;
    parts.push(
      `<path class="speedo-tick${major ? ' major' : ''}" d="M ${polar(84, angle(v))} L ${polar(major ? 72 : 78, angle(v))}"/>`,
    );
    if (v % 20 === 0) {
      const [x, y] = polar(58, angle(v)).split(' ');
      parts.push(`<text class="speedo-label" x="${x}" y="${y}">${v}</text>`);
    }
  }
  parts.push(
    `<path class="speedo-needle" d="M ${C - 12} ${C} L ${C + 80} ${C}"/>`,
    `<circle class="speedo-hub" cx="${C}" cy="${C}" r="6"/>`,
    `<text class="speedo-value" x="${C}" y="${C + 42}">0</text>`,
    `<text class="speedo-unit" x="${C}" y="${C + 60}">km/h</text>`,
  );
  return parts.join('');
}

/** Returns an update function taking the speed in km/h. */
export function createSpeedometer(root: HTMLElement): (kmh: number) => void {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'speedo');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('role', 'img');
  svg.innerHTML = dial();
  root.appendChild(svg);
  const needle = svg.querySelector('.speedo-needle')!;
  const value = svg.querySelector('.speedo-value')!;
  let shownDeg = Number.NaN;
  let shownKmh = -1;
  return (kmh) => {
    const deg = Math.round(angle(kmh) * 10) / 10;
    if (deg !== shownDeg) {
      shownDeg = deg;
      needle.setAttribute('transform', `rotate(${deg} ${C} ${C})`);
    }
    const rounded = Math.round(kmh);
    if (rounded !== shownKmh) {
      shownKmh = rounded;
      value.textContent = String(rounded);
      svg.setAttribute('aria-label', `${rounded} km/h`);
    }
  };
}
