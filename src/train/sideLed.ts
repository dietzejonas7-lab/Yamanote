/**
 * Side destination displays of the cab cars: one LED matrix texture shared by
 * the `side_display_l` / `side_display_r` nodes of both LOD levels of both
 * cab cars (tools/model/sideDetails.ts). Redraws only when the page changes.
 */
import { CanvasTexture, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, SRGBColorSpace } from 'three';
import { LINE_GREEN } from '../sim/e235Body.ts';
import { SIDE_DISPLAY_NODES } from '../sim/e235Side.ts';
import { SIDE_LED_COLS, SIDE_LED_ROWS, SIDE_PAGES } from '../sim/e235Led.ts';
import { JA_FONT, TEXT, createLedMatrix } from './ledMatrix.ts';


/** Width of the green line-name field in LEDs. PLACEHOLDER(e235-side-led). */
const LINE_FIELD = Math.round(SIDE_LED_COLS * 0.34);

function drawSide(ctx: CanvasRenderingContext2D, page: number): void {
  const p = SIDE_PAGES[page]!;
  const [W, H] = [SIDE_LED_COLS, SIDE_LED_ROWS];
  ctx.fillStyle = `#${LINE_GREEN.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, LINE_FIELD, H);
  ctx.fillStyle = TEXT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ja = page === 0;
  const font = (px: number): string => `bold ${px}px ${ja ? JA_FONT : 'sans-serif'}`;
  if (ja) {
    ctx.font = font(Math.round(H * 0.5));
    ctx.fillText(p.line, LINE_FIELD / 2, H / 2, LINE_FIELD - 3);
  } else {
    // "Yamanote Line" on two lines in the narrow field.
    ctx.font = font(Math.round(H * 0.34));
    p.line.split(' ').forEach((word, i) => ctx.fillText(word, LINE_FIELD / 2, H * (0.3 + 0.42 * i), LINE_FIELD - 3));
  }
  ctx.font = font(ja ? Math.round(H * 0.5) : Math.round(H * 0.34));
  ctx.fillText(p.direction, (LINE_FIELD + W) / 2, H / 2, W - LINE_FIELD - 4);
}

export interface SideDisplays {
  readonly canvas: HTMLCanvasElement;
  show(page: number): void;
}

/** `levels`: every LOD level of every cab car. */
export function createSideDisplays(levels: readonly Object3D[]): SideDisplays {
  const matrix = createLedMatrix(SIDE_LED_COLS, SIDE_LED_ROWS);
  const texture = new CanvasTexture(matrix.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
  let geometry: PlaneGeometry | null = null;
  for (const level of levels) {
    for (const name of Object.values(SIDE_DISPLAY_NODES)) {
      const anchor = level.getObjectByName(name);
      if (!anchor) continue;
      geometry ??= new PlaneGeometry(anchor.userData.width as number, anchor.userData.height as number);
      const mesh = new Mesh(geometry, material);
      mesh.name = 'sideLed';
      anchor.add(mesh);
    }
  }
  let shown = -1;
  return {
    canvas: matrix.canvas,
    show(page) {
      if (page === shown) return;
      shown = page;
      matrix.paint((ctx) => drawSide(ctx, page));
      texture.needsUpdate = true;
    },
  };
}
