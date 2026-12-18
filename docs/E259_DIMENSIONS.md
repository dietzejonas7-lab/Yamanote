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
| Klimaanlage | AU302A unter dem Wagenboden (Dach frei), eine je Wagen | ja |
| Unterflur | SC90A-Wechselrichter auf モハE259, SC89A-SIV auf モハE258, Schraubenkompressor auf den Wagen mit gerader Nummer | ja |
| Drehgestelle | DT77 (Triebwagen), TR262 (Steuerwagen vorn), TR262A (Steuerwagen hinten); Achslenker-Bauart, mit Schlingerdämpfern | ja |
| Innenraum | Decke 2 305 mm über dem Boden, Gepäckablagen ohne Klappen, Rollos; Sitze 2 + 2 drehbar, schwarz mit roten Kopfteilbezügen; Green Car Leder, Wände in Holzoptik, Teppich; Boden Schachbrettmuster | ja |

## Fotos (nur angesehen und ausgemessen, nicht im Repo)

Wikimedia Commons, Kategorie „JR East E259“, abgerufen am 16.12.2026:
`KuroE259-1.jpg`, `MohaE258-1.jpg`, `MohaE259-1.jpg`, `MohaE259-501.jpg` (Seitenansichten),
`JRE Series-E259R-Ne003.jpg`, `JR E259 成田エクスプレス Narita Express 本八幡駅 (20240524) - cropped.jpg`,
`E259系 Ne003編成(新塗装)6両によるしおさい1号銚子行。千葉駅にて.jpg` (Front, neue Farbgebung),
`JRE Series-E259-Ne007.jpg` (Front schräg), `成田エクスプレス連結部分.JPG` (Kupplung zweier Garnituren).

Daraus abgeleitet (≈, `PLACEHOLDER`):
- Kasten weiß, Dach rot ab der Dachschulter (≈ 3,17 m); schwarz von der Fensterunterkante (≈ 2,0 m) bis zur
  Dachschulter (ja Wikipedia, Farbbeschreibung; anfangs als Rahmen bis 3,12 m gelesen), Glas 745 mm hoch
  unten darin.
- Mittelwagen: **eine** Tür je Seite an einem Wagenende, am anderen Ende ein kleines Fenster; Fensterband
  ≈ 3,9 m vom Türende bis ≈ 1,6 m vor dem anderen Ende. Stromabnehmer ≈ 3 m vom Wagenende
  (モハE259-1: einer am Ende ohne Tür; モハE259-501: an beiden Enden).
- Steuerwagen (2. Fassung nach Ausschnitten der Frontfotos Ne010, Ne003, Ne007; Maßstab über die
  Frontbreite 2,95 m und die Türbreite 0,935 m):
  - Hohe Führerstandskanzel: Das Dach steigt ab ≈ 3,5 m vor der Spitze über ≈ 1,4 m an. Ihre Oberkante
    wird als 全高 der Endwagen gelesen, 4 052,5 mm (prüfen); der übrige Wagen ist 3 655 mm hoch.
  - Gesicht fast senkrecht bis zum Scheibenfuß ≈ 3,38 m, darüber neigt es sich in die Kanzel.
  - Übergangstür als Mittelfeld ≈ 1,47 m breit von ≈ 1,1 bis 3,38 m, mit Mittelfuge. Seit 2023 silbern
    (davor schwarz).
  - Frontscheibe zweiteilig, ≈ 3,4–3,97 m, oben gewölbt, drei Wischer.
  - Beiderseits schmale weiße Säulen ≈ 0,14 m; außen daneben die Führerstand-Seitenfenster um die Ecke,
    Unterkante an der Säule ≈ 3,2 m.
  - Scheinwerfer: hohe abgerundete Rechtecke ≈ 0,23 × 0,69 m, Mitte ≈ 2,47 m hoch, ≈ 1,0 m von der Mitte;
    oben eine kleine Lampe, darunter eine große.
  - Unten: weiße Stoßfänger ≈ 0,62–1,02 m, Kupplungsnische mit Elektrokupplung, dunkle Schürze
    ≈ 0,3–0,66 m mit heller Unterkante, sie reicht am weitesten nach vorn.
  - Neue Farbgebung (2023): Dach von der schrägen Rot-Kante über der vorderen Tür bis zur Kanzel
    dunkel-marineblau, die Kanzel ebenso. Bei der alten Farbgebung war dieser Teil weiß.
  - Dahinter Personaltür mit Fenster.

Weitere Commons-Fotos (Dezember 2026, nur angesehen): `JR-EastE259-DT77.jpg`, `Truck TR262A TscE259.jpg`,
`JR-EastE259-AU302A.jpg`, `JR-EastE259-SC90A.jpg`, `JR-EastE259-SC89A.jpg`, `JR-EastE259-MH3124-C1600SN3B.jpg`,
`E259 interior 20091017.JPG`, `Baggage rack E259.jpg`, `Green car (54189074020).jpg`, `259系kei damper.jpg`,
`MohaE258-501.jpg`. Daraus: Wagennummer unten am Kasten (≈ 0,2 m über der Unterkante), Schlingerdämpfer.

## Mod-Screenshots des Nutzers (nur angesehen, nicht im Repo)

20 Bildschirmfotos einer N'EX-Mod (Transport-Fever-Stil, aktuelle Farbgebung), 16.12.2026. Übernommen
wurden nur Formen und die Farbaufteilung; Maße und Lagen bleiben aus den Quellen und Fotos oben (die Mod hat
eine längere Nase, die Türen sitzen dort ≈ 1 m weiter vorn). Übernommen:
- Kanzel: dunkle Kuppel mit runder Hinterkante im roten Dach; schmale weiße Braue; darunter das
  Seitenfenster, nach hinten spitz auslaufend, eine Teilung. Von vorn (Dezember 2026, 2. Vergleich): die
  oberen Ecken sind weiß; vom Seitenfenster sieht man nur ein schmales dunkles „Ohr“ direkt neben dem
  Scheibenrahmen, unten spitz (≈ 3,2 m). Der schmale weiße Steg neben der Frontscheibe schwingt oben nach
  außen und wird zur Braue über dem Seitenfenster. 3. Vergleich (mit dem Frontfoto bei Sakura): die Kanzel
  ist schmaler als der Kasten, eine weiße Schulter läuft um sie herum; das Seitenfenster ist ein langes Band
  auf der Kanzelflanke, von der Ecke vorn (unten spitz) bis fast ans Ende der Kuppel.
- Schulter über den Führerstandstüren hellgrau (≈ #C9C8C0), von der Kanzel bis zum Beginn des
  Fensterbands; das Dach bleibt rot.
- Schwarzes Band von der Fensterunterkante (2,0 m) bis zur roten Schulter (≈ 3,17 m), Glas unten im Band;
  darüber am Türende die LED-Zielanzeige mit zwei Lämpchen (rot, weiß). Fensterlose Wagenenden im
  Bandbereich hellgrau, darin „SERIES E259“ (クロ) bzw. „E259“; „JR“ unter dem Band am Feldanfang,
  Wagennummer klein weiter zur Wagenmitte; auf der Front „SERIES“ über großem „E259“, unten rechts „JR“ und
  die Garniturnummer. Alles selbst als Formen gezeichnet (`tools/model/e259/lettering.ts`).
- Scheinwerfer (Nahaufnahmen 78/79): fünfeckige Vertiefung mit schrägen dunklen Wänden, oben und außen
  breiter; innere Kante lang und senkrecht, äußere neigt sich nach unten leicht nach außen, Unterkante fällt
  zur Mitte (≈ 0,2 m). Zwei runde Lampen übereinander (die untere größer, Mitten bei ≈ 27 % und 56 % der
  Höhe von oben), je dunkler Ring, verchromter Reflektor, Birne in der Mitte. Darunter ein Keil aus roten
  LED-Punkten: Reihen innen bündig, nach unten kürzer, die Schräge parallel zur Unterkante.
- Mittelfeld (Übergangstür) dunkler als der Edelstahl, oben ein heller Streifen über einem Knick, unten
  in der Mitte eine Kerbe über der Kupplung; auf den weißen Wangen die Oberkante eines Stoßfänger-Wulsts.
- Unter der Front (Formen aus der Mod, Höhen aus dem Foto bei Sakura,
  `JRE E259 between Sakura and Monoi 2024-09-22 2.jpg`, Maßstab über Schriftunterkante und Schienen):
  zwischen den Puffern eine offene, dunkle Kupplungsöffnung (±0,6 m) mit großem Kupplungskopf und gestufter
  Elektrokupplung darunter; weiße Puffer (≈ 0,42–0,90 m), darunter über die ganze Breite ein schwarzes Band
  (≈ 0,26–0,42 m) und eine weiße Lippe (≈ 0,18–0,26 m). Die Fronten neigen sich unten vor, alle Kanten
  steigen nach außen und um die Ecke an (von vorn eine U-Form), seitlich läuft die Schürze als Keil aus.
  Zwischen Puffern und Kasten eine dunkle Fuge.
- Türen mit runden Ecken, Fenster ≈ 0,46 × 1,0 m (Personaltür ≈ 0,34 × 0,58 m).
- Faltenbalg über die volle Breite, Wagenenden leicht abgerundet.
- Dach der Steuerwagen: zwei schwarze Antennen hinter der Kanzel, graue Pilzantennen paarweise, ein Kasten.
- Durch die Fenster sichtbare Sitze (schwarz, rote Kopfteilbezüge); Unterflur braune Kästen mit Fugen,
  Griffen und Lüftungsgittern, Drehgestelle dunkel; Wagennummer unten am Kasten; Schilder neben der Tür
  (Rauchverbot und grünes Schild nebeneinander, darunter beim Green Car das Kleeblatt).

Nicht belegt (Platzhalter): Drehzapfenabstand, Form und Länge der Nase, Kastenunterkante,
Höhe des schwarzen Bands, Türhöhe und Türfenster, Fensterteilung, Lage der Stromabnehmer,
Unterflurgeräte, genaue Farbtöne, Größe und Lage der Beschriftung. Schriftzüge und Zeichen sind eigene
Zeichnungen in der Art des Vorbilds, keine Kopie von Logos oder Schriftdateien.
