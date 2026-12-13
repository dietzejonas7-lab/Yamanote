/**
 * Cab front of the E235 (photo C3): rounded corner from the car side to the
 * flat front face, green mask with black band, windscreen, lamps,
 * destination LED, halftone dots, lip, skirt and coupler.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import * as F from '../../src/sim/e235Front.ts';
import { cap, loft, prism, roundedRect, type Ring } from './loft.ts';
import type { Parts } from './parts.ts';
import { E235_SECTION, bodySection, type BodySection, type Pt } from './profile.ts';
import { beam, boxFromTo } from './shapes.ts';

const CORNER_STEPS = 6;
const LAYER_M = 0.005;
// PLACEHOLDER(e235-front-geometry): skirt depth, wiper position (photo: two
// wipers parked along the lower windscreen edge, rising towards the sides).
const SKIRT_BACK_M = 0.3;
const WIPER_LENGTH_M = 0.7;

/** Section with the same roof circle as the body, narrower and more rounded. */
function innerSection(halfWidth: number, crown: number, bottom: number, fillet: number): BodySection {
  const body = E235_SECTION;
  const rise = body.crown - body.edge;
  const radius = (body.halfWidth ** 2 + rise * rise) / (2 * rise);
  const cy = crown - radius;
  const edge = cy + Math.sqrt(radius * radius - halfWidth * halfWidth);
  return bodySection({ ...body, halfWidth, crown, bottom, edge, fillet });
}

function lerp(a: Pt[], b: Pt[], t: number): Pt[] {
  return a.map(([x, y], i): Pt => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t]);
}

/** Halftone: square dots shrinking from full (top) to nothing (bottom). */
function halftone(halfWidth: number, z: number): BufferGeometry {
  const pitch = F.GRADIENT_DOT_PITCH_M;
  const rows = Math.round((F.GRADIENT_TOP_M - F.GRADIENT_BOTTOM_M) / pitch);
  const cols = Math.round((2 * halfWidth) / pitch);
  const px = (2 * halfWidth) / cols;
  const pos: number[] = [];
  const index: number[] = [];
  for (let r = 0; r < rows; r++) {
    const size = pitch * Math.sqrt(1 - (r + 0.5) / rows);
    const y = F.GRADIENT_TOP_M - (r + 0.5) * pitch;
    for (let c = 0; c < cols; c++) {
      const x = -halfWidth + (c + 0.5) * px;
      const h = size / 2;
      const i = pos.length / 3;
      pos.push(x - h, y - h, z, x + h, y - h, z, x + h, y + h, z, x - h, y + h, z);
      index.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The front from the end of the flat car side (zStart) to the face at zFace. */
export function addFront(parts: Parts, body: BodySection, zStart: number, zFace: number): void {
  const hw = F.FRONT_FACE_WIDTH_M / 2;
  const face = innerSection(hw, E235_SECTION.crown, E235_SECTION.bottom, F.FRONT_TOP_CORNER_M);
  const rings: Ring[] = [];
  for (let i = 0; i <= CORNER_STEPS; i++) {
    const phi = ((Math.PI / 2) * i) / CORNER_STEPS;
    rings.push({ pts: lerp(body.closed, face.closed, 1 - Math.cos(phi)), z: zStart + (zFace - zStart) * Math.sin(phi) });
  }
  parts.add('green', loft(rings), 'green');
  parts.add('green', cap(face.closed, zFace, 1), 'green');

  // Black band, inset by the green border; windscreen, LED, lamps on it.
  const bw = hw - F.FRONT_BORDER_SIDE_M;
  const band = innerSection(bw, E235_SECTION.crown - F.FRONT_BORDER_TOP_M, F.BLACK_BAND_BOTTOM_M, F.FRONT_TOP_CORNER_M - F.FRONT_BORDER_SIDE_M);
  parts.add('black', cap(band.closed, zFace + LAYER_M, 1), 'black');
  const ws = roundedRect(0, (F.WINDSCREEN_BOTTOM_M + F.WINDSCREEN_TOP_M) / 2, 2 * (bw - 0.04), F.WINDSCREEN_TOP_M - F.WINDSCREEN_BOTTOM_M, 0.05);
  parts.add('glass', cap(ws, zFace + 2 * LAYER_M, 1), 'glass');
  const led = roundedRect(0, (F.FRONT_LED_BOTTOM_M + F.FRONT_LED_TOP_M) / 2, F.FRONT_LED_WIDTH_M, F.FRONT_LED_TOP_M - F.FRONT_LED_BOTTOM_M, 0.015);
  parts.add('led', cap(led, zFace + 2 * LAYER_M, 1), 'led');
  const ledBand = roundedRect(0, (F.FRONT_LED_BOTTOM_M + F.FRONT_LED_TOP_M) / 2, 0.82 * F.FRONT_LED_WIDTH_M, 0.5 * (F.FRONT_LED_TOP_M - F.FRONT_LED_BOTTOM_M), 0);
  parts.add('ledBand', cap(ledBand, zFace + 3 * LAYER_M, 1), 'ledBand');
  for (const sx of [-1, 1]) {
    const lamp = roundedRect(sx * F.LAMP_OFFSET_M, F.LAMP_CENTRE_M, F.LAMP_WIDTH_M, F.LAMP_HEIGHT_M, 0.02);
    parts.add('lamp', cap(lamp, zFace + 3 * LAYER_M, 1), 'lamp');
    const inner = sx * 0.25;
    const outer = sx * (0.25 + WIPER_LENGTH_M);
    parts.add('black', beam([inner, F.WINDSCREEN_BOTTOM_M + 0.04, zFace + 0.02], [outer, F.WINDSCREEN_BOTTOM_M + 0.12, zFace + 0.02], 0.02, 0.02), 'black');
  }
  parts.add('black', halftone(bw, zFace + LAYER_M), 'black');

  // Lip at the lower edge of the mask, black strip below it.
  const lip: Pt[] = [
    [0, F.SKIRT_TOP_M],
    [F.CHIN_DEPTH_M, F.SKIRT_TOP_M],
    [F.CHIN_DEPTH_M, F.CHIN_BOTTOM_M],
    [0, F.CHIN_TOP_M],
  ];
  for (const g of prism(lip, -(hw - 0.02), hw - 0.02)) {
    g.rotateY(-Math.PI / 2);
    g.translate(0, 0, zFace);
    parts.add('green', g, 'green');
  }
  const strip = roundedRect(0, (E235_SECTION.bottom + F.SKIRT_TOP_M) / 2, 2 * hw, F.SKIRT_TOP_M - E235_SECTION.bottom, 0);
  parts.add('black', cap(strip, zFace + LAYER_M, 1), 'black');

  // Skirt: recessed plate down to the bumper, bumper, coupler.
  const sb = F.SKIRT_BOTTOM_WIDTH_M / 2;
  const plate: Pt[] = [
    [-sb, F.SKIRT_BOTTOM_M],
    [sb, F.SKIRT_BOTTOM_M],
    [hw, E235_SECTION.bottom],
    [-hw, E235_SECTION.bottom],
  ];
  parts.add('black', prism(plate, zFace - SKIRT_BACK_M, zFace - SKIRT_BACK_M + 0.08), 'black');
  const bumperTop = F.SKIRT_BOTTOM_M + 0.27;
  const bt = sb + ((hw - sb) * (bumperTop - F.SKIRT_BOTTOM_M)) / (E235_SECTION.bottom - F.SKIRT_BOTTOM_M);
  const bumper: Pt[] = [
    [-sb, F.SKIRT_BOTTOM_M],
    [sb, F.SKIRT_BOTTOM_M],
    [bt, bumperTop],
    [-bt, bumperTop],
  ];
  parts.add('underfloor', prism(bumper, zFace - SKIRT_BACK_M, zFace + 0.03), 'underfloor');
  const y = F.COUPLER_HEIGHT_M;
  parts.add('bogie', boxFromTo(-0.08, y - 0.08, zFace - SKIRT_BACK_M, 0.08, y + 0.08, zFace - 0.05), 'bogie');
  parts.add('bogie', boxFromTo(-0.16, y - 0.13, zFace - 0.08, 0.16, y + 0.13, zFace + 0.06), 'bogie');
}
