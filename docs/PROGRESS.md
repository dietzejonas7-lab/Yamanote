# Fortschritt

Sitzungsstart: diese Datei zuerst lesen. Sitzungsende: aktualisieren.

## Stand

**Neues Konzept (15.12.2026, Entscheidung des Nutzers):** Strecke und Bahnhöfe sind erfunden (japanisch
im Stil, keine 1:1-Nachbildung), nur der Zug bleibt 1:1. Erfundener Ring „山手線“, bisher drei Bahnhöfe
JY01 千代橋 → JY02 花見坂 → JY03 青葉町 auf 3,1 km, erzeugt aus `tools/line/definition.ts`
(`npm run build-world` → `data/processed/line.json`). Die OSM-Strecke Tokyo–Akihabara ist entfernt
(Git-Historie bis PR #37). Die Einträge unten zu Tokyo/Kanda/Akihabara und OSM sind Geschichte.

**Phase 1 abgeschlossen** (Schritte 1–8, siehe `docs/PHASE1.md`): fahrbarer Prototyp Tokyo → Kanda →
Akihabara mit echter Trasse aus OSM, Fahrphysik, Einhebel-Fahrschalter, HUD, Bahnsteigen als
Grauboxen und Halten auf den Zentimeter. Nächste Phase: `docs/PHASE2.md` (Entwurf, braucht Fotos).
Läuft auf dem Handy: GitHub Pages, 60 fps bei DPR 2 im Vollbild (Nutzertest); headless 22–30 Draw
Calls und 65–78 k Dreiecke je Bild.

## Fertig

- Projektgerüst: Vite 8 + TypeScript 7 + Three.js r187, Vitest.
- Vollbild-Start im Hochformat (Antippen → Fullscreen + Orientation-Lock), PWA-Manifest mit
  eigenen Icons (`npm run icons`), `display: fullscreen`. Kein Service Worker (absichtlich, damit
  jede neue Pages-Version sofort ankommt).
- Renderer mit `devicePixelRatio` ≤ 2, fester Zeitschritt 1/60 s mit Interpolation
  (`src/sim/fixedStep.ts`, getestet), Debug-HUD (fps, DPR, Auflösung, s).
- Platzhalter-Gleis aus Schritt 1 – in Schritt 4 durch das echte Gleis ersetzt.
- GitHub-Actions-Workflow: Typecheck, Tests, Build bei PRs; bei Push auf `main` zusätzlich
  Deploy auf GitHub Pages.
- Automatisches Update (`src/ui/autoUpdate.ts`): GitHub Pages lässt Browser die Seite bis zu 10 min
  zwischenspeichern. Der Build schreibt `version.json` (Commit-Kennung, `vite.config.ts`); die App
  fragt sie beim Start und bei jeder Rückkehr in den Vordergrund ab und öffnet sich bei neuer Version
  mit `?v=<build>` neu (einmal je Version und Tab, keine Schleife). Im Screenshot-Modus aus.
  Der Modell-Viewer macht dasselbe; die `.glb`-Modelle und der Link „Zugmodell ansehen“ tragen
  ebenfalls `?v=<build>`, sonst zeigte das Handy nach einem Merge bis zu 10 min das alte Modell.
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
  1-m-Abtastung, 4962,9 m (seit Schritt 4b als angepasste Trasse, siehe unten). Halte: Yūrakuchō 718 · **Tokyo 1505** · **Kanda 2740**
  · **Akihabara 3498** · Okachimachi 4463. Way-Abschnitte mit `layer`, `bridge`, `maxspeed`, `track_ref`.
  18 Bahnsteige (7 direkt an unserem Gleis) mit Umriss, s-Bereich, Seite, Kantenabstand.
- Prüfung: Gleisnummern 4/3/2 ✓, Bahnsteig links ✓, Gleisreihenfolge an allen drei Bahnhöfen ✓
  (Querschnitte), `maxspeed=90` ✓ – siehe `docs/OPEN_QUESTIONS.md` → Geklärt.
- Debug-Draufsicht: `npm run topview` → `shots/topview-overview.png` und `shots/topview-JY0x.png`.
- Gleis im Spiel: `src/world/trackPath.ts` (Position/Richtung bei s), `sweep.ts` (Querschnitt entlang
  des Gleises), `trackChunk.ts` + `chunkManager.ts` (250-m-Abschnitte, 300 m hinter / 1300 m vor der
  Kamera, max. 1 Neubau pro Frame), Schienen + instanzierte Schwellen + Platzhalter-Viaduktplatte,
  Straßenniveau 8 m tiefer (PLACEHOLDER).
- Hoch-/Querformat (Wunsch des Nutzers): Einstellungen ⚙ oben rechts, Schalter Hochformat/Querformat
  (localStorage), Orientation-Lock im Vollbild; Kamera-Bildwinkel nach Seitenverhältnis
  (`src/render/cameraFov.ts`); Manifest `orientation: any`. `npm run shot -- --landscape <s>`.

- Trassierung (Schritt 4b): `npm run build-world` passt an die OSM-Knoten eine echte Trasse an –
  Geraden, Übergangsbögen (Klothoiden) und Kreisbögen, stetig in Lage, Richtung und Krümmung
  (`tools/lib/align*.ts`, eigener kleiner Levenberg-Marquardt-Löser `leastSquares.ts`). Ablauf:
  Richtungsprofil → Geraden als Ausgleichsgeraden + Schnittpunkte (Anfangsschätzung) →
  Ausgleichung in überlappenden Fenstern → Bögen entfernen, solange alle OSM-Knoten ≤ 1,5 m
  von der Trasse bleiben (auch S-Paare) → Gesamtausgleichung. Ergebnis: 28 Bögen auf 4963 m,
  OSM-Knoten max. 1,00 m / RMS 0,26 m, Laufzeit ~6 s. Elementliste in `route.alignment`
  (Format Version 2). Tokyo → Kanda: 9 Bögen (zwei S-Verschwenkungen à ~5°), eine Gerade läge
  bis 5,5 m daneben; Kanda → Akihabara: 5 Bögen inkl. 12,9°-Linksbogen R 878 m.
- `npm run topview` erzeugt zusätzlich `shots/alignment-curvature.png` (Krümmungsband
  Tokyo–Akihabara: OSM gegen angepasste Trasse, Bahnsteige, Halte).
- Wagenkasten-Kamera: `src/sim/e235.ts` (Wagenlänge 20 m, Drehgestellabstand 13,8 m PLACEHOLDER,
  Augenposition PLACEHOLDER), `src/world/carBody.ts`: Blickrichtung = Sehne zwischen den
  Drehgestellen des ersten Wagens, Auge 1,5 m hinter der Zugspitze; s = Position der Zugspitze.
  Gleis wird über die Enden hinaus gerade verlängert (`trackPath.ts`).

- Fahrphysik (Schritt 5): `src/sim/e235.ts` mit Werten aus Wikipedia (ja) E235系 (Infobox 0番台):
  340,8 t, 3,0 km/h/s Anfahrt, 4,2 km/h/s Bremse, 90/120 km/h, 6M5T mit 24 × 140 kW.
  `src/sim/train.ts`: Stufen P1–P5/N/B1–B7/EB (ganzzahlig, `notchLabel`), volle Anfahrbeschleunigung
  bis zur Leistungsgrenze (~43 km/h), darüber konstante Leistung (0→80 km/h in ~34 s),
  Bremsstufen linear, Fahrwiderstand A + C·v², Steigung als Parameter (noch 0, kein Höhenprofil),
  Zugkraft/Bremse folgen der Stufe mit 0,5 s Verzögerung, kein Zurückrollen.
  Platzhalter: `e235-traction`, `e235-brake`, `control-response`, `running-resistance`, `train-load`.
- Fahrschalter + HUD (Schritt 6): `src/sim/drive.ts` (Fahrt: Zug, Halte, Hebel oder Autopilot),
  `src/sim/stopTracker.ts` (nächster Halt, seit Schritt 7 mit Türen, siehe unten),
  `src/sim/autopilot.ts` + `autoDriver.ts` (Autopilot, hält auf ~3 cm).
  UI in `src/ui/driverHud.ts` (+ `.css`): Einhebel-Fahrschalter `masterController.ts` (oben EB,
  B7…B1, N, P1…P5 unten; Ziehen relativ Stufe für Stufe, Vibration je Stufe, ↑/↓ am PC),
  Tacho `speedometer.ts` (SVG 0–120 km/h, rote Marke ab 90), Haltanzeige `stopPanel.ts`
  (Name ja/en, Entfernung, unter 10 m in cm, nach dem Halt „x m zu kurz/zu weit“),
  AUTO-Knopf (Hebel anfassen übernimmt). Layouts per CSS-Media-Query Hoch/Quer.
  Einstellungen: „Neu starten in Tokyo“. URL `?auto` startet mit Autopilot.
  Debug-HUD nur noch fps, DPR, Auflösung, s, Beschleunigung.
- Bahnsteige + Halten (Schritt 7): `src/world/platformOutline.ts` (Bahnsteige entlang unseres
  Gleises: Länge entlang > 2 × seitliche Ausdehnung, filtert die quer darunter liegenden
  Keiyō-Bahnsteige; Kante auf 1,5 m zur Gleismitte, alle 5 m dem Gleis folgend; Höhe 1,1 m –
  PLACEHOLDER), `src/world/platforms.ts` (Grauboxen als Extrusion, gelbe Haltetafel neben dem
  Führerplatz), `src/world/stopPositions.ts` (Zug mittig auf dem OSM-Bahnsteig, Spitze ≥ 5 m vor
  dem Ende: Tokyo 1622,1 · Kanda 2813,4 · Akihabara 3610,2). `src/sim/stopTracker.ts` jetzt mit
  Phasen: Anfahrt → angekommen (±1,0 m, seit Phase 2 ±0,35 m) → Türen öffnen (2 s) → offen (15 s) → schließen (4 s) →
  „戸閉“ Abfahrt frei; Bewertung Perfekt/Gut/OK; mehr als 1 m vorbei = überfahren.
  Zugkraft gesperrt, solange die Türen nicht zu sind (`drive.ts`). Autopilot wartet auf „戸閉“.

- Abschluss Phase 1 (Schritt 8): `npm run shot` mit festem Satz (jeder Halt, Anfahrt 150 m davor,
  Streckenmitte; `--landscape`, `--both`), Debug-HUD mit Draw Calls/Dreiecken, Credits-Bildschirm
  (⚙ → „Credits & Lizenzen“ mit OSM/ODbL, Wikipedia, three.js/MIT, Versionsnummer),
  OSM-Hinweis auf dem Startbildschirm, `third-party-licenses.txt` im Build (Vite-Plugin),
  Lizenzhinweise in `README.md` und `data/processed/README.md`.

- Phase 2, Schritt 1: Maßliste `docs/E235_DIMENSIONS.md` aus Wikipedia (ja/en: E235, E233, E231)
  und freien Commons-Fotos (nur angesehen): Wagenkasten 19 570/19 500 mm, 2 950 × 3 620 mm,
  Fußboden 1 130 mm, Türen (Abstand 4 940 mm, Lage abgeleitet – prüfen), Front, Führerstand
  (Pult 1 410 mm, Anzeigen 50°), echte Haltegenauigkeit ±350 mm. `docs/OPEN_QUESTIONS.md` ergänzt.
  Haltetoleranz im Spiel auf diese ±0,35 m umgestellt (Wunsch des Nutzers); Bewertung ≤ 10/20/35 cm
  Perfekt/Gut/OK (GAMEPLAY), mehr als 35 cm vorbei = überfahren.
- Phase 2, Schritt 2 – Modell-Pipeline: `npm run model` erzeugt `public/models/*.glb` aus
  `tools/model/` (Node + GLTFExporter, `tools/lib/glb.ts`); Test prüft, dass die `.glb` aktuell
  ist und sich laden lässt. Laden im Spiel: `src/train/trainModel.ts`. Modellansicht
  `viewer.html` (⚙ → „Zugmodell ansehen“, Drehen per Finger), `npm run shot:model [-- kuha|moha|pair]`.
  Gemeinsamer Vorschau-Server `tools/lib/previewServer.ts`.
- Phase 2, Schritt 5a (vorgezogen) – Detailmodell außen: `e235-kuha.glb` (クハE235, 16,5 k Dreiecke,
  18 Meshes) und `e235-moha.glb` (モハE235 mit Stromabnehmer, 13,8 k Dreiecke). Generatoren in
  `tools/model/` (Querschnitt `profile.ts`, Flächen `loft.ts`/`side.ts`, `body.ts`, `front.ts`,
  `bogie.ts`, `roof.ts`, `underfloor.ts`, Zusammenbau `e235Cars.ts`), je Material ein Mesh. Maße in
  `src/sim/e235Body.ts`, `e235Side.ts`, `e235Front.ts`, `e235Equipment.ts`; fehlende Maße auf den
  freien Commons-Fotos perspektivisch abgemessen (≈, `docs/E235_DIMENSIONS.md`). Viewer: Wagenwahl
  Steuerwagen/Mittelwagen/Zwei Wagen, Ansichten Schräg/Seite/Vorn/Nah/Hinten, Bild über den Knöpfen
  zentriert, Belichtung angehoben (das Gerüst-Licht lässt senkrechte Flächen bei ≈ 30 % ihrer Farbe).
  Front danach nach zwei Fotos des Nutzers (U1, U2; nicht im Repo) neu ausgemessen und gebaut
  (`tools/model/front.ts`, `outline.ts`, `halftone.ts`): Maske bündig, Frontbreite 2,95 m statt 2,77 m.
  Nach Rückmeldung des Nutzers („unten geht es rein, nicht raus“): statt vorstehendem Kinn eine Rinne
  unter dem Punktraster, die nach innen geht (`groove.ts`), Unterkante 0,95 m mit Kupplungsausschnitt.
  Dabei auf U2 gefunden: Der Wagenkasten zieht unterhalb von ≈ 1,7 m nach innen ein (裾絞り, an der
  Unterkante 2,73 m breit). Querschnitt (`SIDE_TAPER_M`), Front, Endwände und Seitenwände folgen dem
  Einzug; Seitenwände dafür in `sideWall.ts` (oben eben, unten entlang des Wagens geloftet, Türen und
  Führerstandstür mit gebogenem Unterteil).
  Nach zwei weiteren Bildern (U3 Rendering, U4 Kato-Modell, nur angesehen): Schürze neu nach U2
  (niedriger Balken 0,22–0,65 m statt Block bis zur Maske, `skirt.ts`), darüber sichtbar Kupplung,
  Leitungskupplungen und Träger; Schlitz über dem Kupplungsausschnitt. Rinne nach Hinweis des Nutzers
  umgedreht: oben Schräge nach innen, unten waagerechte Stufe nach vorn (Tiefe 0,08 m, Platzhalter).
  Modellansicht: freie Kamera `?cam=px,py,pz,tx,ty,tz[,fov]` für Vergleiche mit Fotos.
  Nach Hinweis des Nutzers („die Lichter berühren fast das Grün“): Oberkante von Maske und schwarzem
  Band gerade statt im Dachbogen (U2: Grün 3,62 m, Band 3,555 m, Ecken R 0,45/0,36 m); an den Seiten
  steht die Maske nun über dem Dach wie auf U3/U4. Scheinwerfer ≈ 0,1 m unter dem Grün.
  Zielanzeige nach Hinweis des Nutzers neu auf U2 abgemessen: 1,40 × 0,225 m statt 1,12 × 0,17 m.
  Bereich unter der Maske detaillierter (Wunsch des Nutzers, vergrößert auf U2 ausgemessen, U3 zeigt
  dasselbe): Kupplungskopf mit Block, Vertiefung, Führungshorn, Schlitzen und zwei Luftanschlüssen,
  hutförmiger Träger, zwei Federaufhängungen mit sichtbarer Feder, zwei T-Stützen auf der Schürze
  (`src/sim/e235Coupler.ts`, `tools/model/coupler.ts`, neues Material `coupler`).
  Punktraster symmetrisch (jede zweite Reihe war um einen ganzen Punktabstand verschoben: links fehlte
  die äußerste Spalte, Hinweis des Nutzers).
  Dachgarten und Unterbau detaillierter (Wunsch des Nutzers; Fotos C2, C4, U2, TF3-Mod nur ≈):
  Klimagerät mit gerippter Haube, schrägem Kondensatorende mit Gittern, Lüftungsschlitzen und
  Lüftergitter (`airConditioner.ts`); Stromabnehmer auf vier Isolatoren mit Grundrahmen, Antrieb und
  Dachleitung (`roof.ts`); gedrehte Räder mit Spurkranz, Achslager mit Feder und Achsträger
  (`wheelset.ts`), Luftfederbälge, Fahrmotoren im Triebdrehgestell (`bogie.ts`); Unterflurkästen mit
  Feldern und Griffen, Luftbehälter, Tritt unter der Führerstandstür (`underfloor.ts`).
  Wischer nach Hinweis des Nutzers neu auf U2 ausgemessen: drei statt zwei (zwei quer unten, einer auf
  der Fahrerseite mit senkrecht stehendem Blatt am rechten Fensterrand, nach U4), Arme länger, Blätter ≈ 0,54 m.
- Modell-Viewer lädt die `.glb` mit `?v=<build>` und prüft `version.json` wie das Spiel (PR #13):
  das Handy zeigte nach dem Merge von #12 noch 10 min das alte Modell aus dem Zwischenspeicher.
- Dachgarten des Steuerwagens nach TF3-Bildern des Nutzers (14.12.2026). **Entscheidung des Nutzers:
  Beim Dachgarten gilt der Mod, auch wo echte Fotos abweichen; nur die Proportionen sollen stimmen.**
  Klimagerät neu (`acHousing.ts`, `airConditioner.ts`): 3,3 × 2,2 m, oben 4,05 m, ein runder
  Querschnitt, beide Enden als Viertelellipse mit vier waagerechten Rippen, Haube zum Führerstand,
  Lüfterteil mit rundem Lüftergitter und Gitterfeldern auf den runden Seiten, Schlitze unten; beim
  Steuerwagen 0,71 m hinter der Wagenmitte. Gilt in der Form für beide Wagen (gleiches Gerät AU737).
  Dachblech mit Längsrippen (eigenes Mesh `roofRibs`, beide Wagen). Antennen des Steuerwagens nach
  dem Mod in `antennas.ts` (drei Kegelmasten auf Fußplatten, eine Kuppel). `loft` nimmt jetzt auch je
  Punkt ein eigenes z. kuha 18,0 k Dreiecke / 19 Meshes, moha 14,8 k / 14.
- Dachgarten der Mittelwagen nach TF3 (Wagen 2 und 3 des Mods = Wagen 10 und 9 des echten Zugs laut
  Formationstabelle W235: クハE235 · サハE235 · モハE235): neues Modell `e235-saha.glb`
  (Beiwagen ohne Stromabnehmer, Türversatz von Wagen 10 noch offen: `e235-car10-door`); Klimagerät
  der Mittelwagen 0,8 m aus der Mitte. Stromabnehmer neu (`pantograph.ts`): Platten, Isolatoren,
  X-Rahmen, Lagerbock, Hubzylinder, Arme aus Längen berechnet (eingeklappt), Kopf mit gebogenen
  Hörnern; jetzt am Ende zum Steuerwagen hin wie im Mod. Ableiter und flache Kabelstränge
  (`roof.ts`), erhöhte Randstreifen auf allen Dächern (`roofPlate.ts`). Viewer: Wagen 10, Wagen 9,
  „Drei Wagen“. kuha 18,1 k Dreiecke / 20 Meshes, saha 13,0 k / 13, moha 15,3 k / 15.
- Zweiter Steuerwagen クハE234 (Wagen 1) als eigenes Modell `e235-kuha234.glb`: wie Wagen 11 (Führerstand
  bei +z, im Zug umgedreht), nur die Antennen nach dem Mod anders (`CAB_E234_ROOF_ANTENNAS`).
  Viewer-Knopf „Wagen 1“.
- **Führerstand, Grundform** (Phase 2, Schritt 3): eigenes Modell `e235-cab.glb` (≈ 1,2 k Dreiecke,
  9 Meshes) in den Achsen des Steuerwagens. Raum, Pult, Sitz, Schränke nach dem TF3-Mod (Entscheidung
  des Nutzers), Maße in `src/sim/e235Cab.ts`: Boden auf Fußbodenhöhe 1,13 m, Fahrerpodest links, Pult
  mit schwarzer Bildschirmtafel (50°, Haube 1,41 m über dem Boden) und drei dunklen Bildschirmen,
  Fahrschalterplatte, Schränke mit Lüftungsschlitzen rechts, Seitenfenster und Führerstandstüren an
  denselben Stellen wie außen (Öffnungen, man sieht hinaus), Rückwand mit Tür, Fenstern, Regal,
  Klimagitter, Kasten über der Frontscheibe. Im Spiel fährt er mit der Lage des Wagenkastens mit
  (`cabView` liefert jetzt den geneigten Wagenrahmen, `src/train/cab.ts`); Augpunkt 2,75 m hoch,
  0,35 m links, 1,8 m hinter der Spitze. Viewer-Knopf „Führerstand“. `npm run shot -- --no-hud`
  zeigt das Bild ohne HTML-Overlay.
- **Führerstand nach echten Fotos** (R1/R2) ausprobiert (PR #18) – dem Nutzer „noch nicht so wirklich“.
  Entscheidung: **erstmal wieder 1:1 wie im Mod, nur die Proportionen passend.** Neu und genauer nach den
  Mod-Bildern: Pult links mit schwarzem Instrumentengehäuse (dunkler Bildschirm, Knopfreihe rot/gelb/grau,
  TIMS-Bildschirm, rotes Ringinstrument), Fahrschalterplatte, Griffleiste, ATS-Leiste mit rotem Knopf,
  Schalterblock mit sechs Tasten, Gerätesäule unter dem Pult; Schränke rechts mit Türfugen,
  Lüftungsgittern, Schild und Schrägleiste, Drehknopftafel an der rechten Wand (`cabCabinet.ts`); Podest
  mit Lüftungsschlitzen, Sitz mit hoher Lehne, Vierarmfuß und Armlehne (`cabSeat.ts`); Schalttafeln
  hinter beiden Führerstandstüren, Lüftungskasten und Schildkasten über der linken Tür, zwei
  Rundinstrumente über dem Seitenfenster, Schalttafel und Regal links der Rückwandtür, Schildkasten,
  gelbe Matte, Kiste hinten rechts, Klimagerät mit Rahmen (`cabFittings.ts`, `cabRoom.ts`). Kamera über
  dem Fahrersitz (2,8 m, 0,8 m links, 1,8 m hinter der Spitze), Blick 6° nach unten.
- Hinweis des Nutzers: die linke Führerstandstür lag direkt vor/neben dem Sitz, in der Mod liegt sie
  dahinter. Pult flacher (Vorderkante 0,68 m hinter der Front, Gehäuse 0,15–0,25 m), Sitz 0,8 m hinter
  der Front, Podest endet an der Tür (d 0,35–1,08 m), Lehne steht auf der Sitzfläche; Kamera 1,7 m hinter
  der Spitze.
- **3D-Fahrschalter** (Phase 2, Schritt 4a): schwarze Platte mit Schlitz, Stufenskala (EB rot, N grün,
  sonst weiß, `lamp`-Material leuchtet) und Leuchtring nach der Mod (`tools/model/cabController.ts`);
  der Hebel ist ein eigener Knoten `masterHandle` (Ursprung im Drehpunkt) und folgt im Spiel dem
  Touch-Hebel (`drive.lever`, 5° je Stufe, N senkrecht, kurz nachlaufend, `src/train/cab.ts`).
  Maße/Winkel `src/sim/e235MasterController.ts` (PLACEHOLDER `mc-handle-angle`). Aus der
  Fahrerkamera ist er nicht zu sehen (liegt unter dem Bildausschnitt) – nur im Modell-Viewer.
- **Tacho und Infomonitor** (Schritt 4b): beide Pultbildschirme zeigen Canvas-Texturen
  (`src/train/cabScreens.ts`, unbeleuchtet, max. 15 Neuzeichnungen/s und nur bei Änderung). Links
  Geschwindigkeitsskala mit Nadel, Digitalwert und Fahrschalterstufe (`speedDisplay.ts`), Mitte Linie/
  Richtung, Uhr, nächster Halt, Restweg, Türzustand (`infoDisplay.ts`); eigene Gestaltung
  (PLACEHOLDER `e235-cab-displays`). Das Modell trägt dafür leere Ankerknoten mit der Bildschirmgröße
  (`tools/model/cabScreenAnchors.ts`); die Lage auf der Gehäusefront rechnet `facePoint()` in
  `src/sim/e235Cab.ts` für Modell und Anker gleich. Armlehne am Fahrersitz entfernt (Mod hat keine).
  Querformat: senkrechter Bildwinkel mindestens 54° statt 40° (`src/render/cameraFov.ts`, Vorschlag des
  Nutzers „weiter rauszoomen statt runter“), damit die Bildschirme ganz im Bild sind (≈ 96° waagerecht
  bei 20:9).
- **Scheibenwischer** (Schritt 4c): Alle drei Wischer sind eigene Knoten `wiper0…2` (Ursprung im Drehpunkt)
  im Führerstands- und Steuerwagenmodell (`tools/model/wiper.ts`). Welche sich bewegen, steht in
  `MOVING_WIPERS` (`src/sim/e235Front.ts`). Nach dem Nutzer hat der echte Zug zwei Betriebsarten: nur der
  Wischer auf der Fahrerseite (von außen ganz rechts, wischt von der Kante zur Mitte) oder nur die beiden
  unteren parallel; gezeigt werden jetzt die beiden unteren. Knopf „WISCHER“ über AUTO: 80° hin und zurück
  in 1,4 s, parkt nach dem letzten Hub (`src/sim/wiper.ts`, PLACEHOLDER `wiper-motion`), im Führerstand und
  außen. Sonnenblende vorerst nicht (Nutzer).
- **Ganzer Zug + Außenkamera** (Schritt 5b/6): Wagenreihung der 0er nach W235 (`src/sim/e235Formation.ts`,
  Wagen 11 → 1, 6M5T). Alle 11 Wagen folgen dem Gleis, jeder Wagenkasten auf der Sehne durch seine eigenen
  Drehgestelle (`carFrame()` in `src/world/carBody.ts`, Modelle geklont, `src/train/trainSet.ts`). Fehlende
  Typen zeigen vorerst vorhandene Modelle (PLACEHOLDER `e235-car-types`), Wagen 1 und 3 gedreht. Knopf
  „AUSSEN“: Außenansicht, die Kamera kreist um Wagen 11 (wischen dreht, zwei Finger/Mausrad zoomen,
  Start vorn rechts, `src/render/outsideCamera.ts`); der Führerstand ist dann ausgeblendet, im Führerstand
  der Zug. Der Wischer bewegt sich jetzt auch außen. `?outside` / `npm run shot -- --outside`.
  Headless: Außenansicht ≈ 180 Draw Calls, 183 k Dreiecke → LOD als Nächstes sinnvoll.
- **LOD** (Schritt 5b): je Wagentyp eine Fernfassung `public/models/e235-*-far.glb` (`Detail = 'far'` in
  `tools/model/e235Cars.ts`): Drehgestelle als Rahmenblöcke mit einfachen Rädern (`addSimpleBogie`),
  Wischer in Ruhelage, alles in einer Fläche mit Vertex-Farben aus den Materialfarben
  (`Parts.buildMerged`), nur Leuchten getrennt. Im Spiel `THREE.LOD` je Wagen, Wechsel ab 50 m mit 10 %
  Hysterese (`src/train/trainSet.ts`). Außenansicht headless: 59 statt 179 Draw Calls, 130 k statt 183 k
  Dreiecke, optisch kein Unterschied. Ein Test prüft, dass die Fernfassungen ≥ 20 % weniger Dreiecke und
  denselben Umriss haben.
- LED-Anzeigen + Novemberblätter (Phase 2, Schritt 7 und Teil von 8; TF3-Bilder des Nutzers vom
  14.12.2026, nur ausgemessen): Anzeigefläche 1,40 m (U2) = Schlusslicht 0,10 m | 0,025 m | Anzeige
  1,15 m | 0,025 m | Schlusslicht 0,10 m (Mod 41 : 11 : 467 px). Matrix 48 × 272 LEDs (im Mod
  gezählt, PLACEHOLDER `led-matrix-res`). Modell: Schlusslichter (`tailLamps`, Material `tailLamp`)
  und Knoten `led_display` in Nah- und Fernfassung beider Steuerwagen; Leuchten unbeleuchtet
  gespeichert, das Spiel schaltet vorn Scheinwerfer, hinten Schlusslichter (`src/train/ledDisplay.ts`).
  Matrix als Canvas-Textur (4 px je LED, runde Punkte, unbeleuchtete Punkte, Leuchtschein per Blur;
  `src/train/ledMatrix.ts`), neu gezeichnet nur bei neuem Inhalt. Vorn und hinten im Stand: „山手線 /
  Yamanote Line“ und „上野・池袋方面 / For Ueno & Ikebukuro“ alle 3 s im Wechsel, weiße Schrift,
  grüne Leiste aus U2 (`e235-led-layout`). Hinten auf Wunsch des Nutzers dauerhaft (auch im Stand,
  anders als echt; `REAR_ALWAYS_FLOWER`, die Umschaltung ab 20 km/h ist noch da) die Novemberblätter: selbst gezeichnete Ginkgo- und Ahornblätter (`src/train/ledFlowers.ts`),
  zwei Bilder im 3-s-Takt (Blätter drehen und sinken etwas, `flower-animation`); alle Monate zeigen
  vorerst November (`flower-motifs`). Logik in `src/sim/e235Led.ts`. Außenansicht: Knopf „HECK“
  kreist um das Zugende. Tests/Werkzeuge: `?rear`, `?flowers`, `npm run shot -- --outside --rear
  --flowers <s>`, im Screenshot-Modus `window.__yamanoteLed` (Canvas beider Anzeigen).
- Tageslicht (14.12.2026, `src/render/daylight.ts`): echter Sonnenstand über Tokyo (NOAA-Formeln,
  `src/geo/sun.ts`, getestet) für das Gerätedatum um 11:00 JST (PLACEHOLDER `time-of-day`, bis Phase 6),
  Sonne mit Schatten (2048er-Schattenkarte, 140 × 140 m um den Blickpunkt, auf Texel gerastet), Himmels-
  und Bodenlicht, Himmelskuppel mit Verlauf Dunst → Blau und Sonnenschein (`src/render/sky.ts`),
  exponentieller Dunst (≈ 15 % bei 300 m, ≈ 95 % am Ende der gestreamten Welt). Zug, Gleisabschnitte,
  Bahnsteige werfen und empfangen Schatten, der Boden empfängt; der Führerstand bleibt ohne Schatten.
  Boden heller. Kosten headless: außen 101 Draw Calls/185 k Dreiecke (vorher 59/130 k), Führerstand 65/103 k.
  Der Modellbetrachter behält sein altes Licht (`createScene`).
- Seitenansicht des Steuerwagens nach den TF3-Bildern 44–60 (14.12.2026, Wagen 1 = クハE234, für beide
  Steuerwagen): Fensterrahmen und Türrahmen aus Edelstahl, schwarze Teilung der breiten Fenster
  (punktsymmetrisch) und des Führerstandsfensters, Haltestangen neben der Führerstandstür,
  Seiten-Zielanzeige (Gehäuse im Modell, Knoten `side_display_l/_r`; im Spiel LED-Textur
  `src/train/sideLed.ts`, „山手線 | 上野・池袋方面“ und englisch im Wechsel). An allen Wagenenden
  Absturzschutzbleche neben dem Faltenbalg, in der Nahfassung je drei Kabel pro Seite in U-Bögen.
  Platzhalter: `e235-side-details`, `e235-side-led`, `e235-car-ends`. Logos, Wagennummern und
  Piktogramme bewusst weggelassen (fremde Logos), Verschmutzung des Mods nicht übernommen.
- Innenraum der Steuerwagen (14.12.2026, TF3-Bilder 61–72 des Nutzers, Wagen 1; vorerst in beiden
  Steuerwagen, Mittelwagen folgen, laut Nutzer alle gleich): nur in der Nahfassung (< 50 m). Fenster
  und Türfenster des Fahrgastraums getönt durchsichtig (Material `window`, wirft keinen Schatten,
  `src/render/scene.ts`), Fußboden, Wände mit Fensterlaibungen, Türblätter innen mit gelben
  Kantenlinien, Decke mit Lichtbändern und Lüftungsgittern, Stirnwand am Übergang (Tür zu, Fenster,
  21,5-Zoll-Bildschirm) und zum Führerstand (Tür, zwei Fenster). Längsbänke 7/7/4 Sitze je Seite
  (46 cm je Sitz), durchscheinende Seitentrennwände, Haltestangen als Bügel, Gepäckablagen,
  Haltegriffe, Türkästen mit je zwei 17-Zoll-Bildschirmen (noch schwarz), gelbe Matten an den Türen,
  am Übergangsende 3 Vorrangsitze (rot) und gegenüber die Freifläche (pink, zwei Handläufe, Polster).
  Daten in `src/sim/e235Interior.ts` (getestet), Geometrie `tools/model/saloon.ts`,
  `tools/model/saloonFittings.ts`. Steuerwagen nah jetzt 32 k Dreiecke, 46 Meshes (vorher 21 k, 26).
- Phase 3 begonnen, Kanda zuerst (14.12.2026, ohne Fotos des Nutzers): **Gleislayout und alle Bahnsteige.**
  Die Pipeline übernimmt jetzt die Nachbargleise aus OSM (`tools/lib/sideTracks.ts`): alle Gleise auf
  derselben OSM-Ebene wie unser Gleis bis 45 m seitlich, als seitlicher Abstand je Meter s
  (`RouteData.sideTracks`, Datenversion 3; 54 Stücke, 30 km). Ohne Shinkansen und Ueno–Tokyo-Linie
  (`side-track-levels`). Spiel: Schienen und Schwellen für alle Gleise, eine Viaduktplatte unter allen
  (`src/world/trackChunk.ts`, `src/world/sideTracks.ts`), alle Bahnsteige entlang gebauter Gleise
  mit jeder Kante 1,5 m vom eigenen Gleis (`src/world/platformOutline.ts`). Kanda (links → rechts in
  Fahrtrichtung): Chūō +25,6 · Bst 5/6 (7,6 m breit, 252 m) · Chūō +15,0 · KT nord +10,6 · Bst 3/4
  (7,5 m, 207 m) · **unser Gleis 0** · Yamanote außen −4,0 · Bst 1/2 (9,0 m, 217 m) · KT süd −15,0.
  Kosten headless außen in Tokyo ≈ 65 Draw Calls, 770 k Dreiecke (vorher ≈ 60/190 k mit nur
  einem Gleis; die Dreiecke kommen von Schienen und Schwellen aller Gleise).
- Gleisfehler nach Rückmeldung des Nutzers behoben (15.12.2026: „Stücke fehlen, Weichen sind keine
  Weichen“). Pipeline (`tools/lib/sideTracks.ts`): Wege werden bei kleinen Rücksprüngen der Projektion
  nicht mehr ganz verworfen; Brückenstücke mit einer OSM-`layer` Unterschied bleiben (vorher fehlten
  z. B. ein Stück Yamanote außen und Teile der Chūō-Linie); abzweigende Gleise reichen bis an die
  Weiche und werden dort exakt an das Stammgleis angeschlossen (Rest der Trassenanpassung ≤ 1,5 m über
  30 m ausgebogen); Shinkansen-Überleitungen ohne Namen fallen über die Spurweite 1435 raus; parallele
  Gleise mindestens 3,6 m neben unserem (`track-spacing-min`, OSM zeichnete KT nord zwischen Kanda und
  Akihabara nur 2,7 m daneben). Build-Bericht nennt die Gründe für weggelassene Wege
  (`SIDE_TRACK_DEBUG=1 npm run build-world` listet sie einzeln). Spiel: Weichen und Kreuzungen haben
  gemeinsame lange Schwellen statt übereinanderliegender Schwellen (`src/world/sleepers.ts`), die
  Viaduktplatte wird an Gleisenden schräg schmaler statt in Stufen (`deckEdges`). 47 Stücke, 30,5 km.
  Bleibt: Ueno–Tokyo-Linie endet bei s≈2285/beginnt bei 3125 (obere Ebene, `side-track-levels`), Gleise
  enden am Rand des 45-m-Bands. Werkzeug: im Screenshot-Modus ist `window.__yamanoteOrbit` setzbar.
- Nebengleise geglättet (15.12.2026, Nutzer: „laufen spitz zu, da könnte kein Zug abbiegen; unschöne
  Knicke“): `tools/lib/sideTrackSmooth.ts` glättet jeden Seitenabstand-Verlauf (Gauß, σ = 8 m); an Weichen
  wird vorher das Stammgleis fortgesetzt, so dass der Abzweig tangential beginnt (`turnout-geometry`).
  Kleinster Bogen relativ zu unserem Gleis vorher 25 m (Knicke), jetzt ≈ 90 m an kurzen Überleitungen,
  sonst > 130 m (steht im Bericht von `npm run build-world`). 31,2 km Nebengleise.
- **Erfundene Strecke** (15.12.2026): Streckengenerator `tools/line/` (Beschreibung, typische Auslegungswerte,
  Erzeugen + Prüfen: Mindestradius 400 m, Gleisabstand ≥ 4 m, kein Gleis durch einen Bahnsteig, Bahnsteige
  auf Geraden). Strecke 3,1 km, 2 Bögen (R 600 links, R 500 rechts), vier Gleise (Parallellinie | unser |
  Außenring | Parallellinie). JY01 千代橋: zwei Inselbahnsteige (Halt s 525, Bahnsteig links); JY02 花見坂:
  zwei Seitenbahnsteige, Parallellinie fährt dahinter durch (s 1575, links); JY03 青葉町: ein Inselbahnsteig
  zwischen den Ringen (s 2825, rechts). Bahnsteige 230 m. Datenformat Version 4 (Bahnsteige als
  seitliche Kanten statt OSM-Umrisse). LED-Ziel „青葉町・若松方面“. Entfernt: OSM-Abruf, -Auswertung,
  Trassenanpassung, Nebengleis-Glättung, Draufsicht-Werkzeug, OSM-Rohdaten und -Credits.

- **Bahnhofs-Baukasten, Teil 1 (16.12.2026):** gelbe Blindenleitstreifen an jeder bedienten
  Bahnsteigkante und hüfthohe Bahnsteigtüren an den Yamanote-Gleisen (Innen- und Außenring), je eine
  Öffnung an jeder der 44 Zugtüren eines mittig haltenden Zugs (`src/sim/e235Doors.ts`,
  `src/world/platformEdges.ts`, `src/world/platformDetails.ts`). Nebengleise kennen jetzt Linie und
  Fahrtrichtung (`line`, `forward`; Datenformat Version 5). Haltetafel steht hinter den Türen.
  Rückseiten der Seitenbahnsteige (Parallellinie fährt durch) bekommen später einen Zaun.

- **Richtungsbetrieb (16.12.2026, Wunsch des Nutzers, wie in Kanda):** alle drei Bahnhöfe haben jetzt
  zwei Inselbahnsteige, je einer pro Richtung: Gleis 1 Parallellinie / Gleis 2 unser Gleis (Bahnsteig
  links), Gleis 3 Außenring / Gleis 4 Parallellinie Gegenrichtung. Der Außenring bleibt durchgehend
  4 m neben uns, die Parallellinie schwenkt an jedem Bahnhof aus (`parallelKeys`, `pairedIslands` in
  `tools/line/definition.ts`). An den Kanten der Parallellinie nur Leitstreifen, Bahnsteigtüren
  kommen mit ihrem Zug (Türlagen nötig).

- **Bahnhofs-Baukasten, Teil 2 (16.12.2026):** Bahnsteigdächer (flaches Satteldach mit Blenden, eine
  Stützenreihe in Bahnsteigmitte, schräge Querträger) und hängende Bahnhofsschilder 駅名標 mit
  Nummer, Kana, Kanji, Romaji und Nachbarbahnhöfen auf beiden Seiten (`src/world/stationLayout.ts`,
  `platformCanopy.ts`, `stationSign.ts`). Hinter 青葉町 nennt das Schild den geplanten Bahnhof
  JY04 若松 (`beyond` in der Streckenbeschreibung und in `line.json`, optional).

- **Weichen und Abstellgleise (16.12.2026, Wunsch des Nutzers):** Nebengleise dürfen jetzt nur ein Stück
  lang sein (`from`/`to` in der Streckenbeschreibung). Wo ein Ende auf ein anderes Gleis trifft, ist es eine
  Weiche, sonst ein Prellbock (`src/world/trackEnds.ts`). Neu: doppelte Weichenverbindung zwischen Innen- und
  Außenring hinter 千代橋 (s 600–800), zwei Abstellgleise der Parallellinie mit Prellböcken zwischen
  千代橋 und 花見坂 (s 760–1110), ein Mittelgleis (中線) zwischen den Ringen zwischen 花見坂 und 青葉町
  (s 1760–2280; Außenring und Parallellinie rücken dafür 4 m nach rechts). Der Generator prüft:
  Weichenradius ≥ 250 m, Weichen tangential, Gleisabstand ≥ 4 m außerhalb der Weichen
  (`tools/line/sideTracksBuild.ts`). Weichenantriebe und Prellböcke: `src/world/trackFurniture.ts`.

- **Bahnhofs-Baukasten, Teil 3 (16.12.2026):** je Inselbahnsteig zwei Treppenabgänge mit Treppe und
  Rolltreppe (Öffnung im Bahnsteig, Brüstung, Schacht nach unten; das Dach überspannt sie ohne Stützen),
  Bänke Rücken an Rücken, LED-Leuchtbänder unter dem Dach, Geländer an den Bahnsteigenden und
  Gleisschilder 番線表示 vor den Treppen (Gleisnummer, Linie, 「…方面」). Die Parallellinie heißt
  vorläufig 浜手線 (Hamate Line, `parallelLine` in der Streckenbeschreibung). Neue Dateien:
  `platformFurnitureLayout.ts`, `platformStairs.ts`, `platformFurniture.ts`, `trackSign.ts`, `kitBoxes.ts`.

- **Türen öffnen beim Halt (16.12.2026):** Die Türflügel sind im Modell eigene Netze je Wagenseite und
  Öffnungsrichtung (`src/train/doorNodes.ts`, im Fernmodell je Gruppe ein Netz); das Spiel schiebt sie
  auf der Bahnsteigseite auf (`trainSet.setDoors`). Die Bahnsteigtüren am eigenen Gleis öffnen gleichzeitig
  (`platformDetails.ts`, `PlatformDoors`). Ablauf aus den Türphasen des Stopp-Trackers
  (`src/sim/doorMotion.ts`). Screenshot-Modus: `?doors` zeigt die Türen offen. Nahmodelle haben dadurch
  ≈ 22 Netze mehr je Wagen (mehr Draw Calls in der Außenansicht) – auf dem Handy beobachten.

- **Türgong und Türgeräusch (16.12.2026, erster Sound):** `src/audio/audioEngine.ts` (WebAudio, startet
  beim ersten Antippen, pausiert im Hintergrund), `src/audio/doorSounds.ts` (synthetisch: Platzhalter-Gong,
  Laufgeräusch der Flügel, Anschlag; Stereo zur Bahnsteigseite), `src/sim/doorCues.ts` (wann welcher Ton,
  aus dem Stopp-Tracker, getestet). Einstellung „Ton An/Aus“. Echte Aufnahmen ersetzen die Platzhalter
  (`door-chime`, `door-sound`).

- **Durchfahrgleise (16.12.2026):** Gleispaar 本線 (`line: 'main'`) rechts außen für Züge ohne Halt wie
  den N'EX, 20/24 m neben unserem Gleis, gerade an den Bahnhöfen vorbei; Abstellgleis 留置線 3
  (s 740–1120) in der Lücke links davon. Eintrag `main-line` in OPEN_QUESTIONS.

- **E259 Narita Express (16.12.2026, erster Entwurf ohne Bilder):** Maße aus Wikipedia ja/en
  (`docs/E259_DIMENSIONS.md`, `src/sim/e259.ts`), Generator `tools/model/e259/` (Profil mit Farbbändern
  weiß/schwarz/rot, Nase mit Übergangstür, Fenster, einflügelige Türen; Drehgestelle und Stromabnehmer vom
  E235), fünf Modelle `public/models/e259-*.glb` (zusammengefasst, je 2 Draw Calls). Die 6-Wagen-Garnitur
  steht auf 留置線 3 (`src/world/parkedTrains.ts`), Wagen 6 am Prellbock. Im Modell-Viewer: „N'EX“.
  Danach (Nutzer: „zu einfach“) nach Fotos von Wikimedia Commons neu gebaut: weißer Kasten mit rotem Dach,
  schwarzes Fensterband, Mittelwagen mit einer Tür, Front mit Mittelsäule (Tür, Scheibe, Blende),
  Schultern mit ovalen Scheinwerfern, Eckfenster, Stoßfänger, Kupplungsnische; weißes Dach über dem
  Führerraum. Mod-Bilder des Nutzers können Einzelheiten noch verbessern.
  Dritte Fassung der Front (Nutzer: „Proportionen stimmen nicht“), nach vergrößerten Ausschnitten der
  Frontfotos:
  - hohe dunkelblaue Kanzel bis 4,05 m, Dach über der vorderen Tür ebenfalls dunkelblau (Farbgebung 2023);
  - schmale weiße Säulen neben der zweiteiligen Frontscheibe mit drei Wischern;
  - Führerstand-Seitenfenster um die Ecken;
  - silberne Übergangstür mit Mittelfuge;
  - hohe Scheinwerfer mit zwei Lampen;
  - weiße Stoßfänger, Schürze mit heller Kante, Elektrokupplung.
  Neue Dateien `tools/model/e259/facePatch.ts` (Flächen auf dem Gesicht) und Material `nexDark`.
  Vierte Fassung nach 20 Mod-Screenshots des Nutzers („1:1 wie im Modell, nur Proportionen realistisch,
  aktuelle Lackierung“). Formen und Farben wie in der Mod, Maße weiter aus Quellen und Fotos; nichts aus
  der Mod im Repo, Logos weiter weggelassen:
  - Kanzel als „lackierter“ Loft (`tools/model/e259/paint.ts`, `canopy.ts`): Farbgrenzen laufen als
    weiche Kurven über die Fläche. Dunkle Kuppel mit runder Hinterkante im roten Dach, schmale weiße
    Braue, darunter das Seitenfenster (vorn hoch, nach hinten spitz, mit Teilung); die weißen Säulen
    neben der Frontscheibe laufen über die Ecke in die Braue.
  - Graue Schulter (Material `nexGrey`) über den Führerstandstüren bis unter die Kanzel, Dach durchgehend rot
    (die schräge Rot-Kante und das dunkle Dachstück sind weg).
  - Fünfeckige Scheinwerfergehäuse mit Fase, zwei gleich großen Lampen und rotem LED-Streifen.
  - Unten weiße Puffer neben der Kupplungsnische über einer durchgehenden Schürze (schwarzer Streifen,
    weiße Lippe), Fronten schräg, seitlich als Keil (`stack` in `plinth.ts`; seit der siebten Fassung `skirt.ts`).
  - Schwarzes Band von der Fensterunterkante bis zur roten Schulter, Glas unten im Band, LED-Zielanzeige
    mit zwei Lämpchen über dem ersten Fenster; hellgraue Felder an fensterlosen Wagenenden statt der
    kleinen Endfenster.
  - Türen mit runden Ecken und hohen Fenstern, Personaltür mit kleinerem Fenster.
  - Faltenbalg über die volle Breite zwischen den Wagen, leicht abgerundete Wagenenden.
  - Auf den Steuerwagen zwei schwarze Antennen hinter der Kanzel, drei Paar graue Pilzantennen, ein
    Kasten (`roof.ts`).
  Steuerwagen ≈ 44 000 Dreiecke (vorher ≈ 31 000), weiter 2 Draw Calls je Wagen.
  Fünfte Fassung (Nutzer: Beschriftungen fehlen, Türen und Fenster flimmern beim Vorbeifahren):
  - Flimmern behoben: Alles, was auf dem Kasten liegt (Band, Glas, Türfugen, Fensterrahmen, Anzeige,
    Front), überlappt sich nicht mehr (Löcher und Ringe statt Schichten) und liegt in eigenen Meshes
    `decal1`/`decal2` (`tools/model/parts.ts`). Das Spiel zeichnet sie mit Tiefenversatz
    (`offsetDecals` in `src/train/trainModel.ts`), damit nichts mehr mit dem Kasten um den Tiefenpuffer
    kämpft. Geprüft bis ≈ 150 m Abstand.
  - Beschriftung selbst gezeichnet (`tools/model/e259/lettering.ts`, keine Schriftdatei, keine fremden
    Bilder): eckige Blockschrift für „SERIES E259“ (im grauen Feld der クロ und auf der Front) und „E259“ (Endfelder),
    „JR“ unter dem Band und auf der Front, Wagennummern (クハE258-1 … クロE259-1) und Garnitur „Ne001“ in
    eigener 5×7-Pixelschrift, Schilder neben den Türen (Rauchverbot, WLAN, auf der クロ Green-Zeichen).
  - Neuer Wagentyp `moha258-500` (Wagen 4, モハE258-501), damit jeder Wagen seine eigene Nummer trägt.
  - Faltenbalg mit drei Rippen.
  Draw Calls je Wagen jetzt 4 (Kasten, Glas, zwei Decal-Schichten); Steuerwagen ≈ 45 000 Dreiecke.
  Sechste Fassung (Nutzer: „gesamtes Modell realistischer/detailreicher“, „an dem Modell orientieren, wo ich
  dir die Bilder geschickt habe“), nach den Mod-Screenshots, Fakten aus ja Wikipedia und Commons-Fotos:
  - Fenster sind echte Öffnungen: Die Seitenwand im Fensterbereich ist eigene Fläche mit Löchern
    (`loftBands(..., opening)` in `section.ts`), leicht getöntes Glas (`nexWindow`, durchsichtig).
  - Fahrgastraum dahinter (`tools/model/e259/interior.ts`): Sitze 2 + 2, schwarz mit roten Kopfteilbezügen
    (wie in der Mod und laut ja Wikipedia), Teilung 1 020 mm, Green Car 1 160 mm mit Holzdekor-Wänden,
    Gepäckablagen, Decke mit Lichtband, Innenwände mit denselben Öffnungen (man sieht durch den Wagen),
    Stirnwände mit Glastür. Alle Sitze zeigen Richtung Wagen 6. Unbeleuchtet gezeichnet (eine Mesh
    `interior`, `MeshBasicMaterial`, Schattierung einmal im Generator eingebacken, `parts.ts`).
  - Unterflur je Wagentyp (`tools/model/e259/underfloor.ts`): Klimaanlage AU302A unter jedem Wagen,
    Wechselrichter SC90A (モハE259), SIV SC89A (モハE258), Kompressor (Wagen 2, 4, 6); Aussehen wie in der
    Mod: braune Kästen mit Fugen und Griffen, Lüftungsgitter; Drehgestelle dunkel mit Schlingerdämpfern.
    Eigene Farben über `new Parts(recolor)`.
  - Wagennummern unten am Kasten (Mod und Fotos), Türschilder wie in der Mod.
  Draw Calls je Wagen 6 (dazu Fensterglas und Innenraum); Steuerwagen ≈ 49 000 Dreiecke, Mittelwagen
  17 000–20 000.
  Siebte Fassung (Nutzer: „Die Frontalansicht weicht noch ganz schön doll ab“, „wieder mit Modell
  vergleichen“), Front Bild für Bild gegen die Mod-Screenshots (gerade von vorn, schräg, von unten),
  Höhen aus dem Commons-Foto bei Sakura:
  - Neue Schürze (`tools/model/e259/skirt.ts`, ersetzt `plinth.ts`): weiße Puffer neben einer offenen
    Kupplungsöffnung, schwarzes Band und weiße Lippe über die ganze Breite, unten vorgeneigt; alle Kanten
    steigen nach außen und um die Ecke an (von vorn die U-Form der Mod), seitlich Keil; dunkle Fuge zum Kasten.
  - Kupplung größer und dunkelgrau, darunter gestufte Elektrokupplung; Mittelfeld bis 0,98 m mit Kerbe über
    der Kupplung (echte Öffnung mit dunkler Tasche), kein weißes Band mehr unter dem Mittelfeld.
  - Obere Ecken der Front weiß wie in der Mod: vom Seitenfenster nur ein schmales „Ohr“ neben dem
    Scheibenrahmen; der weiße Steg schwingt oben als breite Braue über das Fenster, dessen Unterkante vorn
    ansteigt (`FACE.ear*`, `sweep*`, `CANOPY.sillSweep`).
  - Mittelfeld dunkler (`nexPanel`), oben heller Streifen über einem Knick; Wulstkante auf den Wangen;
    Scheinwerfer etwas größer.
  Achte Fassung (Nutzer: „Die Kuppel oben (gerade die Seitenfenster) sehen jetzt noch weniger aus wie beim
  Mod als vorher. Und die Scheinwerfer … irgendwie 2d“), verglichen mit der Fassung vor #53, den
  Mod-Bildern 74/76/78/79/80 und dem Frontfoto bei Sakura:
  - Kanzel schmaler als der Kasten (`CANOPY.inset`, ≈ 0,24 m je Seite über der Schulter): außen läuft eine
    weiße Schulter um sie herum, wie auf Foto und Mod. Das Seitenfenster sitzt auf der Flanke als langes
    Band ab Schulteroberkante (3,42 m) bis vorn an die Ecke, spitz nach hinten; Fensteroberkante höher,
    Kuppel darüber flacher; Kanzelecken oben im Grundriss stärker gerundet. Das Hochziehen der
    Fensterunterkante vorn (`sillSweep`) ist weg; die „Ohren“ auf der Front reichen bis 3,22 m hinunter.
  - Scheinwerfer jetzt echt dreidimensional (`tools/model/e259/headlight.ts`): fünfeckige Vertiefung
    (6 cm tief) mit schrägen dunklen Wänden (Kanten scharf, oben und außen breiter), Rückwand schwarz;
    zwei runde Lampen (unten größer, wie in der Mod) mit Ring, hellem Reflektor und Birne; darunter ein Keil
    aus roten LED-Punkten (10/8/6/3 je Reihe). Die Front hat dafür ein passendes Loch.
  - Die Birnen sind das Material `lamp` (leuchtet am führenden Ende), die LED-Punkte `tailLamp`
    (Schlusslicht). Der abgestellte N'EX zeigt seine Schlusslichter an beiden Enden (PLACEHOLDER).
  - Gemeinsamer Baustein `tools/model/e259/mesh.ts` (Streifen, Fächer, Spiegeln) für Schürze und Scheinwerfer.
  Innenraum: Der Nutzer schickt eigene Bilder; bis dahin unverändert.

## Ideen für später (Nutzer, 16.12.2026 – nur gemerkt, noch nicht umsetzen)

- **Zugauswahl im Hauptmenü:** Man wählt, welchen Zug man fährt (E235 Yamanote, N'EX, …).
- **Eigene Strecke für den N'EX:** fährt eine Weile neben der Yamanote auf den Durchfahrgleisen und biegt
  dann auf eine eigene Strecke mit eigenen Bahnhöfen ab.
- **Großer zentraler Bahnhof**, an dem alle Linien halten.
- **Immer Verkehr:** Während man einen Zug fährt, fahren die anderen (Yamanote, Parallellinie, N'EX …)
  gesteuert durch die Gegend.

## Als Nächstes

- **Blaue Züge der Parallellinie:** Vorbild klären (Nutzer meint die blauen Züge wie in Kanda, also
  Keihin-Tōhoku, E233-1000) – als realer Zug nach denselben Regeln wie der E235 (Maße aus Quellen).

- **Sound (Phase 4):** Antrieb (VVVF-Klang nach Geschwindigkeit und Zugkraft), Rollgeräusch, Bremse.
- **Erfundene Strecke ausbauen:** Verteilerebene unter
  den Bahnsteigen; Weichen detaillierter (Zungen, Herzstück, Radlenker), Viadukt mit Brüstungen,
  Oberleitung, Höhenprofil; später weitere Bahnhöfe bis zum Ring. Namen jederzeit in
  `tools/line/definition.ts` änderbar.

- **Stand 14.12.2026:** Front ist für den Nutzer „erstmal so“ in Ordnung (PR #12: gerade Oberkante,
  Zielanzeige, Kupplung, Punktraster, Dach, Unterbau, drei Wischer). Mit der **Seitenansicht** ist er
  noch nicht ganz zufrieden – was genau, sagt er mit den neuen Bildern. Dachgarten des Steuerwagens
  nach TF3 umgebaut, für gut befunden („ja besser“); Wagen 10 und 9 nach TF3 gebaut (Rückmeldung
  abwarten). Danach: Türversatz Wagen 10, weitere Wagentypen (モハE234, サハE234, クハE234),
  Führerstand. Der Mod zeigt den Stromabnehmer gehoben; wir haben ihn eingeklappt (Fahrdrahthöhe
  unbekannt), Heben kommt mit der Oberleitung.
- Der Nutzer schickt viele Detailbilder aus einem Transport-Fever-3-Mod der E235 (frei bewegliche
  Kamera), **auch vom Führerstand**. Nur ansehen und abmessen, nicht ins Repo, nichts nachzeichnen;
  Werte als „TF3-Mod“, ≈ und PLACEHOLDER, echte Fotos haben Vorrang. Ziele: Seitenansicht, Tiefen der
  Front (Rinne, Schürze, Kupplung), Ausrichtung des Klimageräts, Führerstand (Schritt 3).
  Vergleichsbilder mit freier Kamera: `npm run model && npm run build && npm run shot:model -- kuha
  --cam px,py,pz,tx,ty,tz[,fov]` (Modellmeter, Plattform liegt auf +x).
- Klären, ob U1/U2 eigene Fotos sind (dann nach `reference/e235/`).
- Monatsblumen (Schritt 8): November ist fertig; die übrigen elf Monate selbst zeichnen (Nutzer
  wollte erst nur die Blätter). Bilder von Mod-Texturen nur für allgemeine Fakten, nichts übernehmen.
  Monat in den Einstellungen überschreibbar machen.
- Phase 2, Schritt 5b ohne Fotos möglich: übrige Wagentypen, LOD (Wagen jetzt 15–18 k Dreiecke, für 11 Wagen nötig), ganzer Zug auf dem Gleis +
  Außenkamera (Schritt 6).
- Führerstand Schritt 4 ist fertig. Offen als Vorschläge: Umschauen im Führerstand (Blick aufs Pult,
  damit der 3D-Fahrschalter sichtbar wird), Sonnenblende (Nutzer: vorerst nicht). Hilfreich: Fotos/Videos
  mit lesbaren Pultbildschirmen, Fahrschalter von der Seite, Wischer bei Regen.
- Phase 3 (Bahnhöfe) braucht Bilder: Nutzer hat keine eigenen Fotos vom Bahnhof; Bildschirmfotos aus
  YouTube-Videos, Google Maps/Street View oder der Mod gehen (nur ansehen und ausmessen).
- Als Nächstes laut Plan: übrige Monatsblumen (8, Nutzer: vorerst nicht nötig). Wagen sind für den Nutzer „erstmal“ in Ordnung
  (eigene Modelle モハE234/サハE234/Wagen 6 später). Layout der Zielanzeige mit einem Bild der echten
  Front prüfen (`e235-led-layout`).

## Offene Probleme

- **Overpass**: `overpass-api.de` sperrt die Cloud-IP dauerhaft. Abruf über `maps.mail.ru`
  (Entscheidung des Nutzers); kumi.systems und private.coffee hatten am 13.12.2026 Serverfehler.
- Trasse Tokyo–Kanda nicht gerade (laut OSM) – vom Nutzer mit Fotos/Video prüfen
  (`check-tokyo-kanda-alignment`); kurze Bögen R ≈ 300 m bei s ≈ 2350 und 2980–3030 evtl. nur
  OSM-Knicke (`min-curve-radius`).
- OSM-Bahnsteige sind ungenau (Länge, Kantenabstand), OSM-Haltepunkte liegen in Bahnsteigmitte →
  `platform-length`, `platform-edge-offset`, `stop-marker-11` in `docs/OPEN_QUESTIONS.md`.
