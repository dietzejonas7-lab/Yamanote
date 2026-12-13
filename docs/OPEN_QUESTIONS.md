# Offene Fragen

Jede fehlende oder unsichere Angabe steht hier mit dem gesetzten Platzhalter.
Im Code markiert mit `// PLACEHOLDER(<id>)`. Erledigte Einträge nach unten in „Geklärt“ verschieben.

## Offen – Platzhalter im Code

| ID | Was fehlt | Gesetzter Wert | Wo | Wie klären |
|----|-----------|----------------|----|------------|
| `cab-eye-position` | Augenposition des Triebfahrzeugführers (E235): Höhe über Schienenoberkante, seitlicher Versatz (Fahrersitz links?), Abstand hinter der Zugspitze | Höhe 2,4 m, mittig, 1,5 m hinter der Zugspitze | `src/sim/e235.ts` | Bekannt: Fahrgastraum-Fußboden 1,13 m, Pultgeräte 1,41 m hoch (vermutlich über dem Führerstandsboden), Anzeigen 50° geneigt (`docs/E235_DIMENSIONS.md`). Es fehlt die Höhe des Führerstandsbodens. Referenzfotos `reference/e235/` |
| `bogie-spacing` | Drehzapfenabstand des E235 (Abstand der Drehgestellmitten) und Abstand Zugspitze – erstes Drehgestell (der Steuerwagen kann vorn länger sein) | 13,8 m (üblich bei JR-East-20-m-Wagen); erstes Drehgestell (20,0 − 13,8)/2 = 3,1 m hinter der Zugspitze | `src/sim/e235.ts` | Steht nicht in Wikipedia (ja) zu E235, E233 und E231 (geprüft 13.12.2026); JR-East-Typenblatt/Fachliteratur, Fotos der Seitenansicht |
| `alignment-tolerance` | Wie genau OSM die Gleislage wiedergibt; davon hängt ab, welche kleinen Bögen echt sind | Trasse darf höchstens 1,5 m von jedem OSM-Knoten abweichen (erreicht: max. 1,00 m, RMS 0,26 m) | `tools/lib/alignment.ts` | Luftbild/PLATEAU, Fotos aus dem Führerstand (gerade oder Bogen?), Gleispläne |
| `min-curve-radius` | Kleinster Bogenhalbmesser der Strecke | Anpassung nutzt keine Bögen unter 200 m (sonst werden OSM-Knicke zu Mini-Bögen); kleinster angepasster Radius 304 m bei s ≈ 2350 | `tools/lib/alignFit.ts` | JR-Angaben, Gleispläne; kurze Bögen mit R ≈ 300 m bei s ≈ 2350 und 2980–3030 mit Fotos prüfen (evtl. nur Knicke in OSM) |
| `viaduct-height` | Höhe der Schienenoberkante über Straßenniveau Tokyo–Akihabara (Höhenprofil y(s)); OSM hat nur `layer`/`bridge=viaduct` | 8 m überall, Schienenoberkante waagerecht | `src/world/trackConstants.ts`, `src/world/trackPath.ts` | GSI-Höhenmodell + PLATEAU, Fotos |
| `train-load` | Besetzung (Fahrgastmasse) | leer: 0 kg zusätzlich zu 340,8 t | `src/sim/e235.ts` | später Spielmechanik (Tageszeit); Anfahr- und Bremswerte gelten lastunabhängig (Lastausgleich angenommen) |
| `e235-traction` | Zugkraftkennlinie des E235: bis zu welcher Geschwindigkeit volle Anfahrbeschleunigung, Leistung darüber, Wirkung der Stufen P1–P4 | 3,0 km/h/s bis zur Leistungsgrenze, darüber konstante Leistung = Nennleistung 24 × 140 kW = 3,36 MW (ergibt 0→80 km/h in ~34 s); Stufen anteilig n/5 | `src/sim/e235.ts`, `src/sim/train.ts` | Zugkraftdiagramm (Fachliteratur, JR-East-Angaben), Führerstandsvideo mit Tacho + Stufenanzeige |
| `e235-brake` | Notbremse (EB) und Abstufung B1–B7 | B1–B7 linear bis 4,2 km/h/s, EB = 4,2 km/h/s (Wikipedia nennt nur einen Wert) | `src/sim/e235.ts`, `src/sim/train.ts` | JR-East-Angaben, Fachliteratur |
| `control-response` | Wie schnell Zugkraft/Bremse dem Fahrschalter folgen | Verzögerung 1. Ordnung, Zeitkonstante 0,5 s | `src/sim/e235.ts` | Führerstandsvideo (Stufe → Beschleunigung), Fachliteratur |
| `running-resistance` | Fahrwiderstand des E235 (Laufwiderstand + Luftwiderstand) | 0,01 m/s² + 4,8·10⁻⁵·v² (≈ 0,14 km/h/s bei 90 km/h) | `src/sim/e235.ts` | Widerstandsformel aus Fachliteratur für 20-m-Wagen; Auslaufversuch aus Video |
| `viaduct-deck` | Viaduktquerschnitt (Breite für alle Gleise, Dicke, Brüstungen) | 4 m breite Platte nur unter unserem Gleis | `src/world/trackConstants.ts` | PLATEAU, Fotos (Phase 5) |
| `track-profile` | Schienenprofil (50N oder 60 kg?), Schwellenmaße und -abstand, Oberbau auf dem Viadukt (Schotter oder feste Fahrbahn?) | Kopf 65 mm, Schiene 150 mm hoch, Schwelle 2,0 × 0,24 × 0,17 m, Abstand 0,6 m | `src/world/trackConstants.ts` | Fotos vom Gleis an den Bahnsteigen; JR-East-Oberbau |
| `stop-marker-11` | Halteposition der Zugspitze für 11 Wagen (Haltetafel „11“), Aussehen und Ort der Tafel | Zug mittig auf dem OSM-Bahnsteig, Zugspitze aber mind. 5 m vor Bahnsteigende (Tokyo 1622,1 · Kanda 2813,4 · Akihabara 3610,2; OSM-Haltepunkte lagen in Bahnsteigmitte). Gelbe Tafel 0,45 m auf 1,6-m-Pfosten, 0,6 m hinter der Kante, neben dem Führerplatz | `src/world/stopPositions.ts`, `src/world/platforms.ts` | Fotos der Haltetafeln vom Bahnsteig oder aus dem Führerstand |
| `platform-height` | Bahnsteighöhe über Schienenoberkante | 1,1 m (E235-Fußboden 1,13 m) | `src/world/platformOutline.ts` | Fotos (Spalt/Stufe an der Tür), JR-East-Angaben |
| `platform-edge-offset` | Abstand Bahnsteigkante – Gleismitte. OSM: 1,0–3,2 m entlang unseres Gleises, zu ungenau | 1,5 m; OSM-Umrisspunkte näher als 3,5 m am Gleis werden auf diese Kante gesetzt, die Kante folgt dem Gleis | `src/world/platformOutline.ts` | Norm/JR-Angabe (Abstand bei 1067 mm Spur), Fotos |
| `platform-length` | Echte Bahnsteiglängen. OSM: Tokyo 3/4 232 m, Kanda 3/4 207 m, Akihabara 1/2 187 m – Kanda und Akihabara wären kürzer als der 220-m-Zug | OSM-Umriss als Graubox | `src/world/platforms.ts` | Luftbild/PLATEAU, Fotos der Bahnsteigenden, Bahnhofspläne |
| `e235-body-section` | Wagenkastenquerschnitt: Unterkante der Seitenwand, Dachwölbung, Rundung Seitenwand–Dach | auf Foto C4 abgemessen: Unterkante 1,0 m, Dachkante von der Seite 3,41 m; Dach als Kreisbogen durch 3,62 m, Rundung 0,15 m (Modellwahl); Einzug unten (裾絞り) auf U2 abgemessen (`SIDE_TAPER_M`, ±1 cm) | `src/sim/e235Body.ts`, `tools/model/profile.ts` | eigene Fotos schräg von vorn/oben, Typenzeichnung |
| `door-height` | Lichte Höhe der Fahrgasttüren | sichtbare Türblätter auf Foto C4: 1,13–2,97 m → 1,84 m | `src/sim/e235Body.ts` | eigene Fotos, JR-East-Angaben |
| `e235-colors` | Farben am Zug: Edelstahl, Grün der Folie (黄緑6号, Munsell 7.5GY 6.5/7.8 → sRGB #7BAB4F laut Wikipedia ja „黄緑6号“), Schwarz an der Front, Dach, Unterflur, Drehgestelle | Grün #7BAB4F, Edelstahl #B4B8BC, alle anderen geschätzt; glatte Farben ohne Textur. Die Nutzerfotos U1/U2 zeigen ein kräftigeres Gelbgrün (#72C046–#8ADB68 je nach Licht) | `src/sim/e235Body.ts`, `tools/model/materials.ts` | Fotos bei bewölktem Licht, Vergleich mit Farbtafel |
| `e235-side-layout` | Fenster, Türblätter, grüne Felder, Führerstandstür und -fenster, Türen im Steuerwagen | auf den Fotos C2/C4 abgemessen (≈ ±3 cm, Liste in `docs/E235_DIMENSIONS.md`); Eckenradius der Fenster 0,06 m geschätzt | `src/sim/e235Side.ts`, `src/sim/e235Body.ts` | eigene Seitenfotos (gerade von der Seite), Bahnsteigtür-Abstände |
| `e235-front-geometry` | Front: Tiefe (Wölbung, Neigung der Scheibe), Rundung der senkrechten Kanten, Tiefe und Profil der Rinne unter dem Punktraster, Lage der Schürze, Kupplungshöhe, Wischer | Umriss und Aufteilung auf dem Nutzerfoto U2 abgemessen (≈ ±3 cm, `docs/E235_DIMENSIONS.md`); Front flach und senkrecht, Kante R 0,04 m, Rinne 0,08 m tief (Richtung laut Nutzer: nach innen), Schürze 0,1 m zurück, Kupplung 0,88 m (Maßstab) | `src/sim/e235Front.ts`, `tools/model/front.ts` | Foto genau von der Seite auf die Front, Typenzeichnung |
| `e235-bogie` | Raddurchmesser, Achsabstand, Form der Drehgestelle DT80/TR264 | 860 mm, 2 100 mm (üblich bei JR East), Rahmen vereinfacht | `src/sim/e235Equipment.ts`, `tools/model/bogie.ts` | Fachliteratur, eigene Fotos der Drehgestelle |
| `e235-roof-equipment` | Klimagerät AU737 (Breite, Höhe, Lage), Lage und Kopfbreite des Stromabnehmers PS33H | Klima 5,06 × 2,2 m, oben 4,0 m, mittig; Stromabnehmer über der Drehgestellmitte am Ende zu Wagen 1, Kopf 1,7 m breit | `src/sim/e235Equipment.ts`, `tools/model/roof.ts` | Fotos von oben (Brücke über dem Gleis), Fachliteratur |
| `e235-underfloor` | Unterflurgeräte je Wagentyp, Faltenbalg | Kästen in typischer Anordnung (Trieb-/Beiwagen), Balg 1,2 m breit bis 3,05 m | `src/sim/e235Equipment.ts`, `tools/model/underfloor.ts` | eigene Fotos von der Seite (tief), Fachliteratur |
| `e235-led-display` | Inhalt der Zielanzeige vorn (bis Schritt 7) | schlichtes grünes Leuchtband ohne Text | `tools/model/materials.ts` | Schritt 7, eigene Nahaufnahmen |
| `stop-tolerance` | Türzeiten, Haltezeit und Bewertungsstufen (Spielwerte, GAMEPLAY). Die Haltetoleranz selbst ist echt: ±0,35 m (Türweite 1 300 mm, Bahnsteigtür 2 000 mm; Wikipedia (ja) E231系 500番台, newswitch.jp/p/15994; seit Dez. 2026 im Spiel, Entscheidung des Nutzers) | Bewertung ≤ 10 cm Perfekt, ≤ 20 cm Gut, ≤ 35 cm OK; mehr als 35 cm vorbei = überfahren (kein Zurücksetzen); Türen öffnen nach 2 s, 15 s offen, 4 s Schließen; Zugkraft gesperrt bis „戸閉“ | `src/sim/stopTracker.ts` | Türzeiten/Haltezeit: Fahrplan/Beobachtung; Vorgehen beim Überfahren (Zurücksetzen mit Erlaubnis?) |

## Offen – noch ohne Code

| ID | Was fehlt | Vorgesehener Platzhalter | Wie klären |
|----|-----------|--------------------------|------------|
| `led-matrix-res` | Pixelauflösung der Vollfarb-LED-Anzeigen vorn/hinten | wird bei Phase 2 gesetzt | Nahaufnahmen der Anzeige, Pixel zählen |
| `flower-switch-speed` | Geschwindigkeit, ab der das Zugende auf die Monatsblume umschaltet | wird bei Phase 2 gesetzt | Video/Beobachtung am Bahnsteig |

## Zu prüfen (Angaben aus dem Projektkontext, markiert „prüfen“)

| ID | Angabe | Wie prüfen |
|----|--------|------------|
| `check-tokyo-chuo-level` | Chūō-Rapid (Gleis 1–2) auf eigener erhöhter Ebene | OSM `layer`/`level`, Fotos |
| `check-e235-notches` | Fahrschalter P1–P5, N, B1–B7, EB (so in `src/sim/e235.ts` gesetzt); Einhebel: vom Fahrer weg drücken = Bremse, zu sich ziehen = Fahrt (so im HUD-Hebel: oben EB, unten P5). Indizien: E233 hat einen Einhebel-Fahrschalter für die linke Hand, E235 übernimmt die Führerstandsaufteilung des E233; E231 hat 5 Fahrstufen und 7 Handbremsstufen (Wikipedia ja, 13.12.2026); Commons-Foto eines E235-1000 zeigt den Hebel links | Führerstandsfotos der 0er in `reference/e235/` (Stufenbeschriftung) |
| `check-e235-doors` | Türmitten der Mittelwagen 2 340 · 7 280 · 12 220 · 17 160 mm ab Wagenkastenende (Abstand 4 940 mm wie E233, Lage aus E231-500 abgeleitet; so in `src/sim/e235Body.ts`); Wagen 10 eine Tür um ≈ 690 mm versetzt. Foto C2 bestätigt den Abstand (Wagenenden auf 2 px getroffen); Steuerwagen auf Foto C4: Türen 2–4 wie im Mittelwagen, Tür 1 3,66 m vor Tür 2 (`src/sim/e235Side.ts`) | Fotos der Seitenansicht, Bahnsteigtür-Abstände; Details in `docs/E235_DIMENSIONS.md` |
| `check-tokyo-kanda-alignment` | Strecke Tokyo–Kanda: OSM zeigt keine Gerade, sondern zwei S-Verschwenkungen von je etwa 5° (s ≈ 1565–1855 und 1884–2063, seitlicher Versatz insgesamt rund 20 m) und kleinere Bögen bei s ≈ 2150–2355; eine einzige Gerade läge bis 5,5 m neben OSM. Der Nutzer vermutet eine schnurgerade Strecke | Führerstandsvideo/Fotos (sieht man die Verschwenkungen?), Luftbild |

## Geklärt

| ID | Ergebnis | Quelle |
|----|----------|--------|
| `check-track-order` | Bestätigt an allen drei Bahnhöfen (West → Ost): Tokyo Chūō 1 · Bst 1/2 · Chūō 2 · KT 3 · Bst 3/4 · **Y 4 (innen)** · Y 5 · Bst 5/6 · KT 6 · Tōkaidō 7; Kanda Chūō · Bst 5/6 · Chūō · KT · Bst 3/4 · **Y innen** · Y außen · Bst 1/2 · KT; Akihabara KT · Bst 1/2 · **Y innen** · Y außen · Bst 3/4 · KT | OSM 13.12.2026, Querschnitte aus `npm run topview` |
| `check-platform-side` | Bahnsteig links in Fahrtrichtung an Tokyo 3/4, Kanda 3/4, Akihabara 1/2; Gleisnummern 4/3/2 stimmen mit `ref` der Bahnsteige bzw. `railway:track_ref` überein | OSM 13.12.2026 (`npm run build-world`) |
| `check-e235-vmax` | Streckenhöchstgeschwindigkeit 90 km/h auf allen Innenring-Ways zwischen Yūrakuchō und Okachimachi | OSM `maxspeed=90` |
| `e235-body` | Wagenkasten: Kupplungsebenen 20 000 mm, Wagenkasten 19 570 (Steuerwagen) / 19 500 mm, Breite 2 950 mm, Höhe 3 620 mm (Stromabnehmer gesenkt 3 950 mm), Fußboden 1 130 mm, Seitenwand senkrecht; Liste in `docs/E235_DIMENSIONS.md` | Wikipedia (ja) „JR東日本E235系電車“, (en) „E235 series“, (ja) „JR東日本E233系電車“, gelesen 13.12.2026 |
| `check-e235-performance` | Bestätigt: 起動加速度 3,0 km/h/s, 減速度 4,2 km/h/s, 最高運転速度 90 km/h (設計最高速度 120 km/h), 編成重量 340,8 t (6M5T), 主電動機 MT79 140 kW × 4 je Triebwagen | Wikipedia (ja) „JR東日本E235系電車“, Infobox 0番台, gelesen 13.12.2026 |
