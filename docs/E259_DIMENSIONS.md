# E259 (Narita Express) – Maße und Quellen

Quellen: Wikipedia ja „JR東日本E259系電車“ (Infobox und Text) und en „E259 series“, gelesen am 16.12.2026.
Werte in `src/sim/e259.ts`. Was nicht in den Quellen steht, ist dort als `PLACEHOLDER` markiert
(Liste in `docs/OPEN_QUESTIONS.md`, Kennungen `e259-*`).

| Größe | Wert | Quelle |
|---|---|---|
| Wagen | 6 je Garnitur, 4M2T; zwei Garnituren fahren als 12-Wagen-Zug | ja, en |
| Wagenreihung (1 = Tokio-Seite) | 1 クハE258 · 2 モハE258 · 3 モハE259 (1 Stromabnehmer) · 4 モハE258-500 · 5 モハE259-500 (2 Stromabnehmer, einer Reserve) · 6 クロE259 (Green Car) | ja 編成表 |
| 全長 | Endwagen 21 430 mm, Mittelwagen 20 500 mm; 編成長 124,86 m | ja Infobox |
| 車体長 | Endwagen 21 000 mm (ja Text), Mittelwagen 20 m (en) | ja, en |
| 車体幅 | 2 946 mm (最大幅 Endwagen 2 976 mm) | ja, en |
| 屋根高さ | 3 655 mm | ja |
| 全高 | 4 052,5 mm (Endwagen), 4 025 mm (Mittelwagen) – ob mit gesenktem Stromabnehmer, offen | ja |
| Stromabnehmer | PS33D, Einholm, 折り畳み高さ 3 980 mm | ja |
| 床面高さ | 1 140 mm | ja |
| Raddurchmesser, Achsabstand | 860 mm, 2 100 mm (gleich wie E235 → Drehgestell des E235-Generators) | en |
| Fenster | Fensterband (連続窓), Fensterhöhe 745 mm | ja |
| Türen | einflügelig, 935 mm breit; je Seite 2 (Normalwagen), 1 (Green Car); Einstiege an den Wagenenden | ja |
| Sitzabstand | Normal 1 020 mm (ja; en 1 030 mm), Green 1 160 mm | ja, en |
| Sitzplätze | 1: 40 · 2–4: 56 · 5: 54 · 6: 28 | ja |
| Front | hoher Führerstand, Übergangstür in der Mitte (automatischer Faltenbalg), Frontscheibe dreidimensional gewölbt, drei Wischer | ja |
| Farben | Weiß (ポーラホワイト), Fensterbereich schwarz (コズミックブラック) von der Fensterunterkante bis zur Dachschulter, Dach rot (ホリゾンタルカーマイン); seit 2023 Übergangstür silbern, Schriftzug „SERIES E259“ | ja |
| Klimaanlage | AU302A unter dem Wagenboden (Dach frei) | ja |

## Fotos (nur angesehen und ausgemessen, nicht im Repo)

Wikimedia Commons, Kategorie „JR East E259“, abgerufen am 16.12.2026:
`KuroE259-1.jpg`, `MohaE258-1.jpg`, `MohaE259-1.jpg`, `MohaE259-501.jpg` (Seitenansichten),
`JRE Series-E259R-Ne003.jpg`, `JR E259 成田エクスプレス Narita Express 本八幡駅 (20240524) - cropped.jpg`,
`E259系 Ne003編成(新塗装)6両によるしおさい1号銚子行。千葉駅にて.jpg` (Front, neue Farbgebung),
`JRE Series-E259-Ne007.jpg` (Front schräg), `成田エクスプレス連結部分.JPG` (Kupplung zweier Garnituren).

Daraus abgeleitet (≈, `PLACEHOLDER`):
- Kasten weiß, Dach rot ab der Dachschulter (≈ 3,17 m); kein schwarzes Band, schwarz ist nur der Rahmen
  des Fensterbands (≈ 2,0–3,12 m), Glas 745 mm hoch darin.
- Mittelwagen: **eine** Tür je Seite an einem Wagenende, am anderen Ende ein kleines Fenster; Fensterband
  ≈ 3,9 m vom Türende bis ≈ 1,6 m vor dem anderen Ende. Stromabnehmer ≈ 3 m vom Wagenende
  (モハE259-1: einer am Ende ohne Tür; モハE259-501: an beiden Enden).
- Steuerwagen: hoher Führerstand. Mittelsäule ≈ 1,3 m breit mit Übergangstür (unten bis ≈ 0,9–1,0 m) und
  darüber der Frontscheibe (≈ 3,0–3,5 m), dunkle Blende darüber; gerundete weiße „Schultern“ mit senkrecht
  ovalen Scheinwerfern (≈ 1,9–2,5 m, ≈ 0,9 m von der Mitte); Führerstand-Seitenfenster um die oberen Ecken.
  Unten weiße Stoßfänger, schwarze Nische mit Kupplung, dunkle Lippe (≈ 0,15–0,4 m).
  Dach über dem Führerraum weiß, das Rot endet schräg über der vorderen Tür; dahinter Personaltür mit
  Fenster und hoch liegendes Seitenfenster.

Nicht belegt (Platzhalter): Drehzapfenabstand, Form und Länge der Nase, Kastenunterkante,
Höhe des schwarzen Bands, Türhöhe und Türfenster, Fensterteilung, Lage der Stromabnehmer,
Unterflurgeräte, genaue Farbtöne. Logo und Schriftzüge sind nicht nachgebildet (fremde Marke).
