# Research General Translation with Vite/React

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: research
Status: resolved

## Question

How do we integrate [General Translation (gt)](https://github.com/generaltranslation/gt) into a Vite + React app like convexplate so UI defaults to PT-BR with English as a selectable locale — packages, setup, runtime locale switching, and any constraints vs Next-oriented docs?

## Answer

Use **`gt-react` + `gt` CLI** (optional `@generaltranslation/compiler` for Vite) with **`initializeGTSPA`** before render — not `gt-next` or experimental `gt-tanstack-start`. Source locale `en`, target `pt-BR`; switch via `LocaleSelector` / cookie reload. Full write-up: [../research/gt-vite-react.md](../research/gt-vite-react.md).
