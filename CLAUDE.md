# Yamanote Sim – Projektkontext für Claude Code

## Vision (Endziel)

Mobiler Führerstand-Simulator der JR Yamanote-Linie (Tokio) für Android, spielbar im Hoch- und Querformat
(Schalter in den Einstellungen).
Der Spieler fährt einen E235 (11 Wagen) auf dem Innenring (内回り, gegen den Uhrzeigersinn).
Langfristig sollen es alle 30 Stationen werden. Start: Tokyo → Kanda → Akihabara (ca. 2 km).

Strecke, Gleise und Bahnhöfe werden so nah wie möglich 1:1 nach der Realität nachgebaut:
echte Gleisgeometrie, echte Bahnsteiglagen und -längen, echte Gleisbelegung, echte Umgebung.
Dasselbe gilt für den Zug selbst (Außenform, Führerstand, Instrumente, LED-Anzeigen) und den Sound.
Alles im Projekt wird von Anfang an so gebaut, dass dieses Ziel erreichbar bleibt,
auch wenn frühe Phasen noch mit Platzhaltern arbeiten. Lieber langsam und genau als schnell und erfunden.

## Oberste Regel: Realitätstreue

1. Nichts erfinden. Jede reale Größe (Position, Länge, Höhe, Gleisnummer, Geschwindigkeit)
   kommt aus einer Quelle: OSM-Daten, PLATEAU, offizielle JR-/Wikipedia-Angaben oder Referenzfotos des Nutzers.
2. Fehlt eine Angabe: sinnvoller Platzhalter + Eintrag in `docs/OPEN_QUESTIONS.md`
   (was fehlt, welcher Wert gesetzt ist, wie es sich klären lässt). Im Code markieren mit `// PLACEHOLDER(<id>)`.
3. Geometrie wird aus Daten erzeugt, nicht von Hand platziert. Handarbeit nur für Details,
   die in keinem Datensatz stehen (Treppen, Säulen, Dächer, Schilder) – dann nach Referenzfotos,
   getrennt pro Bahnhof (`src/world/stations/<id>.ts` + `data/stations/<id>.json`).
4. Maßstab: 1 Einheit = 1 Meter. Keine optischen Verzerrungen von Längen, Abständen oder Höhen.
5. Bei Konflikt Realität vs. Spielbarkeit gewinnt bei der Welt immer die Realität.
   Spielmechaniken (Punkte, Toleranzen, Haltezeiten) dürfen vereinfacht sein, werden aber mit `GAMEPLAY` markiert.

## Grafikstil

Stilisiert-realistisch wie im Referenzvideo des Nutzers: klare, einfache Geometrie (Low/Mid-Poly),
überwiegend einfarbige oder prozedurale Materialien. Die Wirkung kommt aus Licht, Nebel, Himmel,
nassen Oberflächen und später Regen auf der Frontscheibe. Kein Fotorealismus, keine großen Texturen.
Keine fremden Assets (Modelle, Texturen, Sounds, Logos) aus dem Netz ohne klare Lizenz – selbst prozedural erzeugen.

## Technik

- Three.js + TypeScript + Vite. Läuft als PWA im Vollbild auf Android; später Capacitor für eine APK.
- Hoch- und Querformat: Schalter in den Einstellungen (Standard Hochformat), Orientation-Lock im Vollbild.
  Die Welt bleibt 1:1, nur der Kamera-Bildwinkel passt sich an (`src/render/cameraFov.ts`).
- Entwicklung läuft in Claude Code in der Cloud, gesteuert vom Handy. Es gibt keinen erreichbaren lokalen
  Dev-Server. Getestet wird über GitHub Pages: Ein GitHub-Actions-Workflow baut und veröffentlicht bei jedem Push
  auf `main`. Vite `base` = `/<repo-name>/`.
- Zielgerät: Oppo Find X9 Ultra (High-End-Android). Ziel 60 fps, `devicePixelRatio` auf max. 2 begrenzen.
- HUD und Bedienelemente als HTML/CSS-Overlay über dem Canvas, nicht in WebGL; je ein Layout für Hoch- und Querformat.
- Fahrphysik: eigener 1D-Zug entlang der Gleiskilometrierung s (Meter), fester Zeitschritt 1/60 s. Keine Physik-Engine.
- Welt in Abschnitten entlang s aufbauen (Chunks, z. B. 250 m) und streamen, damit später der ganze Ring passt.
- Instancing für Wiederholungen (Schwellen, Masten, Zaunfelder, Bahnsteigtüren); statische Geometrie pro Chunk zusammenfassen.

## Koordinaten

- Fester WGS84-Ursprung `ORIGIN` in `src/geo/origin.ts`; horizontal Ost/Nord-Komponenten einer lokalen
  ENU-Projektion (im Umkreis weniger km praktisch verzerrungsfrei). Höhe separat als Profil.
- Three.js-Achsen: x = Ost, y = oben, z = Süd (Norden = −z).
- Geodaten werden nur in der Datenpipeline (`tools/`) projiziert; das Spiel kennt nur Meter.
- Gleise = Polylinien mit Kilometrierung s, auf 1 m neu abgetastet; Höhe y(s) als eigenes Profil.

## Datenpipeline

- `tools/fetch-osm.ts`: Overpass-Abfrage → Rohdaten nach `data/raw/` (einmal holen, danach Cache).
- `tools/build-world.ts`: Rohdaten → kompakte Dateien in `data/processed/` (Gleise, Bahnsteige, Halte).
- Rohdaten in `data/raw/` (und später PLATEAU) nie direkt öffnen – sie sind groß.
  Immer über Skripte, die eine kurze Zusammenfassung auf der Konsole ausgeben.
- Jede Cloud-Sitzung startet frisch: OSM-Rohdaten (wenige MB) deshalb committen, damit sie nicht jedes Mal neu geladen werden.
  Große Datensätze (PLATEAU) nicht committen, nur die kompakten Ergebnisse.
- Netzwerk: `overpass-api.de` muss in der Cloud-Umgebung freigegeben sein. Wird ein Zugriff geblockt,
  nicht umgehen, sondern dem Nutzer sagen, welche Domain er freigeben soll.
- Später: PLATEAU (3D-Gebäudemodelle Chiyoda-ku), GSI-Höhenmodell für das Gelände.
- Lizenzen: OSM (ODbL) → „© OpenStreetMap contributors“ im Credits-Screen; PLATEAU ebenfalls nennen.
- OSM-Falle: Rechtlich gehört Tokyo–Akihabara zur Tōhoku-Hauptlinie (東北本線), nicht zum
  Yamanote-Abschnitt im engeren Sinn. Gleis-Ways können so heißen. Das richtige Gleis über
  Route-Relationen (`route=train`, 山手線 内回り) und die Gleisreihenfolge bestimmen und per Debug-Draufsicht prüfen.

## Bekannte Fakten (Stand Dez. 2026)

Markierung „(prüfen)“ = abgeleitet oder unsicher → mit OSM/Fotos verifizieren, bevor es fest verbaut wird.

### Strecke & Bahnhöfe

- Halte: Tokyo (JY01) → Kanda (JY02) → Akihabara (JY03). Tarifkilometer Tokyo–Kanda 1,3 km,
  Kanda–Akihabara 0,7 km; exakte Längen kommen aus OSM.
- Alle drei Bahnhöfe: Yamanote- und Keihin-Tōhoku-Gleise in Hochlage.
- Gleisanordnung in allen drei Bahnhöfen, West → Ost:
  Keihin-Tōhoku nordwärts | Insel | Yamanote innen (→ Ueno) | Yamanote außen (→ Shinagawa) | Insel | Keihin-Tōhoku südwärts.
  Gleiche Fahrtrichtung teilt sich je einen Inselbahnsteig. (aus den Gleisnummern abgeleitet → prüfen)
- Unser Zug: Tokyo Gleis 4 → Kanda Gleis 3 → Akihabara Gleis 2. Bahnsteig damit links in Fahrtrichtung (prüfen).
- Tokyo: Gleisnummern West → Ost. 1–2 Chūō (Rapid, eigene erhöhte Ebene – prüfen), 3 KT nord,
  4 Yamanote innen, 5 Yamanote außen, 6 KT süd, 7–10 Tōkaidō/Ueno–Tokyo, östlich davon Shinkansen.
- Kanda: drei Inselbahnsteige, sechs Gleise, Nummern Ost → West: 1 KT süd, 2 Yamanote außen,
  3 Yamanote innen, 4 KT nord, 5–6 Chūō (zweigt nördlich von Kanda ab).
- Akihabara: zwei Inselbahnsteige auf Ebene 2 (1 KT nord, 2 Yamanote innen, 3 Yamanote außen, 4 KT süd).
  Die Chūō-Sōbu-Lokalzüge kreuzen rechtwinklig darüber auf Ebene 4 (Seitenbahnsteige 5/6).
  Tōhoku-Shinkansen und Ueno–Tokyo-Linie fahren ohne Halt durch.
- Bahnsteigtüren (hüfthoch) an den Yamanote-Gleisen aller drei Bahnhöfe (Akihabara seit 2015, Tokyo seit ca. 2020).

### Zug E235-0 (Yamanote)

- 11 Wagen, Abstand Kupplungsmitte 20,0 m → ca. 220 m Zuglänge. Breite 2,95 m, Höhe 3,62 m,
  Fußbodenhöhe 1,13 m über Schienenoberkante. 4 Doppeltüren je Seite und Wagen.
- Optik: Edelstahl, Front mit grünem Farbverlauf und Schwarz, senkrechte grüne Streifen an den Türen.
- Spurweite 1067 mm (Kapspur).
- Fahrschalter Einhebel: P1–P5, N, B1–B7, EB (prüfen). Anfahrbeschleunigung ca. 3,0 km/h/s,
  max. Betriebsbremse ca. 4,2 km/h/s (Richtwerte). Höchstgeschwindigkeit im Yamanote-Betrieb 90 km/h (prüfen).
  Alle Werte als Konstanten in `src/sim/e235.ts`.
- LED-Anzeigen vorn und hinten: Vollfarb-LED. Auf einem Band in der Linienfarbe (Uguisu-Grün) wechseln sich
  „山手線“ und die Fahrtrichtung (z. B. „上野・池袋方面“) ab, jeweils mit englischer Zeile.
- Monatsblumen: Am Zugende schaltet die Anzeige nach der Abfahrt ab einer bestimmten Geschwindigkeit
  (Wert unbekannt → PLACEHOLDER) auf eine Blumen-Illustration um. Jedes Motiv animiert im 3-Sekunden-Takt.
  Jan Kamelie, Feb Pflaume, Mär Löwenzahn, Apr Kirschblüte, Mai Iris (Ayame), Jun Hortensie, Jul Prunkwinde (Asagao),
  Aug Sonnenblume, Sep Chrysantheme, Okt Susuki-Gras, Nov Ginkgo und Ahorn, Dez Alpenveilchen.
  Monat = Gerätedatum, in den Einstellungen überschreibbar.

### Zug & Führerstand 1:1

- Führerstand zuerst: In der Führerstandsansicht ist er immer im Bild (in beiden Formaten; nur der Bildausschnitt
  unterscheidet sich). Pult, Einhebel-Fahrschalter, Tacho,
  Monitore, Frontscheibe, Scheibenwischer und Sonnenblende nach Referenzfotos (`reference/e235/`).
- Außenmodell: parametrisch aus den echten Maßen (Wagenkasten, Front, Türen, Fenster, Drehgestelle,
  Stromabnehmer), mit LOD-Stufen. Detailreich in der Form, schlicht im Material.
- Das Modell wird per Skript erzeugt und als `.glb` unter `public/models/` gespeichert. Das Spiel lädt nur die `.glb`;
  der Generator wird nur angefasst, wenn sich am Modell etwas ändert.
- LED-Anzeigen als eigene Komponente: Pixelmatrix (Auflösung nach Fotos → PLACEHOLDER) als Canvas-Textur mit Leuchteffekt.
- Die Original-Blumenmotive stammen von KEN OKUYAMA DESIGN. Die Pixelmotive werden selbst gezeichnet:
  gleiche Blume pro Monat und gleiches Verhalten, aber keine Kopie fremder Bilder oder Mod-Texturen.
- Den eigenen Zug sieht man nur über die Außenkamera. Am Zugende anderer Yamanote-Züge (z. B. ein vorausfahrender Zug)
  sind die Monatsblumen auch aus dem Führerstand zu sehen.

## Sound

- Antrieb (VVVF-Inverter-Klang abhängig von Geschwindigkeit und Zugkraft), Rollgeräusch, Bremse, Druckluft,
  Türgong, Türen, Hupe, Ansagen, Abfahrtsmelodien, Regen. Wiedergabe über WebAudio.
- Quellen in dieser Reihenfolge: 1) eigene Aufnahmen des Nutzers in `reference/audio/`;
  2) prozedurale Synthese für alles, was fehlt (z. B. Inverter-Klang aus Frequenzverläufen, Rollgeräusch).
- Keine Sounds aus Videos, Mods oder anderen Spielen. Abfahrtsmelodien und Ansagen sind urheberrechtlich geschützt:
  nicht nachkomponieren oder transkribieren. Bis eigene Aufnahmen vorliegen, einen neutralen Platzhalter-Gong verwenden.
  Eigene Aufnahmen davon nur verwenden, solange das Spiel privat bleibt.

## Ordnerstruktur

```
src/geo/        Projektion, ORIGIN
src/sim/        Fahrphysik, Fahrplan, Wertung (keine Three.js-Imports!)
src/world/      Gleis-/Viadukt-/Bahnsteig-Generatoren, Chunks, stations/<id>.ts
src/render/     Szene, Licht, Kamera, Materialien
src/ui/         HUD und Bedienung (HTML/CSS)
src/train/      Zugmodell laden, LED-Anzeigen, Führerstand
src/audio/      Sound-Engine (WebAudio)
public/models/  erzeugte .glb-Modelle
tools/          Datenpipeline, Modell-Generatoren, Screenshot- und Thumbnail-Skripte
data/raw/       Rohdaten (nicht direkt lesen)
data/processed/ kompakte Spieldaten
data/stations/  handgepflegte Bahnhofsdetails nach Fotos
reference/      Referenzmaterial des Nutzers: je Bahnhof ein Ordner, dazu e235/ und audio/
docs/           PHASE*.md, PROGRESS.md, OPEN_QUESTIONS.md
```

## Arbeitsweise & Token sparen

- Antworte auf Deutsch; Code, Bezeichner und Kommentare auf Englisch.
- Sitzungsstart: zuerst `docs/PROGRESS.md` lesen. Sitzungsende: `docs/PROGRESS.md` aktualisieren
  (fertig / als Nächstes / offene Probleme).
- In kleinen Schritten arbeiten; nach jedem Schritt `npm run typecheck && npm test && npm run build`.
- Jeder abgeschlossene Schritt = ein Pull Request. Die Beschreibung sagt kurz, was der Nutzer nach dem Merge
  auf dem Handy testen soll.
- Claude darf seine Pull Requests selbst nach `main` mergen, sobald der Build grün ist und alle Prüfungen
  durchlaufen (Erlaubnis des Nutzers, Dez. 2026). Danach den Arbeitszweig auf `origin/main` zurücksetzen.
- Dateien klein halten (Richtwert < 300 Zeilen), eine Aufgabe pro Datei.
- Nur lesen, was für den Schritt nötig ist. Große JSON-/Datendateien nicht öffnen, sondern per Skript Statistiken ausgeben.
- Visuelle Prüfung mit `npm run shot` (Playwright headless, niedrige Auflösung, feste Positionen s).
  Screenshots nur ansehen, wenn sich am Aussehen etwas geändert hat.
- Referenzfotos vor dem Ansehen mit `npm run thumbs` auf 640 px verkleinern und nur die Verkleinerungen öffnen.
- Vor größeren Umbauten oder neuen Abhängigkeiten kurz nachfragen.

### Technische Hinweise zum Gerüst

- Skripte in `tools/` laufen direkt mit Node (≥ 22.18, eingebautes Type-Stripping): nur löschbare
  TypeScript-Syntax (keine `enum`, keine Parameter-Properties, `erasableSyntaxOnly` ist an),
  relative Imports mit Endung `.ts`.
- Overpass: `overpass-api.de` hat die IP der Cloud-Umgebung dauerhaft gesperrt („permanently banned“,
  auch über HTTP). Entscheidung des Nutzers (Dez. 2026): Abruf über die öffentliche Instanz
  `https://maps.mail.ru/osm/tools/overpass/api/interpreter` (austauschbar über `OVERPASS_URL`).
  Der Server antwortet gelegentlich mit 504; `tools/fetch-osm.ts` wiederholt dann automatisch.
  Node-`fetch` braucht in der Cloud `NODE_USE_ENV_PROXY=1` (steht im npm-Skript).
- Datenpipeline: `npm run fetch-osm` (Cache) → `npm run osm:summary` → `npm run build-world`
  (`data/processed/route-*.json`, Format `src/world/routeData.ts`) → `npm run topview`
  (Draufsicht + Querschnitte zur Prüfung, `shots/topview-*.png`).
- Playwright ist in der Cloud-Umgebung global vorinstalliert und wird nicht als Abhängigkeit installiert;
  `tools/lib/playwright.ts` lädt es über `createRequire`.

## Roadmap

1. Phase 1 – Fahrbarer Prototyp: echte Gleisgeometrie aus OSM, Fahrphysik, Fahrschalter, HUD,
   Halten auf den Zentimeter, Bahnhöfe als Grauboxen → `docs/PHASE1.md`
2. Phase 2 – Zug 1:1: Führerstand, Außenmodell mit LOD, Außenkamera, LED-Anzeigen inkl. Monatsblumen.
3. Phase 3 – Bahnhöfe 1:1: Bahnsteige, Dächer, Treppen, Säulen, Bahnsteigtüren, Schilder nach Referenzfotos; Tokyo zuerst.
4. Phase 4 – Sound: Antrieb, Rollen, Bremse, Türen, Ansagen, Bahnhofsklänge.
5. Phase 5 – Umgebung: Viadukte, Parallelgleise mit Verkehr (Keihin-Tōhoku, andere Yamanote-Züge, Shinkansen),
   PLATEAU-Gebäude, Leuchtreklamen in Akihabara.
6. Phase 6 – Atmosphäre: Tageszeiten, Regen auf der Scheibe, Fahrgäste, Fahrplan, Wertungen.
7. Danach weitere Stationen Richtung Ueno.
