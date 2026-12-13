/** Credits and licenses (HTML overlay), opened from the settings panel. */
import './credits.css';

const OSM_COPYRIGHT = 'https://www.openstreetmap.org/copyright';
const WIKI_E235 = 'https://ja.wikipedia.org/wiki/JR東日本E235系電車';

export function createCreditsPanel(root: HTMLElement, buildId: string): { open(): void } {
  const panel = document.createElement('div');
  panel.className = 'credits-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Credits und Lizenzen');
  panel.innerHTML = `
    <h2>Credits &amp; Lizenzen</h2>
    <p>Yamanote Sim ist ein privates, inoffizielles Fanprojekt und nicht mit der
      East Japan Railway Company (JR East) verbunden.</p>
    <h3>Streckendaten</h3>
    <p>© <a href="${OSM_COPYRIGHT}" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a>
      (OpenStreetMap contributors), verfügbar unter der Open Database License (ODbL) 1.0.</p>
    <h3>Zugdaten</h3>
    <p>Technische Daten des E235 nach
      <a href="${WIKI_E235}" target="_blank" rel="noopener">Wikipedia (ja) „JR東日本E235系電車“</a>.</p>
    <h3>Software</h3>
    <p>three.js – MIT-Lizenz, © three.js authors
      (<a href="${import.meta.env.BASE_URL}third-party-licenses.txt" target="_blank" rel="noopener">Lizenztext</a>).</p>
    <p class="credits-version"></p>
    <button type="button" class="credits-close">Schließen</button>`;
  panel.querySelector('.credits-version')!.textContent = `Version ${buildId}`;
  panel.querySelector('.credits-close')!.addEventListener('click', () => {
    panel.hidden = true;
  });
  root.appendChild(panel);
  return {
    open() {
      panel.hidden = false;
    },
  };
}
