# Fortschritt

Sitzungsstart: diese Datei zuerst lesen. Sitzungsende: aktualisieren.

## Stand

Phase 1, Schritt 4 (Gleis im Spiel + Hoch-/Querformat) fertig – siehe `docs/PHASE1.md`.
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

- Gleis: `npm run build-world` → `data/processed/route-tokyo-akihabara.json` (96 KB, Format
  `src/world/routeData.ts`). Innenring aus Relation 1972960 (41 Ways, eine durchgehende Kette),
  Catmull-Rom durch alle OSM-Knoten + Gauß-Glättung σ = 10 m (OSM-Knoten im Mittel 6 cm, max. 37 cm
  von der Mittellinie), 1-m-Abtastung, 4962,9 m. Halte: Yūrakuchō 718 · **Tokyo 1505** · **Kanda 2740**
  · **Akihabara 3498** · Okachimachi 4463. Way-Abschnitte mit `layer`, `bridge`, `maxspeed`, `track_ref`.
  18 Bahnsteige (7 direkt an unserem Gleis) mit Umriss, s-Bereich, Seite, Kantenabstand.
- Prüfung: Gleisnummern 4/3/2 ✓, Bahnsteig links ✓, Gleisreihenfolge an allen drei Bahnhöfen ✓
  (Querschnitte), `maxspeed=90` ✓ – siehe `docs/OPEN_QUESTIONS.md` → Geklärt.
- Debug-Draufsicht: `npm run topview` → `shots/topview-overview.png` und `shots/topview-JY0x.png`.
- Gleis im Spiel: `src/world/trackPath.ts` (Position/Richtung bei s), `sweep.ts` (Querschnitt entlang
  des Gleises), `trackChunk.ts` + `chunkManager.ts` (250-m-Abschnitte, 300 m hinter / 1300 m vor der
  Kamera, max. 1 Neubau pro Frame), Schienen + instanzierte Schwellen + Platzhalter-Viaduktplatte,
  Straßenniveau 8 m tiefer (PLACEHOLDER). Testfahrt mit 36 km/h Tokyo → Akihabara, dann zurück.
- Hoch-/Querformat (Wunsch des Nutzers): Einstellungen ⚙ oben rechts, Schalter Hochformat/Querformat
  (localStorage), Orientation-Lock im Vollbild; Kamera-Bildwinkel nach Seitenverhältnis
  (`src/render/cameraFov.ts`); Manifest `orientation: any`. `npm run shot -- --landscape <s>`.

## Als Nächstes

- Phase 1, Schritt 5: Fahrphysik (`src/sim/e235.ts`, `src/sim/train.ts`) mit Tests.

## Offene Probleme

- **Overpass**: `overpass-api.de` sperrt die Cloud-IP dauerhaft. Abruf über `maps.mail.ru`
  (Entscheidung des Nutzers); kumi.systems und private.coffee hatten am 13.12.2026 Serverfehler.
- OSM-Bahnsteige sind ungenau (Länge, Kantenabstand), OSM-Haltepunkte liegen in Bahnsteigmitte →
  `platform-length`, `platform-edge-offset`, `stop-marker-11` in `docs/OPEN_QUESTIONS.md`.
