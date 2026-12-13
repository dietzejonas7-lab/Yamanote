# Yamanote Sim

Führerstand-Simulator der JR Yamanote-Linie (Innenring, Tokyo → Kanda → Akihabara) als PWA für
Android, im Hoch- und Querformat. Privates, inoffizielles Fanprojekt. Projektregeln und Kontext:
[`CLAUDE.md`](CLAUDE.md), Stand: [`docs/PROGRESS.md`](docs/PROGRESS.md).

Spielbar unter https://dietzejonas7-lab.github.io/Yamanote/ (wird bei jedem Push auf `main` neu gebaut).

```sh
npm ci
npm run typecheck && npm test && npm run build
npm run shot              # Screenshots an allen Halten, Anfahrten und Streckenmitten nach shots/
npm run shot -- --both    # dasselbe im Hoch- und Querformat
npm run shot -- 2000      # Screenshot an Position s = 2000 m
```

URL-Parameter zum Testen: `?s=<Meter>` Startposition, `?auto` mit Autopilot starten.

## Daten & Lizenzen

- Streckendaten: © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/) –
  Rohdaten in `data/raw/`, daraus abgeleitete Daten in `data/processed/` (ebenfalls ODbL).
- Zugdaten: Wikipedia (ja) „JR東日本E235系電車“ (technische Angaben).
- three.js: MIT-Lizenz; der Build legt `third-party-licenses.txt` neben `index.html`.
- Im Spiel: ⚙ → „Credits & Lizenzen“.
