/** Gear button and settings panel (HTML overlay). */
import './settings.css';
import { enterFullscreen, lockOrientation } from './screenMode.ts';
import { saveSettings, type OrientationSetting, type Settings } from './settings.ts';

const ORIENTATIONS: [OrientationSetting, string][] = [
  ['portrait', 'Hochformat'],
  ['landscape', 'Querformat'],
];
const SOUND: [boolean, string][] = [
  [true, 'An'],
  [false, 'Aus'],
];
const WINDOWS: [boolean, string][] = [
  [true, 'Durchsichtig'],
  [false, 'Dunkel'],
];

export interface SettingsActions {
  /** Puts the train back to the start. */
  restart(): void;
  /** Opens the credits and licenses. */
  credits(): void;
  /** Sound switched on or off. */
  sound(on: boolean): void;
  /** Train windows see-through or closed. */
  clearWindows(clear: boolean): void;
}

export function createSettingsPanel(root: HTMLElement, settings: Settings, actions: SettingsActions): void {
  const button = document.createElement('button');
  button.className = 'settings-button';
  button.type = 'button';
  button.setAttribute('aria-label', 'Einstellungen');
  button.textContent = '⚙';

  const panel = document.createElement('div');
  panel.className = 'settings-panel';
  panel.hidden = true;
  panel.innerHTML = `
    <h2>Einstellungen</h2>
    <div class="settings-row">
      <span>Ausrichtung</span>
      <div class="segmented settings-orientation" role="radiogroup"></div>
    </div>
    <div class="settings-row">
      <span>Ton</span>
      <div class="segmented settings-sound" role="radiogroup"></div>
    </div>
    <div class="settings-row">
      <span>Zugfenster</span>
      <div class="segmented settings-windows" role="radiogroup"></div>
    </div>
    <p class="settings-status" aria-live="polite"></p>
    <button type="button" class="settings-action settings-restart">Neu starten am ersten Bahnhof</button>
    <button type="button" class="settings-action settings-credits">Credits &amp; Lizenzen</button>
    <a class="settings-action settings-link" href="${import.meta.env.BASE_URL}viewer.html?v=${__BUILD_ID__}">Zugmodell ansehen</a>
    <button type="button" class="settings-action settings-close">Schließen</button>`;
  const group = panel.querySelector<HTMLDivElement>('.settings-orientation')!;
  const soundGroup = panel.querySelector<HTMLDivElement>('.settings-sound')!;
  const windowsGroup = panel.querySelector<HTMLDivElement>('.settings-windows')!;
  const status = panel.querySelector<HTMLParagraphElement>('.settings-status')!;

  const radio = (label: string, checked: boolean, onClick: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(checked));
    b.addEventListener('click', onClick);
    return b;
  };
  const render = () => {
    group.replaceChildren(
      ...ORIENTATIONS.map(([value, label]) => radio(label, settings.orientation === value, () => void choose(value))),
    );
    soundGroup.replaceChildren(
      ...SOUND.map(([value, label]) => radio(label, settings.sound === value, () => chooseSound(value))),
    );
    windowsGroup.replaceChildren(
      ...WINDOWS.map(([value, label]) => radio(label, settings.clearWindows === value, () => chooseWindows(value))),
    );
  };

  const chooseWindows = (clear: boolean) => {
    settings.clearWindows = clear;
    saveSettings(settings);
    actions.clearWindows(clear);
    render();
  };

  const chooseSound = (on: boolean) => {
    settings.sound = on;
    saveSettings(settings);
    actions.sound(on);
    render();
  };

  const choose = async (value: OrientationSetting) => {
    settings.orientation = value;
    saveSettings(settings);
    render();
    await enterFullscreen(); // the click is the required user gesture
    const locked = await lockOrientation(value);
    status.textContent = locked
      ? ''
      : 'Drehen wird erst im Vollbild unterstützt – sonst das Handy selbst drehen.';
  };

  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    status.textContent = '';
  });
  panel.querySelector('.settings-close')!.addEventListener('click', () => {
    panel.hidden = true;
  });
  panel.querySelector('.settings-restart')!.addEventListener('click', () => {
    actions.restart();
    panel.hidden = true;
  });
  panel.querySelector('.settings-credits')!.addEventListener('click', () => {
    actions.credits();
    panel.hidden = true;
  });

  render();
  root.append(button, panel);
}
