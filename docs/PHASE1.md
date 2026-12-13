# Phase 1 – Fahrbarer Prototyp

Ziel: Tokyo (JY01) → Kanda (JY02) → Akihabara (JY03) auf dem Innenring fahren (Hoch- und Querformat), auf echter
Gleisgeometrie aus OSM, mit eigener 1D-Fahrphysik, Einhebel-Fahrschalter, HUD und Halten auf den
Zentimeter. Bahnhöfe nur als Grauboxen (Bahnsteige aus OSM), Zug noch ohne Modell.

Jeder Schritt = ein Pull Request mit Testhinweis fürs Handy.

## Schritte

1. **Projektgerüst** ✅ (PR #1)
   Vite + TypeScript + Three.js, Vollbild-Start im Hochformat, PWA-Manifest, `devicePixelRatio` ≤ 2,
   fester Zeitschritt 1/60 s, Debug-HUD (fps), Platzhalter-Gleis, GitHub-Pages-Workflow,
   Hilfsskripte `shot`, `thumbs`, `icons`, Docs.
2. **Geo-Grundlagen + OSM-Abruf** ✅ (PR #2)
   `src/geo/origin.ts` (fester WGS84-Ursprung), ENU-Projektion mit Tests.
   `tools/fetch-osm.ts`: Overpass-Abfrage für den Korridor Tokyo–Akihabara (Gleise `railway=rail`,
   Bahnsteige, Haltepositionen, Route-Relationen 山手線 inkl. 内回り) → `data/raw/osm-*.json`,
   mit kurzer Konsolen-Zusammenfassung (`npm run osm:summary`). Rohdaten committen.
3. **Gleis bestimmen + Debug-Draufsicht** ✅ (PR #3)
   `tools/build-world.ts`: Innenring-Gleis über Route-Relation und Gleisreihenfolge bestimmen
   (OSM-Falle Tōhoku-Hauptlinie beachten), zu einer Polylinie verbinden, auf 1 m neu abtasten,
   Kilometrierung s. Bahnsteige und Halte den Gleisen zuordnen. Ausgabe nach `data/processed/`.
   `tools/topview.ts`: SVG/PNG-Draufsicht aller Gleise mit markiertem Fahrgleis und Bahnsteigen
   zur Prüfung durch den Nutzer.
4. **Gleis im Spiel + Hoch-/Querformat** ✅ (PR #4)
   Gleis aus `data/processed/` laden, Chunks à 250 m entlang s, Schienen + Schwellen (Instancing),
   Kamera folgt dem Gleis (Position/Richtung aus s). Platzhalter-Gleis entfällt.
   Höhenprofil y(s) zunächst als PLACEHOLDER (Hochlage, Wert in OPEN_QUESTIONS).
   Einstellungen (⚙) mit Schalter Hochformat/Querformat; Kamera-Bildwinkel passt sich an.
4b. **Trassierung + Wagenkasten-Kamera** ✅ (PR #5, Zwischenschritt auf Wunsch des Nutzers)
   Gleis als echte Trasse aus Geraden, Übergangsbögen (Klothoiden) und Kreisbögen statt geglätteter
   OSM-Linie; ein Bogen bleibt nur, wo eine Gerade mehr als 1,5 m von OSM abweichen würde.
   Krümmungsband `shots/alignment-curvature.png`. Kamera liegt auf der Sehne zwischen den
   Drehgestellen des ersten Wagens (wie ein echter Wagenkasten).
5. **Fahrphysik** ✅ (PR #6)
   `src/sim/e235.ts` (Konstanten mit Quelle), `src/sim/train.ts` (1D-Integrator: Zugkraftkennlinie,
   Bremsstufen, Fahrwiderstand, Neigung vorbereitet), Tests. Keine Three.js-Imports.
   Bis zum Fahrschalter fuhr ein Demo-Autopilot (`src/sim/autoDriver.ts`, heute über den AUTO-Knopf)
   Tokyo → Kanda → Akihabara und hielt auf wenige cm am OSM-Haltepunkt.
6. **Fahrschalter + HUD** ✅ (PR #7)
   Einhebel-Fahrschalter als Touch-Bedienelement (EB, B7…B1, N, P1…P5 von oben nach unten,
   Ziehen wie am echten Hebel), Tacho, Stufe, Entfernung zum nächsten Halt (cm-genau unter 10 m),
   nächster Bahnhof – je ein Layout für Hoch- und Querformat. Autopilot per AUTO-Knopf,
   Neustart in den Einstellungen.
7. **Bahnhöfe als Grauboxen + Halten** ✅ (PR #9)
   Bahnsteige an unserem Gleis aus OSM als Grauboxen (Umriss aus OSM, Kante auf festen Abstand
   zur Gleismitte, PLACEHOLDER), Halteposition je Bahnhof (Zug mittig auf dem Bahnsteig, Spitze
   mind. 5 m vor dem Ende) mit Haltetafel, Haltegenauigkeit in cm mit Bewertung, Türen und
   Haltezeit vereinfacht (GAMEPLAY), Zugkraftsperre bei offenen Türen, Weiterfahrt zum nächsten Halt.
8. **Abschluss Phase 1** ✅ (dieser PR)
   `npm run shot` mit festem Satz (jeder Halt, Anfahrt 150 m davor, Streckenmitte; `--both` für
   Hoch und Quer), Debug-HUD mit Draw Calls und Dreiecken (headless: 22–30 Draw Calls,
   65–78 k Dreiecke), Credits-Bildschirm (⚙ → „Credits & Lizenzen“, mit Versionsnummer),
   OSM-Hinweis auf dem Startbildschirm, `third-party-licenses.txt` im Build, Lizenzhinweise
   im README und in `data/processed/README.md`. Automatisches Update nach jedem Deploy (PR #8).

Phase 1 ist abgeschlossen. Weiter mit `docs/PHASE2.md`.
