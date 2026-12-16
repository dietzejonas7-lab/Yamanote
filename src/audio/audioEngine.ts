/**
 * WebAudio context and master volume. Browsers start audio only after a user
 * gesture, so the context is created (or resumed) on the first tap anywhere;
 * it is suspended while the page is hidden.
 */

export interface AudioEngine {
  /** Null until the first tap. */
  readonly context: AudioContext | null;
  /** Everything plays into this node. */
  readonly output: AudioNode | null;
  setEnabled(on: boolean): void;
}

// Mixing choice: headroom for several sounds at once.
const MASTER_GAIN = 0.8;

export function createAudioEngine(enabled: boolean): AudioEngine {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let on = enabled;

  const unlock = () => {
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' });
      master = context.createGain();
      master.gain.value = on ? MASTER_GAIN : 0;
      master.connect(context.destination);
    }
    if (context.state === 'suspended' && !document.hidden) void context.resume();
  };
  window.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden) void context.suspend();
    else void context.resume();
  });

  return {
    get context() {
      return context?.state === 'running' ? context : null;
    },
    get output() {
      return master;
    },
    setEnabled(value: boolean) {
      on = value;
      if (master && context) master.gain.setTargetAtTime(on ? MASTER_GAIN : 0, context.currentTime, 0.05);
    },
  };
}
