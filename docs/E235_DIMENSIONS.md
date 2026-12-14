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
| U1, U2 | Zwei Fotos der Front, vom Nutzer am 13.12.2026 im Chat geschickt (U1 schräg von vorn, U2 fast gerade von vorn mit Teleobjektiv, Zugnummer 1115G). Nur angesehen und ausgemessen, nicht im Repo |
| TF3 | Bildschirmfotos eines E235-Mods für Transport Fever 3 vom Nutzer (13./14.12.2026), u. a. das Dach des Steuerwagens von allen Seiten. Nur angesehen, keine Texturen übernommen, nicht im Repo; Werte daraus sind ≈ Platzhalter, echte Fotos haben Vorrang – **außer beim Dachgarten**: dort gilt der Mod (Entscheidung des Nutzers, 14.12.2026), nur die Proportionen sollen stimmen |
| U3, U4 | Zwei weitere Bilder vom Nutzer (13.12.2026): U3 ein 3D-Rendering (Herkunft unbekannt), U4 ein Produktfoto eines Kato-N-Modells (Bildschirmfoto). Nur für die Form von schräg vorn angesehen (Rinne unter dem Punktraster, Schürze), nicht ausgemessen, nicht im Repo |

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
| Unterkante Seitenwand, Querschnitt oben | Unterkante ≈ 1,0 m; Dachkante von der Seite ≈ 3,41 m; Dachbogen durch 3,62 m, Rundung 0,15 m (Modellwahl) | ≈ `e235-body-section` | Foto C4, abgemessen | `BODY_BOTTOM_M`, `ROOF_EDGE_M`, `ROOF_FILLET_M` |
| Querschnitt | Seitenwand oberhalb der Brüstung senkrecht, Regenrinne integriert (kein Einzug nach innen wie bei E231/E233) | ✅ | W235 | – |
| Einzug unten (裾絞り) | Seitenwand unterhalb ≈ 1,7 m nach innen eingezogen: 1 cm bei 1,6 m, 2,2 cm bei 1,5 m, 3,8 cm bei 1,4 m, 5,8 cm bei 1,3 m, 7,5 cm bei 1,2 m, 9 cm bei 1,1 m, 11 cm bei 1,0 m (an der Unterkante ≈ 2,73 m breit) | ≈ | Foto U2, Umriss der Front abgemessen | `SIDE_TAPER_M` |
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
| Türen im Steuerwagen | Türmitten 3,69 · 7,35 · 12,29 · 17,23 m ab Front; Türen 2–4 an denselben Stellen wie im Mittelwagen (vom hinteren Ende), Tür 1 nur 3,66 m von Tür 2 | ≈ `e235-side-layout` | Foto C4, abgemessen |
| Farbe an der Seite | Türen und das Feld über den Türen (幕板) in Uguisu-Grün (黄緑6号), mit Punktraster-Verlauf zur Taschenseite hin; kein Längsstreifen unter den Fenstern | ✅ | W235 |
| 黄緑6号 | Munsell 7.5GY 6.5/7.8 (Quelle dort: 鉄道ジャーナル 217), sRGB #7BAB4F; ob die Folie des E235 genauso aussieht: `e235-colors` | ✅ / ❓ | Wikipedia (ja) „黄緑6号“ |
| Türhöhe (sichtbare Türblätter) | 1,13–2,97 m, also 1,84 m | ≈ `door-height` | Foto C4, abgemessen |
| Seitenfenster | zwischen den Türen je ein großes Fenster, an den Wagenenden kleinere; Maße siehe „Abgemessen auf Fotos“ | ≈ | Fotos C2, C4 |
| Führerstand-Schiebefenster | höher und breiter als beim E233 | ✅ (Maße ❓) | W235 |

## Dach, Stromabnehmer, Klima

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Stromabnehmer | Einholmstromabnehmer PS33H (teils PS36A), einer je モハE235, ein Wagen im Zug hat zwei (einer als Reserve) | ✅ | W235 |
| Wagenreihung 0er (Wagen 11 → 1) | クハE235 · サハE235 (500/4600) · モハE235 · モハE234 · サハE234 · モハE235 (zwei Stromabnehmer, einer Reserve) · モハE234 · サハE235 · モハE235 · モハE234 · クハE234; 6M5T; Innenring fährt in Richtung Wagen 11 | ✅ | W235 (Formationstabelle, gelesen 14.12.2026) |
| Lage auf dem Dach | an einem Wagenende (C2); nach dem Mod über dem Drehgestell am Ende zum Steuerwagen hin | ≈ `e235-roof-equipment` | Foto C2, TF3 |
| Klimagerät | AU737, eines je Wagen, auf dem Dach | ✅ (Maße ❓) | W235 |
| Lage des Klimageräts | etwa in Wagenmitte (C2, C4); Mod: Mittelwagen ≈ 0,8 m aus der Mitte vom Steuerwagen weg, Haube zum Steuerwagen | ≈ | Fotos C2, C4, TF3 |
| Klimagerät nach dem Mod | ≈ 3,3 × 2,2 m, oben 4,05 m; Steuerwagen: Mitte ≈ 10,5 m hinter der Front (C2 hatte ≈ 5,06 m Länge ergeben) | ≈ `e235-roof-equipment` | TF3 |
| Form des Klimageräts | runder Querschnitt; beide Enden gerundet mit vier Rippen; zum Führerstand glatte Haube; zum Wagenende Lüfterteil mit rundem Lüftergitter und Gitterfeldern auf den runden Seiten; niedrige Seitenwand mit Schlitzen | ≈ `e235-roof-equipment` | TF3 |
| Antennen auf dem Steuerwagen | Kegelmasten auf Fußplatten (x = 0,875 / 0,19 / 0 m; 1,23 / 4,33 / 15,9 m hinter der Front), Kuppel x = −0,44 m (TF3); U2 zeigt vorn Mast x = 0,41 m und Stab x = −0,55 m | ≈ `e235-roof-equipment` | TF3, U2 |
| Antennen auf クハE234 (Wagen 1) | Masten x = 0,41 / −0,22 / 0 m (1,6 / 4,5 / 7,5 m hinter der Front), Kuppel x = −0,95 m (2,2 m); Klimagerät wie Wagen 11 | ≈ `e235-roof-equipment` | TF3 |
| Dachblech | Längsrippen (≈ 0,055 m Teilung), außen erhöhte glatte Streifen | ≈ `e235-roof-ribs` | TF3 |
| Stromabnehmer-Umgebung | zwei Platten längs mit je zwei Isolatoren, X-Grundrahmen, Überspannungsableiter, zwei flache Kabelstränge zum nahen Wagenende | ≈ `e235-roof-equipment` | TF3 |

## Drehgestelle

| Größe | Wert | Status | Quelle |
|-------|------|--------|--------|
| Bauart | DT80 (Triebdrehgestell), TR264 / TR264A / TR264B (Laufdrehgestelle), drehstabfrei (bolsterless) | ✅ | W235 |
| Drehzapfenabstand | 13 800 mm | ❓ `bogie-spacing` | nicht in W235, W233 oder W231 |
| Achsabstand im Drehgestell, Raddurchmesser | Platzhalter 2 100 mm / 860 mm (üblich bei JR East); Foto C4 ≈ 2,0–2,1 m Achsabstand | ❓ `e235-bogie` | – |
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
| Augenposition | 2,75 m über Schienenoberkante, 1,6 m hinter der Kupplungsebene, 0,85 m links (Fahrersitz des Modells) | ❓ `cab-eye-position` | Modell, Fotos R1/R2 |
| Konsole | eine schwarze Instrumentenkonsole über die ganze Breite, Oberkante = sichtbare Unterkante der Frontscheibe (≈ 2,44 m, sichtbares Fenster 0,8 m hoch); davor graue Arbeitsfläche, darunter graue Schränke, Kniebereich nur beim Fahrer | ≈ `e235-cab` | R1, R2 |
| Instrumente (von links) | Bildschirm mit zwei Rundinstrumenten, Hauptbildschirm, Feld mit rotem Ring, Schalterfeld, großer Bildschirm auf der Beifahrerseite; Fahrschalter links außen (linke Hand), Telefonhörer rechts der Schalter | ≈ `e235-cab` | R2 |
| Weitere Einbauten | Sitz blau mit grauen Armlehnen an der linken Wand; kleiner Monitor am linken Fensterpfosten; Kasten „非常ブレーキ“ über dem linken Seitenfenster; senkrechte Stange vor dem rechten Teil der Scheibe; grauer Kasten über der Scheibe mit Wagennummer (クハE234-17/-22); helles Luftauslassgehäuse an der Decke | ≈ `e235-cab` | R1, R2 |
| Grundform des Modells (`e235-cab.glb`) | Boden auf 1,13 m (Fußbodenhöhe; Führerstandstür außen ab 1,14 m); Fahrerpodest 0,3 m; Arbeitsfläche 0,73 m über dem Podest; Rückwand mit Mitteltür und zwei Fenstern, Regal hinten rechts (TF3-Mod) | ≈ `e235-cab` | R1, R2, TF3-Mod |
| Fußbodenhöhe im Führerstand | E231 近郊タイプ: Boden am Fahrerplatz von 335 mm auf 520 mm angehoben; E233: Pult und Sitz 185 mm höher als beim E231 通勤タイプ (335 + 185 = 520). Bezug (über Fahrgastraumboden?) unklar | ≈ | W231, W233 |

Fotos R1 (Blick von hinten über den Fahrer, クハE234-22, Tokyo) und R2 (von rechts hinten, クハE234-17) zeigen den Führerstand der **Yamanote-0er**; vom Nutzer am 14.12.2026 geschickt, nur abgelesen, nicht im Repo.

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
Aus ihnen werden Lage und Aufteilung abgelesen und – wo keine Textquelle ein Maß nennt – Maße
perspektivisch abgemessen (Bezug: bekannte Maße aus den Textquellen, siehe unten).
Ein Logo („JR“) kommt nicht ins Modell.

## Abgemessen auf Fotos (≈ ±3 cm, Status ≈)

Verfahren: In C2 und C4 (Seitenansichten, leicht schräg) wird entlang des Wagens eine projektive
Abbildung an die Türmitten angepasst (bekannter Abstand 4 940 mm; Rest der Anpassung ≤ 2 px, die
vorhergesagten Wagenenden treffen auf 2 px). Höhen über den Fluchtpunkt der waagerechten Kanten,
Maßstab aus der Fußbodenhöhe 1 130 mm an der Türschwelle. C3 (Front fast gerade von vorn):
Maßstab aus Dachhöhe 3 620 mm und Schwelle; die daraus abgeleitete Frontbreite 2,77 m war falsch
(siehe U2). U2 (Teleobjektiv, fast verzerrungsfrei, um 2,46° gerade gedreht): waagerecht Maßstab aus
der Breite der grünen Front = 2,95 m (U1 zeigt sie bündig mit den Seiten), senkrecht aus Dach 3,62 m
und Kupplungsmitte 0,88 m; beide Maßstäbe stimmen auf 0,3 % überein (160,7 / 161,2 px/m). Im Code: `src/sim/e235Body.ts`, `e235Side.ts`,
`e235Front.ts`, `e235Equipment.ts`, jeweils mit `PLACEHOLDER(<id>)`.

| Teil | Maß | ID |
|------|-----|----|
| Seitenwand | Unterkante 0,995 m, Dachkante (Silhouette) 3,38–3,44 m | `e235-body-section` |
| Einzug unten (U2) | Halbe Breite des grünen Umrisses je Höhe, beide Seiten gemittelt (±1 cm): 1,453 m bei 1,5 m, 1,437 bei 1,4, 1,415 bei 1,3, 1,40 bei 1,2, 1,388 bei 1,1, 1,366 bei 1,0 m; die Maske ist bündig mit dem Wagenkasten, also gilt das für den ganzen Kasten | – (gemessen) |
| Türblätter | sichtbar 1,32 m breit, 1,13–2,97 m hoch; Fenster je Flügel 0,39 m breit, Mitte 0,35 m neben der Türmitte, 1,93–2,74 m | `door-height`, `e235-side-layout` |
| Grünes Feld über der Tür | 1,30 m breit, 3,03–3,31 m | `e235-side-layout` |
| Fenster Mittelwagen | 1,90–2,86 m hoch; zwischen den Türen 2,08 m breit, mittig; Endfenster 0,17–0,93 m vom Wagenende | `e235-side-layout` |
| Steuerwagen (ab Front) | Grün greift 0,17 m um die Ecke; Führerstand-Seitenfenster 0,33–1,17 m, 2,35–2,97 m hoch; Führerstandstür 1,20–1,98 m, 1,14–2,97 m, Fenster 2,09–2,83 m; schmales Fenster 5,30–6,05 m; Fenster zwischen den Türen 2,04 m | `e235-side-layout` |
| Front (U2, ersetzt die Werte aus C3) | Maske bündig mit den Seiten, so breit wie der Wagen (2,95 m), Grün ab 0,17 m vor dem Ende; Oberkante gerade (Grün 3,62–3,64 m von x = −1,0 bis +1,0 m, folgt nicht dem Dachbogen, steht an den Seiten daher über dem Dach, passt zu U3/U4), obere Ecken R ≈ 0,45 m; folgt unten dem Einzug des Kastens, Unterkante 0,95 m, untere Ecken R ≈ 0,08 m, Ausschnitt um die Kupplung 0,74 m breit bis 1,11 m, darüber ein schwarzer Schlitz ±0,085 m bei 1,125–1,147 m; grüner Rand seitlich 0,078 m, oben 0,065 m; schwarzes Band oben gerade bei 3,555 m (Ecken R ≈ 0,36 m) bis zum Punktraster; Frontscheibe 2,195–3,236 m (Trennleiste); Zielanzeige ≈ 1,40 × 0,225 m bei 3,275–3,50 m (Rand der Pixelfläche, breiter als der Text), grüne Leiste 1,08 m bei 3,30 m; Scheinwerfer Mitte 3,40 m, ±0,94 m, 0,155 × 0,09 m (heller Kern ≈ 0,135 × 0,095 m), ≈ 0,1 m Abstand zum Grün; Punktraster 16 versetzte Reihen 1,937–1,462 m, Raster 0,0585 m (oben grüne Punkte auf Schwarz, unten schwarze auf Grün); Feld mit Punktraster bis 1,345 m (untere Ecken elliptisch 0,28 × 0,17 m); darunter eine Rinne, die nach innen geht: vom Feld eine Schräge nach innen und unten bis 1,185 m, dort eine waagerechte Stufe gerade nach vorn (Form laut Nutzer nach U3/U4; die helle Linie auf U2 bei ≈ 1,19 m ist die Stufenkante), läuft an den Seiten aus, darunter senkrecht bis zur Unterkante; drei Wischer (vergrößert ausgemessen): zwei liegen quer unten am Fenster nach −x (Blätter ≈ 0,54 m bei 2,31 m, von −0,75 bis −0,20 m und von −0,12 bis +0,40 m; Drehpunkte bei +0,195 und +0,81 m, 2,09 m), der dritte auf der Fahrerseite: Arm vom Drehpunkt (+0,907 m, 2,09 m) steil nach rechts oben bis +1,30 m, 2,72 m, Blatt senkrecht am rechten Fensterrand von ≈ 2,60 bis 3,12 m (auf U4 deutlich, auf U2 nur Arm und Armende); Schürze (aufgehellt ausgemessen) 0,217–0,652 m hoch, 2,58 m breit, untere Ecken R ≈ 0,15 m, oben Ausschnitt um die Kupplung (oben ±0,71 m, abgeschrägt auf ±0,53 m bei 0,483 m); zwischen Schürze und Maske offen (vergrößert ausgemessen, `e235Coupler.ts`): Kupplungskopf (Dichtkupplung) Platte ±0,227 m, 0,696–1,014 m, oben ein Block −0,154…+0,181 m bis 1,053 m (Ecken abgeschrägt), Vertiefung −0,17…+0,142 m, 0,766–0,961 m mit dem Führungshorn in der −x-Hälfte, schmale Schlitze bei |x| 0,172–0,198 m, zwei Luftanschlüsse auf der Mitte (0,999 m und 0,745 m, R ≈ 0,024 m), dünner Hebel bei +0,243 m; Träger unter dem Kopf hutförmig: Balken ±0,425 m, 0,645–0,72 m, Beine |x| 0,365–0,425 m bis 0,555 m, Füße bis ±0,565 m, 0,555–0,615 m; darüber links und rechts je eine Federaufhängung (Platte |x| 0,39–0,59 m bei 0,86–0,89 m, Körper nach unten schmaler bis 0,665 m, Schlitz mit Feder bei |x| 0,49 m, 0,72–0,81 m); außen je eine T-förmige Stütze auf der Schürze (|x| 0,815 m, Kappe 0,86–0,885 m) | `e235-front-geometry` |
| Kupplung | Mitte 0,88 m angenommen (üblicher JR-Wert, Maßstab für U2); C3 ergab ≈ 1,0 m | `e235-front-geometry` |
| Klimagerät | ≈ 5,06 m lang, in C2 ≈ 1,6 m außermittig (Richtung unklar, im Modell mittig); Höhe wie AU726A des E233 (4 016,5 mm) | `e235-roof-equipment` |
| Drehgestelle | Drehzapfenabstand in C4 ≈ 13,3 m (dunkles Foto, unsicher → 13,8 m bleibt), Achsabstand ≈ 2,0–2,1 m | `bogie-spacing`, `e235-bogie` |

## Was noch fehlt (für Phase 2)

- Eigene Fotos des Führerstands der 0er: Pult, Fahrschalter mit Stufenbeschriftung, Tacho/Bildschirme, Sitz, Sonnenblende, Wischer.
- Drehzapfenabstand, Raddurchmesser, Unterflurgeräte je Wagentyp, Klimagerät (Breite, Lage), Stromabnehmer-Lage.
- Die Fotomaße (≈) mit eigenen Fotos oder einer Typenzeichnung bestätigen.
- Nicht modelliert: Punktraster an den Türen (laut W235 zur Taschenseite hin), unten vergrößerte Ecken der Frontscheibe, seitliche Zielanzeigen.
- LED-Anzeigen: Pixelzahl, Ablauf der Texte, Umschaltgeschwindigkeit der Monatsblumen.
