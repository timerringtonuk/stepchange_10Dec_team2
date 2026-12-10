# Module: terrington-roomwise

Clickable Roomwise prototype (React + TypeScript + Vite) covering the one-day slice in `docs/prd.md` Appendix A.

## What it does
Six steps: **Room** (photo checklist and upload, editable measurements, doors and windows, live floor plan) → **Furniture** (keep / replace / remove) → **Brief** (style, colours, budget, priorities) → **Concepts** (three differentiated designs with spend vs budget) → **Studio** (drag or keyboard-move items on a scaled plan, live fit checks, swap items, undo) → **Plan** (shortlist, totals, fit questions, print or copy).

## How to run
Requires Node 22+.

```bash
cd modules/terrington-roomwise
npm install
npm run dev          # http://localhost:5173
npm run test:logic   # geometry, budget and concept rule checks
npm run build
```

## What is real and what is simulated
| Real (deterministic) | Simulated |
|---|---|
| Fit, collision, door-clearance and tight-gap checks (`src/logic.ts`) | Estimating the room from photos (fixed result, labelled "estimated, please verify") |
| Budget totals, over-budget flags, known vs unknown costs | Concept generation: rules over the sample catalogue (`src/concepts.ts`), not a live model |
| Estimated rooms can never show a definite "fits" | Product data: a small **sample catalogue** with fictional retailers and placeholder links (`src/catalogue.ts`) |
| Products with no dimensions can never pass fit | Persistence: browser localStorage only (guest project) |

## Trust rules from the PRD that the code enforces
- Never presents photo-estimated dimensions as verified; the user must confirm them.
- Never labels an item "fits" without dimensions, and only "likely fits" on estimated rooms.
- Never picks a product without dimensions for a concept.
- Over-budget concepts are flagged, not hidden; delivery and tax are shown as not included.

## Swapping in real services
- Geometry from photos: replace the `estimate()` stub in `src/components/RoomStep.tsx`.
- Concepts: replace `buildConcepts()` in `src/concepts.ts` (keep geometry and budget checks in `logic.ts`).
- Products: replace `CATALOGUE` with a licensed retailer feed. Keep `price`, `url`, `checkedAt` and dimensions on every product.

## Status
- [x] Working prototype on sample data
- [x] Logic checks (`npm run test:logic`)
- [ ] Tested in a browser by a person
- [x] Side-by-side concept compare (FR-014) and inspiration-image palette inference with accept/ignore (FR-013, runs in the browser)
- [x] Read-only 3D room view in the studio (Three.js, lazy-loaded): walls cut around doors and windows, items as boxes at typical heights, conflicts outlined, keyboard orbit. Heights are approximate (`CATEGORY_HEIGHT` in `src/catalogue.ts`)
- [ ] 3D view checked visually in a browser (geometry and scene construction are tested in Node; rendering is not)
- [ ] Editing items in 3D
- [ ] Ready to integrate into `app/`
