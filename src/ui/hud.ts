import './hud.css';

export interface DebugInfo {
  fps: number;
  pixelRatio: number;
  bufferWidth: number;
  bufferHeight: number;
  s: number;
  speedKmh: number;
}

/** Debug overlay (HTML, not WebGL). Updated a few times per second only. */
export function createDebugHud(root: HTMLElement): (info: DebugInfo) => void {
  const box = document.createElement('div');
  box.className = 'hud-debug';
  root.appendChild(box);
  return (info) => {
    box.textContent =
      `Gerüst-Test\n` +
      `${info.fps.toFixed(0)} fps · DPR ${info.pixelRatio.toFixed(2)}\n` +
      `${info.bufferWidth}×${info.bufferHeight} px\n` +
      `s = ${info.s.toFixed(1)} m · ${info.speedKmh.toFixed(0)} km/h`;
  };
}

/** Counts rendered frames and reports frames per second over a sliding window. */
export function createFpsMeter(windowSeconds = 0.5) {
  let frames = 0;
  let elapsed = 0;
  let fps = 0;
  return {
    /** Returns true when a new fps value is available. */
    tick(frameSeconds: number): boolean {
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
