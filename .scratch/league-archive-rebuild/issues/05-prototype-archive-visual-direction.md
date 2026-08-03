# Prototype league-archive visual direction

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: prototype
Status: resolved

## Question

What should the polished league-archive look and feel like — enough concrete UI (rough screens or coded stub) to react to: home/championship storytelling, season standings, Owner career — on Tailwind/shadcn primitives but not B2B admin chrome; PT-BR copy OK in the mock?

## Assets

- Throwaway prototype: [prototype-archive-visual/](../prototype-archive-visual/) — `npm run dev` → http://localhost:5179/?variant=A|B|C
  - **A — Crônica do campeão**: full-bleed champ hero + vertical title timeline; season/career as chapters
  - **B — Palco da temporada**: year rail as primary chrome; dense standings stage; career as slide-over
  - **C — Mural dos owners**: Owner mosaic home; career as deep primary; season as nested slice

## Answer

**Mix of A and C — champions lead, owners are visible.**

- **Home:** Variant A's structure (full-bleed latest-champion hero → vertical title timeline), plus an Owner wall/mosaic (from C) so the people of the league are present on the home, not only reachable via career pages.
- **Season standings:** A's chapter treatment (editorial list, not a dense table).
- **Owner career:** deep chapter page (A/C agree) — big name, season-by-season chronicle.
- **Visual language:** condensed display type (Oswald/Archivo Black) + serif italic accents; C's owner-mosaic pattern reused for the home owner wall. Not B's year-rail/table chrome.
- **Palette is per-League customizable** (a League picks its colors); **WYML = black/gray/white with gold accents** — not the green/gold of the A mock.

Prototype (throwaway) captured at [prototype-archive-visual/](../prototype-archive-visual/) — `npm run dev` → http://localhost:5179/?variant=A|B|C.
