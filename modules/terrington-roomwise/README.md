# Module: terrington-roomwise

Clickable Roomwise prototype (React + TypeScript + Vite) covering the one-day slice in `docs/prd.md` Appendix A.

## What it does
Nine steps. The first five are the PRD's questionnaire and together build one profile (`Brief` in `src/types.ts`): **Who** (multiple choice) → **Budget** (slider) → **Vibe** (preset styles, colours, optional inspiration image) → **Room** (room type, uses, priorities) → **Your room** (measuring guide, manual size, doors and windows, optional photo analysis). Then **Furniture** (keep / replace / remove) → **Concepts** (three designs with spend vs budget, plus side-by-side compare) → **Studio** (drag or keyboard-move items on a plan, 3D view, live fit checks, swap items, undo) → **Plan** (shortlist, totals, fit questions, print or copy).

How the answers are used: the budget feeds spend and over-budget flags; the main style and the second style shape the first two concepts; colours score products; "who" and "uses" add visible priority rules (for example family with children adds storage), listed to the user on the Room step with the reason. These rules are deliberately simple and meant to be tuned.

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
| Photo analysis: furniture, windows, doors and colours found by a model running in your browser (`src/analysis/`) | Room size from the photo is a rough scale heuristic, not a measurement |
| Fit, collision, door-clearance and tight-gap checks (`src/logic.ts`) | |
| Budget totals, over-budget flags, known vs unknown costs | Concept generation: rules over the sample catalogue (`src/concepts.ts`), not a live model |
| Estimated rooms can never show a definite "fits" | Product data: a small **sample catalogue** with fictional retailers and placeholder links (`src/catalogue.ts`) |
| Products with no dimensions can never pass fit | Persistence: browser localStorage only (guest project) |

## Photo analysis
Adding a photo on the Room step runs **SegFormer-b0 (trained on ADE20K)** entirely in the browser with Transformers.js. The model (4.4 MB, `public/models/`) and the WebAssembly runtime (copied to `public/ort/` by `npm run dev`/`build`) are served by the app itself, so there is no API key and no photo leaves the device. The first analysis loads the model and takes a few seconds; later ones take about a second.

What it produces, and how each result is used in later steps:
| Result | How it's found | Where it ends up |
|---|---|---|
| Existing furniture (sofa, armchair, coffee table, rug, TV, shelving, lamp) | Segmentation masks, one item per category | Furniture step, as "keep" by default. Concepts build around kept items |
| Windows and doors | Segmentation masks | Room editor. The **wall and position are guesses** from where they sit in the picture |
| Room size | Scaled from a reference object of assumed real size (door 2.0 m tall, else sofa 2.0 m wide, and so on). Depth is assumed to be 0.85 × width; ceiling 2.4 m | Room step, always marked "estimated, please verify" |
| Colours | Dominant colours in the pixels, ignoring black and white | Pre-selects colours on the Brief step |
| Room type | Which labels are present (bed, kitchen items and so on) | Shown on the Room step. The prototype is designed for living rooms |

Limits to be aware of:
- It is a small model and will miss or mislabel things, especially in dim or cluttered photos. Everything it finds is editable.
- Item sizes are **typical values, not measurements** (flagged `assumedDims`). An item with a typical size can be at most "likely fits" until the user types a real measurement.
- A single photo cannot show the whole room, so room size is a rough guess and room depth is an assumption.
- **Licence:** SegFormer weights are released under NVIDIA's SegFormer licence, which I believe restricts commercial use. That is fine for an internal proof of concept, but check it, and swap in a permissively licensed model, before any wider release.

To try the analysis without the UI: `npm run test:photo -- path/to/photo.jpg overlay.png` runs the same model and logic in Node and writes an image showing what was detected.

## Trust rules from the PRD that the code enforces
- Never presents photo-estimated dimensions as verified; the user must confirm them.
- Never labels an item "fits" without dimensions, and only "likely fits" on estimated rooms.
- Never picks a product without dimensions for a concept.
- Over-budget concepts are flagged, not hidden; delivery and tax are shown as not included.

## Swapping in real services
- Better geometry from photos: today's size is a heuristic (see Photo analysis). A depth or layout-estimation model, or multi-photo reconstruction, would replace `size` in `src/analysis/analyse.ts`.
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
