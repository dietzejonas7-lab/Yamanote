import './hud.css';

export interface DebugInfo {
  fps: number;
  pixelRatio: number;
  bufferWidth: number;
  bufferHeight: number;
  s: number;
  accelKmhS: number;
  /** Of the last rendered frame. */
  drawCalls: number;
  triangles: number;
}

/** Debug overlay (HTML, not WebGL). Updated a few times per second only. */
export function createDebugHud(root: HTMLElement): (info: DebugInfo) => void {
  const box = document.createElement('div');
  box.className = 'hud-debug';
  root.appendChild(box);
  return (info) => {
    box.textContent =
      `${info.fps.toFixed(0)} fps · DPR ${info.pixelRatio.toFixed(2)} · ` +
      `${info.bufferWidth}×${info.bufferHeight}\n` +
      `${info.drawCalls} draw calls · ${(info.triangles / 1000).toFixed(0)}k tris\n` +
      `s = ${info.s.toFixed(1)} m · ${signed(info.accelKmhS)} km/h/s`;
  };
}

function signed(x: number): string {
  const r = Math.abs(x) < 0.05 ? 0 : x;
  return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r).toFixed(1);
}

/** Counts rendered frames and reports frames per second over a sliding window. */
export function createFpsMeter(windowSeconds = 0.5) {
  let frames = 0;
  let elapsed = 0;
  let fps = 0;
  let first = true;
  return {
    /** Returns true when a new fps value is available (and on the very first frame). */
    tick(frameSeconds: number): boolean {
      if (first) {
        first = false;
        return true;
      }
      frames++;
      elapsed += frameSeconds;
      if (elapsed < windowSeconds) return false;
      fps = frames / elapsed;
      frames = 0;
      elapsed = 0;
      return true;
    },
    get fps() {
      return fps;
    },
  };
}
