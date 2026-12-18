/**
 * Driver HUD: master controller, speedometer, next stop, autopilot, wiper
 * and view buttons (cab, outside, free camera).
 * Portrait and landscape layouts live in driverHud.css.
 */
import './driverHud.css';
import type { DriveSession } from '../sim/drive.ts';
import type { Notch } from '../sim/train.ts';
import type { StationData } from '../world/routeData.ts';
import { createMasterController } from './masterController.ts';
import { createSpeedometer } from './speedometer.ts';
import { createStopPanel } from './stopPanel.ts';

/** Cab view, outside view (orbit round the train) or free camera. */
export type ViewMode = 'cab' | 'outside' | 'free';

export interface DriverHudActions {
  lever(notch: Notch): void;
  autopilot(on: boolean): void;
  /** The moving windscreen wiper on or off. */
  wiper(on: boolean): void;
  /** Switch the view. */
  view(mode: ViewMode): void;
  /** Outside view: orbit the rear end of the train instead of the lead end. */
  rear(on: boolean): void;
}

export interface DriverHud {
  /** Call every frame; `s` is the interpolated position of the train front. */
  update(d: DriveSession, s: number): void;
}

export function createDriverHud(
  root: HTMLElement,
  stations: readonly StationData[],
  actions: DriverHudActions,
  initialView: ViewMode = 'cab',
  rearView = false,
): DriverHud {
  const box = document.createElement('div');
  box.className = 'driver-hud';
  box.dataset.view = initialView;
  root.appendChild(box);

  const updateStop = createStopPanel(box, stations);
  const gauge = document.createElement('div');
  gauge.className = 'driver-gauge';
  box.appendChild(gauge);
  const updateSpeed = createSpeedometer(gauge);
  const auto = document.createElement('button');
  auto.type = 'button';
  auto.className = 'auto-button';
  auto.textContent = 'AUTO';
  auto.setAttribute('aria-label', 'Autopilot');
  auto.setAttribute('aria-pressed', 'false');
  gauge.appendChild(auto);
  const wiper = document.createElement('button');
  wiper.type = 'button';
  wiper.className = 'auto-button';
  wiper.textContent = 'WISCHER';
  wiper.setAttribute('aria-label', 'Scheibenwischer');
  wiper.setAttribute('aria-pressed', 'false');
  gauge.appendChild(wiper);
  const view = document.createElement('button');
  view.type = 'button';
  view.className = 'auto-button';
  view.textContent = 'AUSSEN';
  view.setAttribute('aria-label', 'Außenansicht');
  view.setAttribute('aria-pressed', String(initialView === 'outside'));
  gauge.appendChild(view);
  // Only in the outside view: look at the rear end (tail lamps, flowers).
  const rear = document.createElement('button');
  rear.type = 'button';
  rear.className = 'auto-button';
  rear.textContent = 'HECK';
  rear.setAttribute('aria-label', 'Zugende ansehen');
  rear.setAttribute('aria-pressed', String(rearView));
  rear.hidden = initialView !== 'outside';
  gauge.appendChild(rear);
  const free = document.createElement('button');
  free.type = 'button';
  free.className = 'auto-button';
  free.textContent = 'FREI';
  free.setAttribute('aria-label', 'Freie Kamera');
  free.setAttribute('aria-pressed', String(initialView === 'free'));
  gauge.appendChild(free);
  const setView = (mode: ViewMode) => {
    box.dataset.view = mode;
    view.setAttribute('aria-pressed', String(mode === 'outside'));
    free.setAttribute('aria-pressed', String(mode === 'free'));
    rear.hidden = mode !== 'outside';
    actions.view(mode);
  };
  view.addEventListener('click', () => setView(box.dataset.view === 'outside' ? 'cab' : 'outside'));
  free.addEventListener('click', () => setView(box.dataset.view === 'free' ? 'cab' : 'free'));
  rear.addEventListener('click', () => {
    const on = rear.getAttribute('aria-pressed') !== 'true';
    rear.setAttribute('aria-pressed', String(on));
    actions.rear(on);
  });
  wiper.addEventListener('click', () => {
    const on = wiper.getAttribute('aria-pressed') !== 'true';
    wiper.setAttribute('aria-pressed', String(on));
    actions.wiper(on);
  });
  const lever = createMasterController(box, actions.lever);

  let autoOn = false;
  auto.addEventListener('click', () => actions.autopilot(!autoOn));

  return {
    update(d, s) {
      updateSpeed(d.train.v * 3.6);
      lever.show(d.lever);
      updateStop(d.tracker, s);
      if (autoOn !== (d.autopilot !== null)) {
        autoOn = d.autopilot !== null;
        auto.setAttribute('aria-pressed', String(autoOn));
      }
    },
  };
}
