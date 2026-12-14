/**
 * Driver HUD: master controller, speedometer, next stop, autopilot, wiper
 * and outside-view buttons.
 * Portrait and landscape layouts live in driverHud.css.
 */
import './driverHud.css';
import type { DriveSession } from '../sim/drive.ts';
import type { Notch } from '../sim/train.ts';
import type { StationData } from '../world/routeData.ts';
import { createMasterController } from './masterController.ts';
import { createSpeedometer } from './speedometer.ts';
import { createStopPanel } from './stopPanel.ts';

export interface DriverHudActions {
  lever(notch: Notch): void;
  autopilot(on: boolean): void;
  /** The moving windscreen wiper on or off. */
  wiper(on: boolean): void;
  /** Outside view on or off (cab view). */
  outside(on: boolean): void;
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
  outside = false,
  rearView = false,
): DriverHud {
  const box = document.createElement('div');
  box.className = 'driver-hud';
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
  view.setAttribute('aria-pressed', String(outside));
  gauge.appendChild(view);
  // Only in the outside view: look at the rear end (tail lamps, flowers).
  const rear = document.createElement('button');
  rear.type = 'button';
  rear.className = 'auto-button';
  rear.textContent = 'HECK';
  rear.setAttribute('aria-label', 'Zugende ansehen');
  rear.setAttribute('aria-pressed', String(rearView));
  rear.hidden = !outside;
  gauge.appendChild(rear);
  view.addEventListener('click', () => {
    const on = view.getAttribute('aria-pressed') !== 'true';
    view.setAttribute('aria-pressed', String(on));
    rear.hidden = !on;
    actions.outside(on);
  });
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
