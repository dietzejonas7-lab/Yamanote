/**
 * One-handle master controller as a touch lever (HTML overlay). Like the
 * E235 one-handle: pushed away (up) = brake, pulled back (down) = power.
 * Dragging moves the handle relative to where it was, notch by notch.
 */
import { clampNotch, EB_NOTCH, MAX_POWER_NOTCH, notchLabel, type Notch } from '../sim/train.ts';

export interface MasterController {
  /** Shows a notch set elsewhere (autopilot, restart) without reporting it. */
  show(notch: Notch): void;
}

type NotchKind = 'eb' | 'brake' | 'neutral' | 'power';

function kindOf(n: Notch): NotchKind {
  if (n === EB_NOTCH) return 'eb';
  return n < 0 ? 'brake' : n === 0 ? 'neutral' : 'power';
}

/** `onInput` is called with every notch the player moves the lever to. */
export function createMasterController(root: HTMLElement, onInput: (n: Notch) => void): MasterController {
  const el = document.createElement('div');
  el.className = 'mc';
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-label', 'Fahrschalter');
  el.setAttribute('aria-valuemin', String(EB_NOTCH));
  el.setAttribute('aria-valuemax', String(MAX_POWER_NOTCH));
  el.style.setProperty('--mc-count', String(MAX_POWER_NOTCH - EB_NOTCH + 1));

  const readout = document.createElement('div');
  readout.className = 'mc-readout';
  const body = document.createElement('div');
  body.className = 'mc-body';
  const scale = document.createElement('div');
  scale.className = 'mc-scale';
  for (let n = EB_NOTCH; n <= MAX_POWER_NOTCH; n++) {
    const label = document.createElement('span');
    label.dataset.kind = kindOf(n);
    label.textContent = notchLabel(n);
    scale.appendChild(label);
  }
  const slot = document.createElement('div');
  slot.className = 'mc-slot';
  const handle = document.createElement('div');
  handle.className = 'mc-handle';
  slot.appendChild(handle);
  body.append(scale, slot);
  el.append(readout, body);
  root.appendChild(el);

  let current: Notch = 0;
  const render = () => {
    el.style.setProperty('--mc-index', String(current - EB_NOTCH));
    el.dataset.kind = kindOf(current);
    readout.textContent = notchLabel(current);
    el.setAttribute('aria-valuenow', String(current));
    el.setAttribute('aria-valuetext', notchLabel(current));
  };
  const input = (n: Notch) => {
    const c = clampNotch(n);
    if (c === current) return;
    current = c;
    render();
    navigator.vibrate?.(8);
    onInput(c);
  };

  let drag: { id: number; y0: number; n0: Notch; step: number } | null = null;
  el.addEventListener('pointerdown', (e) => {
    // One notch on screen (the CSS step depends on the screen height).
    const step = scale.firstElementChild?.getBoundingClientRect().height || 20;
    drag = { id: e.pointerId, y0: e.clientY, n0: current, step };
    el.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    input(drag.n0 + Math.round((e.clientY - drag.y0) / drag.step));
  });
  const end = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  // Keyboard for desktop testing: ↑ towards brake, ↓ towards power.
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') input(current - 1);
    else if (e.key === 'ArrowDown') input(current + 1);
    else return;
    e.preventDefault();
  });

  render();
  return {
    show(n) {
      const c = clampNotch(n);
      if (c === current) return;
      current = c;
      render();
    },
  };
}
