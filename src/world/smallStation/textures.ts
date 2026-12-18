/**
 * Small station kit: procedural textures (no outside assets). Each tile
 * covers the metres given beside it; colours read off the user's mod pictures
 * by eye.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Metres covered by one tile of each texture. */
export const ASPHALT_TILE_M = 6;
export const MESH_TILE_M = 0.3;
export const TACTILE_TILE_M = 0.3;
export const COPING_TILE_M = 1;
export const ROOF_TILE_M = 0.2;
export const PLAZA_TILE_M = 0.9;

function draw(n: number, paint: (ctx: CanvasRenderingContext2D, rand: () => number) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  let seed = 11;
  paint(c.getContext('2d')!, () => ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Grey asphalt with speckle, darker patches and a few hairline cracks. */
export function asphaltTexture(): CanvasTexture {
  return draw(256, (ctx, rand) => {
    const n = 256;
    const img = ctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const k = 0.9 + 0.2 * rand();
      img.data.set([150 * k, 149 * k, 144 * k, 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = rand() < 0.5 ? '#3c3c3a' : '#8a8a86';
      ctx.beginPath();
      ctx.arc(rand() * n, rand() * n, 20 + rand() * 50, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#3a3a38';
    for (let i = 0; i < 5; i++) {
      let x = rand() * n;
      let y = rand() * n;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) ctx.lineTo((x += (rand() - 0.5) * 30), (y += (rand() - 0.5) * 30));
      ctx.stroke();
    }
  });
}

/** One diamond of chain-link wire on a transparent ground (alpha-tested). */
export function meshTexture(): CanvasTexture {
  return draw(64, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.lineTo(32, 0);
    ctx.lineTo(64, 32);
    ctx.lineTo(32, 64);
    ctx.closePath();
    ctx.stroke();
  });
}

/** Warning blocks: 5 × 5 domes on yellow, joint lines at the block edge. */
export function tactileTexture(): CanvasTexture {
  return draw(64, (ctx) => {
    ctx.fillStyle = '#dcab1e';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#b88c14';
    ctx.fillRect(0, 0, 64, 1);
    ctx.fillRect(0, 0, 1, 64);
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const x = 6.4 + i * 12.8;
        const y = 6.4 + j * 12.8;
        ctx.fillStyle = '#a57d12';
        ctx.beginPath();
        ctx.arc(x + 1, y + 1, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ecc236';
        ctx.beginPath();
        ctx.arc(x, y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

/** Edge stones: light concrete with a joint at the end of each stone. */
export function copingTexture(): CanvasTexture {
  return draw(64, (ctx, rand) => {
    for (let x = 0; x < 64; x++) {
      for (let y = 0; y < 64; y++) {
        const k = 0.93 + 0.1 * rand();
        ctx.fillStyle = `rgb(${196 * k},${193 * k},${184 * k})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#6f6c66';
    ctx.fillRect(0, 0, 2, 64);
  });
}

/** Corrugated sheet: soft light and dark ribs running down the slope. */
export function roofTexture(): CanvasTexture {
  return draw(32, (ctx) => {
    for (let x = 0; x < 32; x++) {
      const k = 0.78 + 0.22 * Math.cos((x / 32) * Math.PI * 2);
      ctx.fillStyle = `rgb(${190 * k},${193 * k},${195 * k})`;
      ctx.fillRect(x, 0, 1, 32);
    }
  });
}

/** Plaza paving: 2 × 2 light grey tiles with joints, each a little different. */
export function pavingTexture(): CanvasTexture {
  return draw(128, (ctx, rand) => {
    for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) {
      const k = 0.94 + 0.08 * rand();
      ctx.fillStyle = `rgb(${196 * k},${197 * k},${195 * k})`;
      ctx.fillRect(x!, y!, 64, 64);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = rand() < 0.5 ? 'rgba(90,90,90,0.12)' : 'rgba(255,255,255,0.15)';
        ctx.fillRect(x! + rand() * 64, y! + rand() * 64, 1.5, 1.5);
      }
    }
    ctx.fillStyle = '#8d8d8a';
    for (const v of [0, 64]) {
      ctx.fillRect(v, 0, 2, 128);
      ctx.fillRect(0, v, 128, 2);
    }
  });
}

/** Speckled grey granite (stair walls at the plaza), fine and low in contrast: boxes stretch it. */
export function graniteTexture(): CanvasTexture {
  return draw(256, (ctx, rand) => {
    ctx.fillStyle = '#a9a7a2';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const v = rand();
      ctx.fillStyle = v < 0.45 ? 'rgba(80,78,74,0.35)' : v < 0.9 ? 'rgba(220,218,212,0.4)' : 'rgba(40,38,36,0.4)';
      ctx.fillRect(rand() * 256, rand() * 256, 1, 1);
    }
  });
}
