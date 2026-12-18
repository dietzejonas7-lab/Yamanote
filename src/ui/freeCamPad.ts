/**
 * Free camera controls on the touch screen: a stick to walk (bottom right,
 * where the master controller sits in the cab view) and two buttons to
 * rise and sink. Look around by dragging on the picture itself.
 */
import './freeCamPad.css';
import type { FreeMove } from '../render/freeCamera.ts';

export interface FreeCamPad {
  setVisible(on: boolean): void;
}

export function createFreeCamPad(root: HTMLElement, move: FreeMove): FreeCamPad {
  const box = document.createElement('div');
  box.className = 'free-pad';
  box.hidden = true;
  root.appendChild(box);

  const climb = document.createElement('div');
  climb.className = 'free-climb';
  box.appendChild(climb);
  for (const [label, dir, name] of [
    ['▲', 1, 'Höher'],
    ['▼', -1, 'Tiefer'],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'free-climb-button';
    b.textContent = label;
    b.setAttribute('aria-label', name);
    const stop = () => {
      if (move.up === dir) move.up = 0;
    };
    b.addEventListener('pointerdown', (e) => {
      b.setPointerCapture(e.pointerId);
      move.up = dir;
    });
    b.addEventListener('pointerup', stop);
    b.addEventListener('pointercancel', stop);
    climb.appendChild(b);
  }

  const stick = document.createElement('div');
  stick.className = 'free-stick';
  stick.setAttribute('aria-label', 'Bewegen');
  const knob = document.createElement('div');
  knob.className = 'free-knob';
  stick.appendChild(knob);
  box.appendChild(stick);
  let id: number | null = null;
  const steer = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect();
    const radius = r.width / 2;
    let dx = (e.clientX - (r.left + radius)) / radius;
    let dy = (e.clientY - (r.top + radius)) / radius;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    move.right = dx;
    move.forward = -dy;
    knob.style.transform = `translate(${dx * radius * 0.6}px, ${dy * radius * 0.6}px)`;
  };
  const release = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null;
    move.forward = move.right = 0;
    knob.style.transform = '';
  };
  stick.addEventListener('pointerdown', (e) => {
    id = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    steer(e);
  });
  stick.addEventListener('pointermove', (e) => {
    if (e.pointerId === id) steer(e);
  });
  stick.addEventListener('pointerup', release);
  stick.addEventListener('pointercancel', release);

  return {
    setVisible(on) {
      box.hidden = !on;
      if (!on) {
        move.forward = move.right = move.up = 0;
        knob.style.transform = '';
      }
    },
  };
}
