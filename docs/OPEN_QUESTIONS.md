# Offene Fragen

Jede fehlende oder unsichere Angabe steht hier mit dem gesetzten Platzhalter.
Im Code markiert mit `// PLACEHOLDER(<id>)`. Erledigte Einträge nach unten in „Geklärt“ verschieben.

## Offen – Platzhalter im Code

| ID | Was fehlt | Gesetzter Wert | Wo | Wie klären |
|----|-----------|----------------|----|------------|
| `cab-eye-height` | Augenhöhe des Triebfahrzeugführers über Schienenoberkante (E235, sitzend) | 2,4 m | `src/main.ts` | Fußbodenhöhe Führerstand + Sitz-/Augenhöhe aus Fotos/Zeichnung; Referenzfotos `reference/e235/` |
| `track-profile` | Schienenprofil (50N oder 60 kg?), Schwellenmaße und -abstand, Schotter-/Fahrbahnhöhe auf dem Viadukt | Kopf 65 mm, Schiene 150 mm hoch, Schwelle 2,0 × 0,24 × 0,17 m, Abstand 0,6 m | `src/world/placeholderTrack.ts` (nur Gerüst) | Fotos vom Gleis an den Bahnsteigen; JR-East-Oberbau (Feste Fahrbahn auf dem Viadukt?) |

## Offen – noch ohne Code

| ID | Was fehlt | Vorgesehener Platzhalter | Wie klären |
|----|-----------|--------------------------|------------|
| `led-matrix-res` | Pixelauflösung der Vollfarb-LED-Anzeigen vorn/hinten | wird bei Phase 2 gesetzt | Nahaufnahmen der Anzeige, Pixel zählen |
| `flower-switch-speed` | Geschwindigkeit, ab der das Zugende auf die Monatsblume umschaltet | wird bei Phase 2 gesetzt | Video/Beobachtung am Bahnsteig |
| `viaduct-height` | Höhe der Schienenoberkante über Gelände Tokyo–Akihabara | wird in Phase 1 Schritt 4 gesetzt | GSI-Höhenmodell + PLATEAU, OSM `layer`/`bridge`, Fotos |

## Zu prüfen (Angaben aus dem Projektkontext, markiert „prüfen“)

| ID | Angabe | Wie prüfen |
|----|--------|------------|
| `check-track-order` | Gleisanordnung West → Ost: KT nord · Insel · Y innen · Y außen · Insel · KT süd (alle drei Bahnhöfe) | OSM-Gleise + Bahnsteige in der Debug-Draufsicht (Phase 1 Schritt 3) |
| `check-platform-side` | Bahnsteig links in Fahrtrichtung (Tokyo 4, Kanda 3, Akihabara 2) | folgt aus `check-track-order`; Fotos |
| `check-tokyo-chuo-level` | Chūō-Rapid (Gleis 1–2) auf eigener erhöhter Ebene | OSM `layer`/`level`, Fotos |
| `check-e235-notches` | Fahrschalter P1–P5, N, B1–B7, EB | Führerstandsfotos `reference/e235/` |
| `check-e235-performance` | Anfahrbeschleunigung 3,0 km/h/s, max. Betriebsbremse 4,2 km/h/s | JR-East-Angaben / Wikipedia (ja) E235系 |
| `check-e235-vmax` | Höchstgeschwindigkeit im Yamanote-Betrieb 90 km/h | Wikipedia (ja) 山手線, Streckenhöchstgeschwindigkeit |

## Geklärt

_(noch nichts)_
