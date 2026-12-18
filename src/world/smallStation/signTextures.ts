/**
 * Small station kit: faces of the platform signs, drawn here in the style of
 * the user's mod pictures (own layout, no logos): station name board,
 * platform number, exit sign, emergency stop sign and the station clock.
 */
import type { CanvasTexture } from 'three';
import type { StationName } from '../routeData.ts';
import { canvasTexture } from './boards.ts';

const GREEN = '#1e8f3c';

function text(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, colour: string, align: CanvasTextAlign = 'center') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(t, x, y);
}

/** 駅名標: name in kana, kanji and romaji over a green band with the station number. */
export function nameBoardTexture(st: StationName & { id: string }): CanvasTexture {
  return canvasTexture(768, 240, (ctx) => {
    ctx.fillStyle = '#f6f6f2';
    ctx.fillRect(0, 0, 768, 240);
    text(ctx, st.nameKana, 384, 30, '500 28px sans-serif', '#333333');
    text(ctx, st.nameJa, 384, 96, '700 84px sans-serif', '#111111');
    text(ctx, st.nameEn, 384, 160, '600 32px sans-serif', '#222222');
    ctx.fillStyle = GREEN;
    ctx.fillRect(0, 192, 768, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(18, 198, 86, 36);
    text(ctx, st.id, 61, 217, '700 26px sans-serif', GREEN);
  });
}

export function numberBoardTexture(n: string): CanvasTexture {
  return canvasTexture(128, 160, (ctx) => {
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = '#f7f7f4';
    ctx.fillRect(6, 6, 116, 148);
    text(ctx, n, 64, 84, '700 118px sans-serif', '#111111');
  });
}

/** Yellow 出口 sign over the stair: stairs and ticket gates, exit, station square. */
export function exitBoardTexture(): CanvasTexture {
  return canvasTexture(1008, 240, (ctx) => {
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(0, 0, 1008, 240);
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(8, 8, 560, 224);
    ctx.fillStyle = '#efe9d6';
    ctx.fillRect(568, 8, 432, 224);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(330, 30, 4, 180);
    for (const [y, ja, en] of [[78, '階段', 'Stairs'], [168, '改札口', 'Ticket Gates']] as const) {
      text(ctx, '↑', 52, y, '700 70px sans-serif', '#1b1b1b');
      text(ctx, ja, 104, y - 12, '700 42px sans-serif', '#1b1b1b', 'left');
      text(ctx, en, 104, y + 26, '500 22px sans-serif', '#1b1b1b', 'left');
    }
    // Own stair pictogram beside 階段.
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(232, 96);
    for (let i = 0; i < 4; i++) {
      ctx.lineTo(232 + i * 16, 96 - i * 14);
      ctx.lineTo(248 + i * 16, 96 - i * 14);
    }
    ctx.stroke();
    text(ctx, '出口', 450, 100, '700 96px sans-serif', '#1b1b1b');
    text(ctx, 'Exit', 450, 184, '700 40px sans-serif', '#1b1b1b');
    text(ctx, '駅前広場', 784, 96, '700 52px sans-serif', '#1b1b1b');
    text(ctx, 'Station Square', 784, 160, '500 30px sans-serif', '#6b6b6b');
  });
}

export function emergencySignTexture(): CanvasTexture {
  return canvasTexture(128, 224, (ctx) => {
    ctx.fillStyle = '#f7f7f4';
    ctx.fillRect(0, 0, 128, 224);
    ctx.fillStyle = '#d7191c';
    ctx.fillRect(0, 0, 128, 46);
    text(ctx, 'STOP', 64, 24, '800 32px sans-serif', '#ffffff');
    text(ctx, '非常停止', 64, 78, '700 26px sans-serif', '#d7191c');
    text(ctx, 'ボタン', 64, 110, '700 26px sans-serif', '#d7191c');
    text(ctx, 'Emergency', 64, 142, '500 15px sans-serif', '#333333');
    text(ctx, 'Stop Button', 64, 160, '500 15px sans-serif', '#333333');
    text(ctx, '↓', 64, 198, '700 34px sans-serif', '#333333');
  });
}

/** Square station clock with a yellow face; draws the time given into its canvas. */
export function drawClock(ctx: CanvasRenderingContext2D, date: Date) {
  const n = 256;
  const c = n / 2;
  ctx.fillStyle = '#18191a';
  ctx.fillRect(0, 0, n, n);
  ctx.fillStyle = '#d9e64a';
  ctx.beginPath();
  ctx.roundRect(14, 14, n - 28, n - 28, 22);
  ctx.fill();
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    text(ctx, String(h), c + Math.sin(a) * 88, c - Math.cos(a) * 88, '700 30px sans-serif', '#18191a');
  }
  const hand = (turn: number, length: number, width: number) => {
    const a = turn * Math.PI * 2;
    ctx.strokeStyle = '#18191a';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + Math.sin(a) * length, c - Math.cos(a) * length);
    ctx.stroke();
  };
  const minutes = date.getHours() * 60 + date.getMinutes();
  hand((minutes % 720) / 720, 52, 10);
  hand(date.getMinutes() / 60, 80, 6);
  ctx.fillStyle = '#18191a';
  ctx.beginPath();
  ctx.arc(c, c, 8, 0, Math.PI * 2);
  ctx.fill();
}

export function clockTexture(date: Date): { texture: CanvasTexture; redraw: (d: Date) => void } {
  let draw: CanvasRenderingContext2D | undefined;
  const texture = canvasTexture(256, 256, (ctx) => {
    draw = ctx;
    drawClock(ctx, date);
  });
  return {
    texture,
    redraw: (d) => {
      drawClock(draw!, d);
      texture.needsUpdate = true;
    },
  };
}
