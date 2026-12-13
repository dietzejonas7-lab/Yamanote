# Fortschritt

Sitzungsstart: diese Datei zuerst lesen. Sitzungsende: aktualisieren.

## Stand

Phase 1, Schritt 2 (Geo-Grundlagen + OSM-Abruf) fertig – siehe `docs/PHASE1.md`.
Läuft auf dem Handy: GitHub Pages aktiv, 60 fps bei DPR 2 im Vollbild (Nutzertest, Schritt 1).

## Fertig

- Projektgerüst: Vite 8 + TypeScript 7 + Three.js r187, Vitest.
- Vollbild-Start im Hochformat (Antippen → Fullscreen + Orientation-Lock), PWA-Manifest mit
  eigenen Icons (`npm run icons`), `display: fullscreen`. Kein Service Worker (absichtlich, damit
  jede neue Pages-Version sofort ankommt).
- Renderer mit `devicePixelRatio` ≤ 2, fester Zeitschritt 1/60 s mit Interpolation
  (`src/sim/fixedStep.ts`, getestet), Debug-HUD (fps, DPR, Auflösung, s).
- Platzhalter-Gleis (gerade, 1 km nach Norden) mit Test-Fahrt 36 km/h – nur Gerüst.
- GitHub-Actions-Workflow: Typecheck, Tests, Build bei PRs; bei Push auf `main` zusätzlich
  Deploy auf GitHub Pages.
- Hilfsskripte: `npm run shot -- <s…>` (Screenshots nach `shots/`, benötigt vorher `npm run build`),
  `npm run thumbs [-- <ordner>]` (Referenzfotos → `reference/**/thumbs/`, 640 px).
- `CLAUDE.md` mit dem Projektkontext.
- Repo öffentlich, GitHub Pages aktiv: https://dietzejonas7-lab.github.io/Yamanote/
- Geo: `src/geo/origin.ts` (ORIGIN 35.68 N / 139.77 E, willkürlicher fester Bezugspunkt),
  `src/geo/enu.ts` (exakte WGS84→ECEF→ENU-Projektion + Umkehrung, getestet), `src/geo/project.ts`.
- OSM-Abruf: `npm run fetch-osm` → `data/raw/osm-tokyo-akihabara.json` (1,6 MB, Stand 13.12.2026,
  committet), Zusammenfassung mit `npm run osm:summary`. Enthält 547 Gleis-Ways; Yamanote-Gleise mit
  `railway:track_ref` wie „4 山手線 : 内回り“; Relation 1972960 „JR Yamanote Line (Inner)“
  (41 Ways im Korridor), Keihin-Tōhoku-Relationen mit Mitgliedern, alle anderen Linien nur mit Tags.

## Als Nächstes

- Phase 1, Schritt 3: `tools/build-world.ts` – Innenring-Gleis aus Relation 1972960 + `railway:track_ref`
  zu einer Polylinie verbinden, auf 1 m abtasten, s; Bahnsteige/Halte zuordnen; Debug-Draufsicht.

## Offene Probleme

- **Overpass**: `overpass-api.de` sperrt die Cloud-IP dauerhaft. Abruf über `maps.mail.ru`
  (Entscheidung des Nutzers); kumi.systems und private.coffee hatten am 13.12.2026 Serverfehler.
- Die Datei enthält auch U-Bahn-Bahnsteige (railway=platform ohne Gleisfilter); die Auswahl
  passiert erst in `build-world`.
