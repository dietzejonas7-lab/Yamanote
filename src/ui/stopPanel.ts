/** Next stop, distance to it, stop accuracy and doors (HTML overlay). */
import { atStop, rateStop, type StopTracker } from '../sim/stopTracker.ts';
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
  const doors = line(box, 'stop-doors');
  const note = line(box, 'stop-note');
  const nameOf = (st: Station) => `${st.nameJa} ${st.nameEn} · ${st.id}`;

  const doorText = (tracker: StopTracker): string => {
    switch (tracker.phase) {
      case 'arrived':
        return 'Türen öffnen …';
      case 'doorsOpen':
        return `Türen offen · ${Math.max(0, Math.ceil(tracker.timer))} s`;
      case 'doorsClosing':
        return 'Türen schließen …';
      case 'ready':
        return '戸閉 · Abfahrt frei';
      default:
        return '';
    }
  };

  return (tracker, s) => {
    const station = stations[tracker.index];
    const stopS = tracker.stops[tracker.index];
    if (!station || stopS === undefined) {
      setText(label, 'Ende der Teststrecke');
      setText(name, stations.length ? nameOf(stations[stations.length - 1]!) : '');
      setText(dist, '');
    } else if (atStop(tracker)) {
      setText(label, 'Halt');
      setText(name, nameOf(station));
      const r = tracker.result?.index === tracker.index ? tracker.result : null;
      setText(dist, r ? `${formatStopError(r.error)} · ${rateStop(r.error)}` : '');
    } else {
      setText(label, 'Nächster Halt');
      setText(name, nameOf(station));
      setText(dist, formatToStop(stopS - s));
    }
    setText(doors, doorText(tracker));
    const missed = stations[tracker.missed];
    setText(note, missed ? `${missed.nameEn} überfahren` : '');
    box.dataset.state = tracker.phase;
  };
}
