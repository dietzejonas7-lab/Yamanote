/**
 * Driver HUD: master controller, speedometer, next stop, autopilot and
 * wiper buttons.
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
  /** Driver's windscreen wiper on or off. */
  wiper(on: boolean): void;
}

export interface DriverHud {
  /** Call every frame; `s` is the interpolated position of the train front. */
  update(d: DriveSession, s: number): void;
}

export function createDriverHud(
  root: HTMLElement,
  stations: readonly StationData[],
  actions: DriverHudActions,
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
