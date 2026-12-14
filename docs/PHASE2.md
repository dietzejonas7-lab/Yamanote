# Phase 2 – Zug 1:1 (Entwurf)

Ziel: Führerstand, Außenmodell mit LOD, Außenkamera, LED-Anzeigen inkl. Monatsblumen –
nach echten Maßen und Referenzfotos (`reference/e235/`). Führerstand zuerst.

Jeder Schritt = ein Pull Request mit Testhinweis fürs Handy. Reihenfolge und Zuschnitt werden
mit dem Nutzer abgestimmt, sobald Referenzmaterial vorliegt.

## Voraussetzung: Referenzmaterial

Der Ordner `reference/e235/` ist noch leer. Gebraucht werden (eigene Fotos oder selbst
aufgenommene Videostandbilder, keine fremden Bilder ins Repo):

- Führerstand: Pult von vorn und schräg, Fahrschalter (Stufen, Beschriftung), Tacho und
  Monitore, Frontscheibe mit Rahmen, Scheibenwischer, Sonnenblende, Fahrersitz (Augenhöhe).
- Außen: Front gerade und schräg, Seitenansicht eines ganzen Wagens (Türen, Fenster,
  Drehgestelle), Dach mit Stromabnehmer.
- LED-Anzeigen vorn/hinten: Nahaufnahme (Pixel zählen), Ablauf der Texte, Monatsblumen.

Vorher mit `npm run thumbs` verkleinern; nur die Verkleinerungen ansehen.

## Schritte (Entwurf)

1. **Maße + Referenzen sichten** ✅ (Textquellen; Fotos des Nutzers fehlen noch)
   Maßliste Führerstand und Wagenkasten aus Quellen (`docs/E235_DIMENSIONS.md`): Wagenkasten,
   Türen (teils abgeleitet), Dach, Drehgestell-Bauart, Front, Führerstandshöhen (1 410 mm, 50°),
   Haltegenauigkeit ±350 mm. Freie Commons-Fotos nur angesehen, nicht im Repo.
   Weiter offen: `cab-eye-position`, `bogie-spacing`, `check-e235-notches`, `check-e235-doors`,
   `led-matrix-res` (`docs/OPEN_QUESTIONS.md`).
2. **Modell-Pipeline** ✅
   `npm run model` (`tools/build-model.ts`) baut die Modelle aus `tools/model/` und schreibt
   `public/models/*.glb` – in Node mit `GLTFExporter` aus three (keine neue Abhängigkeit, kleiner
   `FileReader`-Ersatz in `tools/lib/glb.ts`), byte-genau reproduzierbar; ein Test meldet veraltete
   `.glb`. Das Spiel lädt mit `src/train/trainModel.ts` (GLTFLoader). Modellansicht `viewer.html`
   (⚙ → „Zugmodell ansehen“) mit Gleis und Bahnsteig zum Vergleich, Screenshots mit
   `npm run shot:model`. Erstes Modell war ein Platzhalter-Mittelwagen (Hüllquader), in
   Schritt 5a ersetzt.
3. **Führerstand: Grundgeometrie** ✅ (Grundform; Sonnenblende vorerst nicht)
   Pult, Frontscheibe, Rahmen, Sonnenblende, Seitenfenster; Augenposition nach Fotos.
   Im Hoch- und Querformat immer im Bild (nur der Bildausschnitt unterscheidet sich).
   Umgesetzt nach Entscheidung des Nutzers (14.12.2026): Raum, Pult, Sitz und Schränke nach dem
   TF3-Mod, Instrumente nach echten Daten. Eigenes Modell `public/models/e235-cab.glb`
   (`tools/model/cab*.ts`, Maße `src/sim/e235Cab.ts`), fährt im Spiel mit der Lage des
   Wagenkastens mit (`src/train/cab.ts`); Bildschirme vorerst dunkle Flächen.
4. **Führerstand: Bedienelemente + Anzeigen** ✅
   3D-Einhebel-Fahrschalter synchron zum Touch-Hebel ✅ (Knoten `masterHandle` in
   `e235-cab.glb`, `src/train/cab.ts`), Tacho/Monitore als Canvas-Texturen ✅ (Anker `screen_speed`/
   `screen_info` im Modell, `src/train/cabScreens.ts`), Scheibenwischer ✅ (alle drei Wischer als Knoten
   `wiper0…2` im Führerstands- und Steuerwagenmodell, bewegt werden die in `MOVING_WIPERS`, Knopf „WISCHER“). Sonnenblende vorerst nicht
   (Nutzer, 14.12.2026).
5. **Außenmodell + LOD**
   a) **Detailmodell** ✅ (vorgezogen, weil der Platzhalter „viel zu simpel“ aussah):
   `e235-kuha.glb` (クハE235, Wagen 11, führt den Innenring) und `e235-moha.glb` (モハE235 mit
   gesenktem Stromabnehmer). Querschnitt mit senkrechter Seitenwand, Rundung und Dachbogen;
   Fenster und Türen als echte Öffnungen mit zurückgesetztem Glas und Laibung; grüne Türblätter
   mit Fenstern, grüne Felder über den Türen; Front nach den Fotos des Nutzers (U1, U2): grüne
   Maske bündig mit den Seiten, schwarzes Band mit Frontscheibe, Trennleiste, Scheinwerfern,
   Zielanzeige (grüne Leiste, Text folgt in Schritt 7), Halbton-Punktraster in 16 versetzten Reihen,
   Kinn, Schürze mit Kupplung, Wischer, Antennen; Drehgestelle, Unterflurkästen, Klimagerät,
   Faltenbalg. Maße aus den Textquellen und, wo keine Quelle ein Maß nennt, perspektivisch auf
   den freien Fotos abgemessen (≈, `docs/E235_DIMENSIONS.md`). Modellansicht mit Wagenauswahl
   und Nahansichten vorn/hinten.
   b) 11 Wagen folgen dem Gleis ✅ (Wagenreihung `src/sim/e235Formation.ts`, jeder Kasten auf der
   Sehne durch seine Drehgestelle, `src/train/trainSet.ts`; fehlende Typen vorerst mit vorhandenen
   Modellen). LOD ✅: je Wagentyp eine Fernfassung `*-far.glb` (einfache Drehgestelle, alles in einer
   Fläche mit Vertex-Farben, nur Leuchten getrennt), ab 50 m. Offen: eigene Modelle モハE234, サハE234,
   Wagen 6 mit zwei Stromabnehmern, Schlusslicht クハE234.
6. **Außenkamera** ✅
   Umschalter Führerstand/außen (Knopf „AUSSEN“), Kamera kreist um den Wagen 11: wischen dreht,
   zwei Finger/Mausrad zoomen (`src/render/outsideCamera.ts`).
7. **LED-Anzeigen** ✅ (Layout noch nach echtem Foto prüfen)
   Pixelmatrix als Canvas-Textur mit Leuchteffekt: Band in Uguisu-Grün, „山手線“ und
   „上野・池袋方面“ im Wechsel, jeweils mit englischer Zeile.
8. **Monatsblumen** (November ✅, übrige Monate offen)
   Zwölf selbst gezeichnete Pixelmotive (gleiche Blume pro Monat, keine Kopie fremder Bilder),
   3-s-Animation, Umschalten am Zugende ab einer Geschwindigkeit (`flower-switch-speed`),
   Monat vom Gerät, in den Einstellungen überschreibbar.
