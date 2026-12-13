# Offene Fragen

Jede fehlende oder unsichere Angabe steht hier mit dem gesetzten Platzhalter.
Im Code markiert mit `// PLACEHOLDER(<id>)`. Erledigte Einträge nach unten in „Geklärt“ verschieben.

## Offen – Platzhalter im Code

| ID | Was fehlt | Gesetzter Wert | Wo | Wie klären |
|----|-----------|----------------|----|------------|
| `cab-eye-position` | Augenposition des Triebfahrzeugführers (E235): Höhe über Schienenoberkante, seitlicher Versatz (Fahrersitz links?), Abstand zur Zugspitze | Höhe 2,4 m, mittig, an der Zugspitze | `src/main.ts` | Fußbodenhöhe Führerstand + Sitz-/Augenhöhe aus Fotos/Zeichnung; Referenzfotos `reference/e235/` |
| `viaduct-height` | Höhe der Schienenoberkante über Straßenniveau Tokyo–Akihabara (Höhenprofil y(s)); OSM hat nur `layer`/`bridge=viaduct` | 8 m überall, Schienenoberkante waagerecht | `src/world/trackConstants.ts`, `src/world/trackPath.ts` | GSI-Höhenmodell + PLATEAU, Fotos |
| `viaduct-deck` | Viaduktquerschnitt (Breite für alle Gleise, Dicke, Brüstungen) | 4 m breite Platte nur unter unserem Gleis | `src/world/trackConstants.ts` | PLATEAU, Fotos (Phase 5) |
| `track-profile` | Schienenprofil (50N oder 60 kg?), Schwellenmaße und -abstand, Oberbau auf dem Viadukt (Schotter oder feste Fahrbahn?) | Kopf 65 mm, Schiene 150 mm hoch, Schwelle 2,0 × 0,24 × 0,17 m, Abstand 0,6 m | `src/world/trackConstants.ts` | Fotos vom Gleis an den Bahnsteigen; JR-East-Oberbau |

## Offen – noch ohne Code

| ID | Was fehlt | Vorgesehener Platzhalter | Wie klären |
|----|-----------|--------------------------|------------|
| `led-matrix-res` | Pixelauflösung der Vollfarb-LED-Anzeigen vorn/hinten | wird bei Phase 2 gesetzt | Nahaufnahmen der Anzeige, Pixel zählen |
| `flower-switch-speed` | Geschwindigkeit, ab der das Zugende auf die Monatsblume umschaltet | wird bei Phase 2 gesetzt | Video/Beobachtung am Bahnsteig |
| `platform-length` | Echte Bahnsteiglängen. OSM-Umrisse entlang unseres Gleises: Tokyo 3/4 232 m, Kanda 3/4 207 m, Akihabara 1/2 187 m – Kanda und Akihabara wären kürzer als der 220-m-Zug, die OSM-Umrisse sind also ungenau | OSM-Umriss (Graubox in Schritt 7) | Luftbild/PLATEAU, Fotos der Bahnsteigenden, Bahnhofspläne |
| `platform-edge-offset` | Abstand Bahnsteigkante – Gleismitte. OSM: 1,06–1,99 m (am Halt 1,6–2,8 m); der 2,95 m breite Wagen braucht mind. ~1,5 m | wird in Schritt 7 gesetzt | Norm/JR-Angabe, Fotos |
| `stop-marker-11` | Halteposition der Zugspitze für 11 Wagen (Haltetafel „11“). Die OSM-Haltepunkte liegen etwa in Bahnsteigmitte (Tokyo s=1505 bei Bahnsteig 1396–1628) | wird in Schritt 7 gesetzt | Fotos der Haltetafeln vom Bahnsteig oder aus dem Führerstand |

## Zu prüfen (Angaben aus dem Projektkontext, markiert „prüfen“)

| ID | Angabe | Wie prüfen |
|----|--------|------------|
| `check-tokyo-chuo-level` | Chūō-Rapid (Gleis 1–2) auf eigener erhöhter Ebene | OSM `layer`/`level`, Fotos |
| `check-e235-notches` | Fahrschalter P1–P5, N, B1–B7, EB | Führerstandsfotos `reference/e235/` |
| `check-e235-performance` | Anfahrbeschleunigung 3,0 km/h/s, max. Betriebsbremse 4,2 km/h/s | JR-East-Angaben / Wikipedia (ja) E235系 |

## Geklärt

| ID | Ergebnis | Quelle |
|----|----------|--------|
| `check-track-order` | Bestätigt an allen drei Bahnhöfen (West → Ost): Tokyo Chūō 1 · Bst 1/2 · Chūō 2 · KT 3 · Bst 3/4 · **Y 4 (innen)** · Y 5 · Bst 5/6 · KT 6 · Tōkaidō 7; Kanda Chūō · Bst 5/6 · Chūō · KT · Bst 3/4 · **Y innen** · Y außen · Bst 1/2 · KT; Akihabara KT · Bst 1/2 · **Y innen** · Y außen · Bst 3/4 · KT | OSM 13.12.2026, Querschnitte aus `npm run topview` |
| `check-platform-side` | Bahnsteig links in Fahrtrichtung an Tokyo 3/4, Kanda 3/4, Akihabara 1/2; Gleisnummern 4/3/2 stimmen mit `ref` der Bahnsteige bzw. `railway:track_ref` überein | OSM 13.12.2026 (`npm run build-world`) |
| `check-e235-vmax` | Streckenhöchstgeschwindigkeit 90 km/h auf allen Innenring-Ways zwischen Yūrakuchō und Okachimachi | OSM `maxspeed=90` |
