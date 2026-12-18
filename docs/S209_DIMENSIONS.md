# 209系500番台 (Musashino-Linie) – Maße und Quellen

Abgestellter 8-Wagen-Zug auf 留置線 3 (Wunsch des Nutzers, 18.12.2026). Werte in `src/sim/s209.ts`,
`src/sim/s209Front.ts`, `src/sim/s209Side.ts`; Generator `tools/model/s209/`.

Quellen:

- **ja** = ja.wikipedia „JR東日本209系電車“, 主要諸元 (Spalte 拡 = 500・950番台) und Abschnitt 500番台,
  gelesen 18.12.2026.
- **Mod** = Bildschirmfotos des Nutzers aus einem Spiel-Mod (18.12.2026, 20 Bilder: Steuerwagen im Detail,
  übrige Wagen grob). Nur angesehen und ausgemessen; nichts davon liegt im Repo, Logos (JR), Wagennummern
  und Piktogramme sind absichtlich weggelassen.

## Belegt (ja)

| Wert | Maß |
|------|-----|
| 全長 aller Wagen (auch Steuerwagen: „先頭車の全長・車体長を中間車と統一“) | 20 000 mm |
| 車体長 | 19 500 mm |
| 車体幅 (拡幅車体) / 全幅 über die Regenrinnen | 2 950 / 2 966 mm |
| 屋根高さ | 3 670 mm |
| 床面高さ | 1 180 mm |
| 台車中心間距離 (500番台) / 固定軸距 | 13 800 / 2 100 mm |
| Türen | 4 je Seite und Wagen, Teilung 4 940 mm, Höhe 1 850 mm (reihenweit) |
| Fensterhöhe (天地) | 960 mm |
| Klimaanlage auf dem Dach (全高 空調装置上面) | 4 066,5 mm |
| Formation Musashino (8 Wagen) | クハ209 · モハ209 · モハ208 · サハ209 · サハ209 · モハ209 · モハ208 · クハ208 |
| Streifen | ja: Orange + Weiß + Braun, Front nur Orange |

## Gemessen am Mod (PLACEHOLDER, ≈)

Maßstab Seite: Türblätter = 1,85 m über dem Fußboden (≈ 143 px/m), Türteilung 4,94 m; Front: Wagenbreite 2,95 m,
Höhen am Seitenstreifen ausgerichtet.

| Wert | Maß | ID |
|------|-----|----|
| Unterkante Wagenkasten | 0,96 m | `s209-body` |
| Seitenwand senkrecht bis zur Regenrinne | ≈ 3,40 m (Dachbogen: Kante 3,49 m, Radius 0,1 m) | `s209-body` |
| Erste Tür ab Wagenende | 2,34 m wie E231/E235 (Mod 2,44 ± 0,1) | `s209-side` |
| Steuerwagen: Tür am Führerstand | 16,6 m ab hinterem Kastenende (Sechsersitz-Feld davor) | `s209-side` |
| Fenster zwischen Türen / Sechsersitz-Feld / Endfenster | 1,92 / 1,40 / 0,71 m breit; Unterkante 2,00 m | `s209-side` |
| Steg des Senkfensters | 30 % der Breite vom Ende zum Führerstand hin | `s209-side` |
| Streifen oben (Orange) | 3,20–3,36 m | `s209-livery` |
| Streifen unten: Braun / Weiß / Orange | 1,43–1,55 / 1,55–1,59 / 1,59–1,85 m | `s209-livery` |
| Seitliche Zielanzeige | 0,62 × 0,17 m in Wagenmitte im oberen Streifen | `s209-livery` |
| Führerstandstür | 0,6–1,3 m hinter der Front, 1,15–3,09 m hoch, Fenster 0,40 × 0,80 m | `s209-cab-side` |
| Weiße Front (FRP) | reicht 0,4 m (unten) / 0,2 m (oben) an der Seite zurück, Stirn 0,2 m nach hinten geneigt | `s209-front` |
| Schwarzes Fensterfeld | ±1,34 m, 1,95–3,51 m; Frontscheibe 2,22–3,08 m, Anzeigenband darüber | `s209-front` |
| Oranges Frontband / Lampenleiste | 1,52–1,85 m / 1,20–1,49 m (±1,30 m) | `s209-front` |
| Scheinwerfer / Schlusslichter | Mitte ±0,71 / ±0,99 m, 1,345 m hoch, 0,05 m tief eingelassen | `s209-front` |
| Schürze (großer Typ mit Spitze, ab 2009) | Oberkante 0,75 m, Ausschnitt um die Kupplung, Unterkante 0,32 m außen / 0,20 m Mitte | `s209-front` |
| Unterflurkästen, Lüfterkasten auf dem Dach, Antennen | nach Augenmaß | `s209-underfloor`, `s209-roof` |

## Übernommen

- Querschnitt unten (Einzug des Wagenkastens) und Dachrippen wie beim E235 (gleiche Bauart-Familie).
- Klimaanlage, Drehgestelle, Stromabnehmer, Kupplungen vom E235 (Klimaanlage laut Nutzer gleich).
- Farben nach den Mod-Bildern (`s209-livery`).
