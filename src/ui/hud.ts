import './hud.css';

export interface DebugInfo {
  fps: number;
  pixelRatio: number;
  bufferWidth: number;
  bufferHeight: number;
  s: number;
  speedKmh: number;
  /** e.g. "Kanda (JY02) in 1234 m" */
  nextStop?: string;
}

/** Debug overlay (HTML, not WebGL). Updated a few times per second only. */
export function createDebugHud(root: HTMLElement): (info: DebugInfo) => void {
  const box = document.createElement('div');
  box.className = 'hud-debug';
  root.appendChild(box);
  return (info) => {
    box.textContent =
      `Testfahrt (noch ohne Fahrphysik)\n` +
      `${info.fps.toFixed(0)} fps · DPR ${info.pixelRatio.toFixed(2)}\n` +
      `${info.bufferWidth}×${info.bufferHeight} px\n` +
      `s = ${info.s.toFixed(1)} m · ${info.speedKmh.toFixed(0)} km/h` +
      (info.nextStop ? `\nnächster Halt: ${info.nextStop}` : '');
  };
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
