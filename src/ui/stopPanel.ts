/** Next stop, distance to it, and the result of the last stop (HTML overlay). */
import type { StopTracker } from '../sim/stopTracker.ts';
import type { StationData } from '../world/routeData.ts';
import { formatStopError, formatToStop } from './format.ts';

type Station = Pick<StationData, 'id' | 'nameJa' | 'nameEn'>;

function line(parent: HTMLElement, className: string): HTMLElement {
  const el = document.createElement('div');
  el.className = className;
  parent.appendChild(el);
  return el;
}

function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

/** `stations[i]` belongs to `tracker.stops[i]`. Returns an update function. */
export function createStopPanel(
  root: HTMLElement,
  stations: readonly Station[],
): (tracker: StopTracker, s: number) => void {
  const box = line(root, 'stop-panel');
  const label = line(box, 'stop-label');
  const name = line(box, 'stop-name');
  const dist = line(box, 'stop-dist');
  const note = line(box, 'stop-note');
  const nameOf = (st: Station) => `${st.nameJa} ${st.nameEn} · ${st.id}`;

  return (tracker, s) => {
    const i = tracker.index;
    const station = stations[i];
    const stopS = tracker.stops[i];
    if (!station || stopS === undefined) {
      setText(label, 'Ende der Teststrecke');
      setText(name, stations.length ? nameOf(stations[stations.length - 1]!) : '');
      setText(dist, '');
    } else if (tracker.served) {
      setText(label, 'Halt');
      setText(name, nameOf(station));
      setText(dist, formatStopError(s - stopS));
    } else {
      setText(label, 'Nächster Halt');
      setText(name, nameOf(station));
      setText(dist, formatToStop(stopS - s));
    }
    const missed = stations[tracker.missed];
    setText(note, missed ? `${missed.nameEn} überfahren` : '');
    box.dataset.state = tracker.served ? 'served' : 'running';
  };
}
