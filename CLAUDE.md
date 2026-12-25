# Yamanote Sim – Projektkontext für Claude Code

## Vision (Endziel)

Mobiler Führerstand-Simulator eines Yamanote-Zuges (E235, 11 Wagen) für Android, spielbar im Hoch- und Querformat
(Schalter in den Einstellungen).
Der Spieler fährt auf einem **erfundenen** Ring „山手線“ (Innenring, 内回り) mit **erfundenen japanischen Bahnhöfen**.
Entscheidung des Nutzers (Dez. 2026): Bahnhöfe 1:1 nachzubauen ist zu schwer. Strecke, Bahnhöfe und Umgebung
sollen deshalb aussehen und funktionieren wie bei JR in Tokio (Inselbahnsteige, Bahnsteigtüren,
Schilder, Stadt), aber keinen realen Ort nachbilden. Bahnhofsnamen und Fahrtziele sind erfunden.
Start: drei Bahnhöfe auf ca. 3 km, später wächst die Strecke zum geschlossenen Ring.

**Der Zug selbst bleibt so nah wie möglich 1:1 am Vorbild**: Außenform, Führerstand, Instrumente,
LED-Anzeigen, Innenraum und Sound. Lieber langsam und genau als schnell und erfunden – beim Zug.

## Oberste Regel: Realitätstreue beim Zug, Glaubwürdigkeit bei der Welt

1. **Zug (und Sound): nichts erfinden.** Jede Größe kommt aus einer Quelle: offizielle JR-/Wikipedia-Angaben,
   Referenzfotos des Nutzers (oder Bildschirmfotos, die nur angesehen und ausgemessen werden).
2. **Welt: erfunden, aber typisch.** Strecke und Bahnhöfe werden aus einer Streckenbeschreibung erzeugt
   (`tools/line/definition.ts`) und mit typischen Werten japanischer Pendlerbahnen gebaut
   (`tools/line/standards.ts`: Gleisabstand, Mindestradius, Bahnsteigbreiten und -längen, Bahnsteighöhe).
   Der Generator prüft diese Werte (zu enge Bögen, zu nahe Gleise, Gleise durch Bahnsteige → Fehler).
   Keine Kopie eines realen Bahnhofs; Vorbilder dürfen als Stil dienen.
3. Fehlt eine Angabe (Zug) oder ist ein typischer Wert unbelegt (Welt): sinnvoller Platzhalter + Eintrag in
   `docs/OPEN_QUESTIONS.md` (was fehlt, welcher Wert gesetzt ist, wie es sich klären lässt).
   Im Code markieren mit `// PLACEHOLDER(<id>)`.
4. Geometrie wird aus Daten erzeugt, nicht von Hand platziert. Bahnhofsdetails (Dächer, Treppen, Säulen,
   Schilder, Bahnsteigtüren) als wiederverwendbare Bausteine eines „japanischen Bahnhofs-Baukastens“.
5. Maßstab: 1 Einheit = 1 Meter. Keine optischen Verzerrungen von Längen, Abständen oder Höhen.
6. Spielmechaniken (Punkte, Toleranzen, Haltezeiten) dürfen vereinfacht sein, werden aber mit `GAMEPLAY` markiert.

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

- Welt in Metern: x = Ost, y = oben, z = Süd (Norden = −z). Three.js-Achsen ebenso.
- Unser Gleis = Polylinie mit Kilometrierung s, auf 1 m abgetastet (aus Geraden, Übergangsbögen und Bögen
  der Streckenbeschreibung); Nachbargleise als seitlicher Abstand je Meter s; Höhe y(s) später als Profil.
- `src/geo/origin.ts` (`ORIGIN`, Tokio) dient nur noch für den Sonnenstand.

## Streckengenerator

- `tools/line/definition.ts`: die Strecke als Liste aus Geraden und Bögen (Radius, Bogenlänge,
  Übergangsbögen), Nachbargleise als Abstands-Schlüsselpunkte (dazwischen weiche Sinus-Rampen),
  Bahnhöfe mit Namen (Kanji, Kana, Romaji), Nummer, Bahnsteigen (zwischen/neben welchen Gleisen).
- `tools/line/standards.ts`: typische Auslegungswerte; `tools/line/build.ts` erzeugt und prüft.
- `npm run build-world` → `data/processed/line.json` (Format `src/world/routeData.ts`, Version 6).
- Die frühere OSM-Pipeline (echte Strecke Tokyo–Akihabara) wurde im Dez. 2026 entfernt und ist in der
  Git-Historie (bis PR #37) wiederherstellbar.
- Der E259 (N'EX) samt Generator `tools/model/e259/` wurde am 18.12.2026 auf Wunsch des Nutzers entfernt;
  wiederherstellbar aus der Git-Historie (bis PR #54).
- Erfundene Stadt (Phase 5, ab 25.12.2026): `src/world/city/` erzeugt Straßen, Grundstücke und Gebäude
  aus der Strecke und einem Stadtplan (`cityPlan.ts`: Ausdehnung, Hochhausviertel); gestreamt in den
  250-m-Abschnitten, Fenster prozedural im Shader. Werte nach Augenmaß (PLACEHOLDER `city-*`).
- Auf 留置線 3 steht ein 209系500番台 (Musashino-Linie, 8 Wagen) nach Mod-Bildern des Nutzers mit echten Maßen;
  Generator `tools/model/s209/`, Maße `docs/S209_DIMENSIONS.md`.

## Bekannte Fakten (Stand Dez. 2026)

Markierung „(prüfen)“ = abgeleitet oder unsicher → mit Quellen/Fotos verifizieren, bevor es fest verbaut wird.

### Strecke & Bahnhöfe (erfunden)

- Alle Gleise ebenerdig auf Schotter (Entscheidung des Nutzers, 18.12.2026; vorher Hochbahn auf 8 m).
  Gleise in Fahrtrichtung links → rechts: Parallellinie (gleiche Richtung) | unser Gleis
  (Innenring) | Außenring | Parallellinie (Gegenrichtung), 4 m Abstand; an Bahnhöfen schwenken sie um die Bahnsteige.
  Rechts außen ein Durchfahrgleispaar 本線 (PLACEHOLDER) für Züge ohne Halt (Wunsch des Nutzers,
  16.12.2026): 20 und 24 m rechts von unserem Gleis, an JY01–JY03 gerade vorbei, ohne Bahnsteige.
- Richtungsbetrieb wie Yamanote/Keihin-Tōhoku zwischen Tamachi und Tabata (Wunsch des Nutzers, 16.12.2026):
  An jedem Bahnhof zwei Inselbahnsteige, je einer pro Richtung. Gleis 1 Parallellinie | Gleis 2 unser Gleis
  (gemeinsamer Bahnsteig, links) · Gleis 3 Außenring | Gleis 4 Parallellinie Gegenrichtung.
  Die Parallellinie soll später blaue Züge bekommen (Vorbild-Zug noch festzulegen); Name vorläufig 浜手線 (PLACEHOLDER).
- JY01 千代橋 (Chiyobashi), JY02 花見坂 (Hanamizaka), JY03 青葉町 (Aobacho).
- Nach dem letzten Bogen (ab s 2230, an JY03 schon 70–210 m entfernt) schwenkt das 本線-Paar in einem weiten S
  auf 1,5 km rechts aus zum kleinen Bahnhof M01 萩野原 (Haginohara, PLACEHOLDER, s 4430–4660). Er soll von der
  Yamanote aus nicht zu sehen sein (Wunsch des Nutzers, 18.12.2026); der Dunst verdeckt ihn. Zwei Seitenbahnsteige
  nach Mod-Bildern des Nutzers (Baukasten `src/world/smallStation/`, `RouteData.otherStations`).
  Das Gegengleis ist eine echte Parallele (`parallel` in der Streckenbeschreibung), damit der Abstand auch im
  steilen Teil des Schwenks 4 m bleibt.
- Weichen und Abstellgleise als kurze Nebengleise (`from`/`to`): Ende an einem anderen Gleis = Weiche,
  sonst Prellbock. Doppelte Weichenverbindung hinter JY01, Abstellgleise der Parallellinie, Mittelgleis
  zwischen den Ringen (JY02–JY03).
- Fahrtziel in den LED-Anzeigen: „青葉町・若松方面“ (若松 = späterer, noch nicht gebauter Bahnhof).
- Bahnsteigtüren (hüfthoch) an den Yamanote-Gleisen, wie heute bei JR üblich (gebaut, Maße PLACEHOLDER); sie öffnen beim Halt zusammen mit den Zugtüren.

### Zug E235-0 (Yamanote)

- 11 Wagen, Abstand Kupplungsmitte 20,0 m → ca. 220 m Zuglänge. Breite 2,95 m, Höhe 3,62 m,
  Fußbodenhöhe 1,13 m über Schienenoberkante. 4 Doppeltüren je Seite und Wagen.
- Optik: Edelstahl, Front mit grünem Farbverlauf und Schwarz, senkrechte grüne Streifen an den Türen.
- Spurweite 1067 mm (Kapspur).
- Fahrschalter Einhebel: P1–P5, N, B1–B7, EB (prüfen). Anfahrbeschleunigung ca. 3,0 km/h/s,
  max. Betriebsbremse ca. 4,2 km/h/s (Richtwerte). Höchstgeschwindigkeit im Yamanote-Betrieb 90 km/h (prüfen).
  Alle Werte als Konstanten in `src/sim/e235.ts`.
- LED-Anzeigen vorn und hinten: Vollfarb-LED. Auf einem Band in der Linienfarbe (Uguisu-Grün) wechseln sich
  „山手線“ und die Fahrtrichtung (beim Vorbild z. B. „上野・池袋方面“, bei uns „青葉町・若松方面“) ab, jeweils mit englischer Zeile.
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
src/geo/        ORIGIN (Sonnenstand), Sonnenposition
src/sim/        Fahrphysik, Fahrplan, Wertung (keine Three.js-Imports!)
src/world/      Gleis-/Schotter-/Bahnsteig-Generatoren, Boden, Chunks
src/render/     Szene, Licht, Kamera, Materialien
src/ui/         HUD und Bedienung (HTML/CSS)
src/train/      Zugmodell laden, LED-Anzeigen, Führerstand
src/audio/      Sound-Engine (WebAudio)
public/models/  erzeugte .glb-Modelle
tools/          Streckengenerator (tools/line/), Modell-Generatoren, Screenshot- und Thumbnail-Skripte
data/processed/ erzeugte Spieldaten (line.json)
reference/      Referenzmaterial des Nutzers: e235/ und audio/ (Bahnhofsfotos höchstens als Stilvorlage)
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
- Strecke: `npm run build-world` (Generator, Sekundenbruchteile) → Screenshots mit `npm run shot`.
- Playwright ist in der Cloud-Umgebung global vorinstalliert und wird nicht als Abhängigkeit installiert;
  `tools/lib/playwright.ts` lädt es über `createRequire`.

## Roadmap

1. Phase 1 – Fahrbarer Prototyp (fertig): Gleis, Fahrphysik, Fahrschalter, HUD, Halten auf den Zentimeter.
2. Phase 2 – Zug 1:1: Führerstand, Außenmodell mit LOD, Außenkamera, LED-Anzeigen inkl. Monatsblumen, Innenraum.
3. Phase 3 – Bahnhöfe: japanischer Bahnhofs-Baukasten (Bahnsteigkanten, Blindenleitstreifen, Bahnsteigtüren,
   Dächer, Säulen, Treppen, Schilder mit den erfundenen Namen) für die erfundenen Bahnhöfe.
4. Phase 4 – Sound: Antrieb, Rollen, Bremse, Türen, Ansagen, Bahnhofsklänge.
5. Phase 5 – Umgebung: Oberleitung, Parallelverkehr (andere Züge), erfundene Stadt im Tokio-Stil,
   Leuchtreklamen.
6. Phase 6 – Atmosphäre: Tageszeiten, Regen auf der Scheibe, Fahrgäste, Fahrplan, Wertungen.
7. Danach weitere Bahnhöfe bis zum geschlossenen Ring.
