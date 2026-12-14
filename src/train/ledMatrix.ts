/**
 * A full-colour LED matrix as a canvas texture: the content is drawn at one
 * canvas pixel per LED, cut hard to on/off per LED, then shown as separate
 * dots with a soft glow around the lit ones.
 */
import { DESTINATION_PAGES, LED_COLS, LED_ROWS, type LedContent } from '../sim/e235Led.ts';
import { FRONT_LED_BAR_M, FRONT_LED_BAR_WIDTH_M, FRONT_LED_BOTTOM_M, LED_DISPLAY_HEIGHT_M, LED_DISPLAY_WIDTH_M } from '../sim/e235Front.ts';
import { LINE_GREEN } from '../sim/e235Body.ts';
import { drawFlower } from './ledFlowers.ts';

/** Canvas pixels per LED in the texture (rendering choice). */
export const PX_PER_LED = 4;

export function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export const JA_FONT = '"Noto Sans CJK JP", "Noto Sans JP", "Hiragino Sans", sans-serif';
export const TEXT = '#f4f4f0';

/**
 * Destination page. PLACEHOLDER(e235-led-layout): white text on black, the
 * Japanese line above the English one, the green bar of photo U2 below;
 * layout of the real display not yet checked.
 */
function drawDestination(ctx: CanvasRenderingContext2D, page: number): void {
  const p = DESTINATION_PAGES[page]!;
  const mid = LED_COLS / 2;
  ctx.fillStyle = TEXT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 23px ${JA_FONT}`;
  ctx.fillText(p.ja, mid, 15, LED_COLS - 8);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(p.en, mid, 33, LED_COLS - 8);
  const ledM = LED_DISPLAY_HEIGHT_M / LED_ROWS;
  const barW = Math.round(FRONT_LED_BAR_WIDTH_M / ledM);
  const barY = Math.round((FRONT_LED_BOTTOM_M + LED_DISPLAY_HEIGHT_M - FRONT_LED_BAR_M) / ledM);
  ctx.fillStyle = `#${LINE_GREEN.toString(16).padStart(6, '0')}`;
  ctx.fillRect(Math.round(mid - barW / 2), barY - 1, Math.min(barW, Math.round(LED_DISPLAY_WIDTH_M / ledM)), 3);
}

export interface LedPainter {
  readonly canvas: HTMLCanvasElement;
  paint(content: LedContent): void;
}

/** The display between the tail lamps (LED_COLS × LED_ROWS). */
export function createLedPainter(): LedPainter {
  const m = createLedMatrix(LED_COLS, LED_ROWS);
  return {
    canvas: m.canvas,
    paint: (content) =>
      m.paint((ctx) => {
        if (content.kind === 'destination') drawDestination(ctx, content.page);
        else drawFlower(ctx, content.month, content.frame);
      }),
  };
}

export interface LedMatrix {
  readonly canvas: HTMLCanvasElement;
  /** Redraws the matrix; `draw` paints at one canvas pixel per LED. */
  paint(draw: (ctx: CanvasRenderingContext2D) => void): void;
}

export function createLedMatrix(cols: number, rows: number): LedMatrix {
  const P = PX_PER_LED;
  const [W, H] = [cols * P, rows * P];
  const small = canvas(cols, rows);
  const sctx = small.getContext('2d', { willReadFrequently: true })!;
  const out = canvas(W, H);
  const ctx = out.getContext('2d')!;
  // Mask with one rounded dot per LED, and the dim unlit dots.
  const dots = canvas(W, H);
  const unlit = canvas(W, H);
  {
    const d = dots.getContext('2d')!;
    const u = unlit.getContext('2d')!;
    d.fillStyle = '#000';
    d.fillRect(0, 0, W, H);
    d.fillStyle = '#fff';
    u.fillStyle = '#16181a';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        d.beginPath();
        d.roundRect(x * P + 0.4, y * P + 0.4, P - 0.8, P - 0.8, P * 0.3);
        d.fill();
        u.fillRect(x * P + 0.5, y * P + 0.5, P - 1, P - 1);
      }
    }
  }

  return {
    canvas: out,
    paint(draw) {
      sctx.clearRect(0, 0, cols, rows);
      draw(sctx);
      // Each LED is on or off: cut the smooth drawing at half coverage.
      const img = sctx.getImageData(0, 0, cols, rows);
      const a = img.data;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i + 3]! < 110) a[i] = a[i + 1] = a[i + 2] = 0;
        a[i + 3] = 255;
      }
      sctx.putImageData(img, 0, 0);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.filter = 'none';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, W, H);
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(dots, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(unlit, 0, 0);
      // Glow: the lit LEDs once more, blurred.
      ctx.imageSmoothingEnabled = true;
      ctx.filter = `blur(${P * 0.9}px)`;
      ctx.globalAlpha = 0.45;
      ctx.drawImage(small, 0, 0, W, H);
      ctx.filter = 'none';
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
