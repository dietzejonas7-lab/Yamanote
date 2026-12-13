# Fortschritt

Sitzungsstart: diese Datei zuerst lesen. Sitzungsende: aktualisieren.

## Stand

Phase 1, Schritt 1 (Projektgerüst) fertig – siehe `docs/PHASE1.md`.

## Fertig

- Projektgerüst: Vite 8 + TypeScript 7 + Three.js r187, Vitest.
- Vollbild-Start im Hochformat (Antippen → Fullscreen + Orientation-Lock), PWA-Manifest mit
  eigenen Icons (`npm run icons`), `display: fullscreen`. Kein Service Worker (absichtlich, damit
  jede neue Pages-Version sofort ankommt).
- Renderer mit `devicePixelRatio` ≤ 2, fester Zeitschritt 1/60 s mit Interpolation
  (`src/sim/fixedStep.ts`, getestet), Debug-HUD (fps, DPR, Auflösung, s).
- Platzhalter-Gleis (gerade, 1 km nach Norden) mit Test-Fahrt 36 km/h – nur Gerüst.
- GitHub-Actions-Workflow: Typecheck, Tests, Build bei PRs; bei Push auf `main` zusätzlich
  Deploy auf GitHub Pages.
- Hilfsskripte: `npm run shot -- <s…>` (Screenshots nach `shots/`, benötigt vorher `npm run build`),
  `npm run thumbs [-- <ordner>]` (Referenzfotos → `reference/**/thumbs/`, 640 px).
- `CLAUDE.md` mit dem Projektkontext.

## Als Nächstes

- Phase 1, Schritt 2: `src/geo/origin.ts` + ENU-Projektion, `tools/fetch-osm.ts` (Overpass).

## Offene Probleme

- **Overpass**: `https://overpass-api.de` bricht in der Cloud-Umgebung beim TLS-Handshake ab
  (Connection reset), obwohl der Netzwerkzugang uneingeschränkt ist. Entscheidung des Nutzers:
  Abruf über `http://overpass-api.de`.
- **GitHub Pages**: Das Repo war privat (Pages bräuchte dann GitHub Pro). Der Nutzer stellt es auf
  öffentlich; danach Pages mit Quelle „GitHub Actions“ aktivieren (falls noch nicht geschehen).
- Die Action-Versionen im Workflow (checkout v5, setup-node v5, upload-pages-artifact v4,
  deploy-pages v4) sind beim ersten Lauf zu prüfen.
