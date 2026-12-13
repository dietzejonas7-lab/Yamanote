# E235-0 (Yamanote): Maße und Quellen

Grundlage für das Außenmodell und den Führerstand in Phase 2. Jede Zeile nennt ihre Quelle.
Die Werte gelten für die Serie 0番台 (Yamanote), soweit nichts anderes dasteht.

Status:
- ✅ steht so in einer Quelle
- ≈ aus Quellen abgeleitet oder von einer Schwesterbaureihe übernommen (prüfen)
- ❓ fehlt; Platzhalter, siehe `docs/OPEN_QUESTIONS.md`

Stand: 13.12.2026.

## Quellen

| Kürzel | Quelle |
|--------|--------|
| W235 | Wikipedia (ja) „JR東日本E235系電車“ (Text und Infobox 0番台), gelesen 13.12.2026; zitiert dort u. a. 『鉄道ジャーナル』617号 |
| W235en | Wikipedia (en) „E235 series“, gelesen 13.12.2026 |
| W233 | Wikipedia (ja) „JR東日本E233系電車“, gelesen 13.12.2026 |
| W231 | Wikipedia (ja) „JR東日本E231系電車“, Abschnitt 500番台 (Yamanote-Vorgänger), gelesen 13.12.2026 |
| NS | newswitch.jp/p/15994: „停止位置の誤差許容範囲 ±35センチ“ (Yamanote, Bahnsteigtüren) |
| C1–C4 | Fotos auf Wikimedia Commons, siehe unten. Nur angesehen, **nicht** im Repo und nicht im Spiel |

## Wagenkasten

| Größe | Wert | Status | Quelle | Im Code |
|-------|------|--------|--------|---------|
| Abstand der Kupplungsebenen (連結面間距離) | 20 000 mm | ✅ | W235 | `CAR_LENGTH_M` |
| Zuglänge, 11 Wagen | 220 m | ✅ (11 × 20 m) | W235 | `TRAIN_LENGTH_M` |
| Wagenkastenlänge Steuerwagen / Mittelwagen | 19 570 / 19 500 mm | ✅ | W235 | `BODY_LENGTH_CAB_CAR_M`, `BODY_LENGTH_M` |
| Überstand Kupplungsebene – Wagenkasten (Mittelwagen) | 250 mm je Ende ((20 000 − 19 500) / 2) | ≈ | abgeleitet | `BODY_END_GAP_M` |
| Wagenkastenbreite | 2 950 mm | ✅ | W235 | `BODY_WIDTH_M` |
| Höhe über Schienenoberkante (全高) | 3 620 mm; beim E233 ist derselbe Wert als 車体高 bis Dachoberkante (屋根上面) angegeben, also hier als Dach genommen | ✅ (Bezug ≈) | W235, W233 | `ROOF_TOP_M` |
| Höhe mit gesenktem Stromabnehmer (折りたたみ高さ) | 3 950 mm | ✅ | W235 | – |
| Fußbodenhöhe über Schienenoberkante | 1 130 mm | ✅ | W235en; W233 (gleicher Wert, E233 = E531) | `FLOOR_HEIGHT_M` |
| Unterkante Seitenwand | – (Platzhalter 1,0 m) | ❓ `e235-body-section` | – | `BODY_BOTTOM_M` |
| Querschnitt | Seitenwand oberhalb der Brüstung senkrecht, Regenrinne integriert (kein Einzug nach innen wie bei E231/E233) | ✅ | W235 | – |
| Material | Edelstahl (sustina), außen klare Schutzfolie | ✅ | W235 | – |
| Dach | ohne Laufbretter, außer am Klimagerät | ✅ | W235 | – |

## Türen und Fenster

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Fahrgasttüren | 4 Doppel-Schiebetüren je Seite und Wagen | ✅ | W235 |
| Lichte Türweite | 1 300 mm | ≈ | W231 (E231-500 Yamanote); für E235 prüfen |
| Türabstand (Mitte–Mitte) | 4 940 mm | ≈ | W233 („他番台の4,940 mm“) |
| Erste Türmitte ab Wagenkastenende (Mittelwagen) | 2 340 mm | ≈ | W231: Sonderwagen 3 030 mm = 690 mm weiter innen als normal; Probe: 19 500 − 2 · 2 340 = 3 · 4 940 ✓ |
| Türmitten ab Wagenkastenende (Mittelwagen) | 2 340 · 7 280 · 12 220 · 17 160 mm | ≈ | abgeleitet aus den beiden Zeilen darüber |
| Wagen 10 | Tür zum Wagen 11 hin nach innen versetzt, passend zu Wagen 10 des E233-1000 (Keihin-Tōhoku), wegen der Bahnsteigtüren | ✅ (Betrag ≈ 690 mm wie bei E231-500, prüfen) | W235, W231 |
| Türen im Steuerwagen | Lage bezogen auf die Zugspitze unbekannt (Wagenkasten 70 mm länger) | ❓ | Foto C4 |
| Farbe an der Seite | Türen und das Feld über den Türen (幕板) in Uguisu-Grün (黄緑6号), mit Punktraster-Verlauf zur Taschenseite hin; kein Längsstreifen unter den Fenstern | ✅ | W235 |
| 黄緑6号 | Munsell 7.5GY 6.5/7.8 (Quelle dort: 鉄道ジャーナル 217), sRGB #7BAB4F; ob die Folie des E235 genauso aussieht: `e235-colors` | ✅ / ❓ | Wikipedia (ja) „黄緑6号“ |
| Lichte Türhöhe | – (Platzhalter 1,85 m) | ❓ `door-height` | – |
| Seitenfenster | zwischen den Türen je ein großes Fenster, an den Wagenenden kleinere | ≈ | Fotos C2, C4 |
| Führerstand-Schiebefenster | höher und breiter als beim E233 | ✅ (Maße ❓) | W235 |

## Dach, Stromabnehmer, Klima

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Stromabnehmer | Einholmstromabnehmer PS33H (teils PS36A), einer je モハE235, ein Wagen im Zug hat zwei (einer als Reserve) | ✅ | W235 |
| Lage auf dem Dach | an einem Wagenende | ≈ | Foto C2 |
| Klimagerät | AU737, eines je Wagen, auf dem Dach | ✅ (Maße ❓) | W235 |
| Lage des Klimageräts | etwa in Wagenmitte | ≈ | Fotos C2, C4 |

## Drehgestelle

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Bauart | DT80 (Triebdrehgestell), TR264 / TR264A / TR264B (Laufdrehgestelle), drehstabfrei (bolsterless) | ✅ | W235 |
| Drehzapfenabstand | 13 800 mm | ❓ `bogie-spacing` | nicht in W235, W233 oder W231 |
| Achsabstand im Drehgestell, Raddurchmesser | – | ❓ | – |
| Spurweite | 1 067 mm | ✅ | Projektkontext |

## Front

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Bauform | ohne Übergangstür, flache Front, hoher Führerstand | ✅ | W235 |
| Frontscheibe | geteilt in einen oberen Teil (Zielanzeige) und den Teil vor dem Führerstand; nach links und rechts unten vergrößert | ✅ | W235 |
| Scheinwerfer | LED, oben in der Front; dort beheizte Scheibe | ✅ | W235 |
| Zielanzeige | Vollfarb-LED (Mitsubishi Electric, einzelne Züge Morio Denki), oben hinter der Scheibe | ✅ | W235 |
| Farbe | Uguisu-Grün mit Punktraster-Verlauf nach oben (wie an den Türen) | ✅ | W235 |
| Aufteilung von oben nach unten | Schwarzes Fensterband mit Zielanzeige, Zugnummer oben links, Wischern; darunter Punktraster schwarz→grün; grüne Fläche; schwarze Schürze mit Kupplung | ≈ | Fotos C3, C4 |
| Seitliche Fortsetzung | grüne Frontmaske greift um die Ecke auf die Seite; dahinter die Tür zum Führerstand | ≈ | Foto C4 |
| Pixelauflösung der Anzeige | – | ❓ `led-matrix-res` | eigene Nahaufnahmen |

## Führerstand

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Bauart | hoher Führerstand, Aufteilung wie beim E233 | ✅ | W235 |
| Höhe der Pultgeräte | 1 410 mm (Augenhöhe einer 150 cm großen Person, damit der Schaffner im hinteren Führerstand gut nach hinten sieht); Bezug vermutlich der Führerstandsboden | ✅ (Bezug ❓) | W235 |
| Neigung der Anzeigen | 50° (E233: 65°) | ✅ | W235 |
| Geräte auf der Beifahrerseite | 870 mm hoch (E233: 1 005 mm) | ✅ | W235 |
| Fahrschalter | Einhebel, linke Hand (beim E233; E235 „wie E233“) | ≈ `check-e235-notches` | W233, W235 |
| Stufen | P1–P5 (E231: 5 Fahrstufen); B1–B7 (E231-500: Handbremse 7 Stufen, TASC 28 Stufen) | ≈ | W231 |
| Anzeigen | drei Bildschirme (Glas-Cockpit) beim E233 | ≈ | W233, Foto C1 |
| Augenposition | 2,4 m über Schienenoberkante, 1,5 m hinter der Zugspitze, mittig | ❓ `cab-eye-position` | eigene Fotos |
| Fußbodenhöhe im Führerstand | E231 近郊タイプ: Boden am Fahrerplatz von 335 mm auf 520 mm angehoben; E233: Pult und Sitz 185 mm höher als beim E231 通勤タイプ (335 + 185 = 520). Bezug (über Fahrgastraumboden?) unklar | ≈ | W231, W233 |

Foto C1 zeigt den Führerstand einer **E235-1000** (クハE234-1012, Yokosuka-Linie), nicht der Yamanote-0er.
Darauf zu sehen:
- links der Einhebel-Fahrschalter;
- davor eine Instrumententafel und ein Mittelbildschirm;
- rechts ein großer, schräg gestellter Bildschirm.

Für die 0er sind eigene Fotos nötig.

## Halten an Bahnsteigtüren

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Erlaubte Halteabweichung (TASC, Yamanote) | ±350 mm | ✅ | W231 (Türweite 1 300 mm, Bahnsteigtür 2 000 mm), NS |
| Im Spiel | ±0,35 m (`STOP_TOLERANCE_M`); Bewertungsstufen GAMEPLAY | – | `stop-tolerance` |

## Fotos (Wikimedia Commons, nur als Sichtreferenz)

| | Datei | Inhalt | Urheber, Lizenz |
|-|-------|--------|-----------------|
| C1 | `File:E235系運転席.jpg` | Führerstand E235-1000 (クハE234-1012), 2021 | Sakurayama 7, CC BY-SA 4.0 |
| C2 | `File:JR East mohaE235-2 20150419.jpg` | モハE235-2 (Wagen 6, Zug 01) von der Seite, 2015 | Rsa, GFDL / CC BY-SA 3.0 |
| C3 | `File:E235系0番台.jpg` | Front schräg, E235-0 in Nishi-Nippori, 2021 | れぃ24, CC BY-SA 4.0 |
| C4 | `File:JR east KuhaE235-1.jpg` | クハE235-1 (Wagen 11, Zug 01) von der Seite, 2015 | Rsa, GFDL / CC BY-SA 3.0 |

C2 und C4 zeigen den ersten Zug (01) im April 2015, also vor dem Linienbetrieb.
Ob die Serienzüge davon abweichen, ist noch zu prüfen.

Die Bilder werden nicht ins Repo kopiert, nicht nachgezeichnet und nicht als Textur verwendet.
Aus ihnen werden nur Lage und Aufteilung abgelesen (welches Teil wo sitzt). Die Maße kommen aus den Textquellen.
Ein Logo („JR“) kommt nicht ins Modell.

## Was noch fehlt (für Phase 2)

- Eigene Fotos des Führerstands der 0er: Pult, Fahrschalter mit Stufenbeschriftung, Tacho/Bildschirme, Sitz, Sonnenblende, Wischer.
- Drehzapfenabstand, Lage der Türen im Steuerwagen, Fenstermaße.
- LED-Anzeigen: Pixelzahl, Ablauf der Texte, Umschaltgeschwindigkeit der Monatsblumen.
