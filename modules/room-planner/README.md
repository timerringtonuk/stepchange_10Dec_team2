# Module: room-planner

A Node + vanilla-JS proof of concept for the "from your room to a shopping list" journey: who it's for, budget (£ slider), style, room type, then photo + dimensions + doors/windows, producing a style-themed 3D room, an editable floor plan, a short design concept and a priced shopping list with buy links. Claude (via the Anthropic API) reads the photo and designs the room; layout, fit and budget are deterministic code.

## How to run (from a clean clone)
Needs Node 20.6+ (uses `node --env-file`).
```bash
cd modules/room-planner
cp .env.example .env        # optional: add ANTHROPIC_API_KEY (without it the app runs in demo mode)
npm install
npm run scrape              # one-off, ~5 min: builds data/catalog.json from IKEA UK (git-ignored, not in the repo)
npm start                   # http://localhost:3000
```

## Inputs / outputs (the contract)
- `POST /api/analyze` `{image: dataURL}` -> `{roomType, style, palette[], summary, existingFurniture[], gaps[], estimatedDimensions}`
- `POST /api/recommend` `{room:{widthCm,lengthCm}, roomType, who[], styles[], budget:{max,tier}, openings[], analysis?, extraCategories?}` -> `{picks[{...product, reason, qty, group}], concept, budget:{max,total,within}, dropped[], missing[]}`
- Product shape (from `data/catalog.json`): `{id, name, retailer, url, imageUrl, price, currency:"GBP", category, widthCm, depthCm, heightCm, description}`
- `public/layout.js` `buildLayout(room, picks, roomType, {openings, ceilingCm})` -> `{items, unplaced, counts}`: pure, framework-free, no DOM (portable to TypeScript).
- `public/render3d.js`: three.js scene from `items` + room + style theme.

## Dependencies
Node 20.6+; npm packages `express`, `@anthropic-ai/sdk`, `three`. Env var **names**: `ANTHROPIC_API_KEY` (optional), `ROOM_PLANNER_MODEL` (optional). No values are committed.

## Open questions for the team
- **Catalogue source:** the PRD says no unrestricted scraping. This module scrapes IKEA UK for a private demo; the scraped catalog is deliberately not committed. A licensed feed would replace `scraper/`.
- **Photos:** with an API key set, an uploaded photo is sent to the Anthropic API. Without a key nothing leaves the device (but there is no photo analysis).

## Status
- [x] Working prototype
- [x] Contract documented
- [ ] Ready to integrate into `app/` (different stack from the agreed React + TypeScript + Vite; `layout.js` and `render3d.js` are the portable parts)

---

## More detail

A six-step wizard: **who it's for** (multi-select: student, family, working from home, pets…) → **budget** (slider, £300 to no limit) → **style** (12 styles, multi-select or "not sure") → **room type** → **photo + dimensions + doors & windows** on one page → **your room**.
You get a designed room: a 3D render themed to your style, an editable floor plan, a short "design idea" from Claude, and a shopping list in pounds with a buy link and IKEA article number for every piece.

## Run
```bash
cp .env.example .env      # then put your ANTHROPIC_API_KEY in .env
npm install
npm run scrape            # one-off: builds data/catalog.json from IKEA UK (GBP, cm; pages cached in data/raw)
npm start                 # http://localhost:3000
```
Without an API key the app still runs in demo mode: no photo analysis and no style matching (suggestions are a simple fallback).

Shortcut for demos/testing (skips the wizard; sizes in cm):
`http://localhost:3000/?demo=bedroom&w=380&l=460&styles=japandi,coastal&budget=1500&noai=1&tab=plan`
(room types: living_room, bedroom, dining_room, office, other; `who=student,wfh`; `noai=1` = deterministic picks, no API call; `noai=1` also works on the normal wizard).

## How it works
- **Who it's for** (`server.js` PERSONAS): each choice adds guidance to the designer's brief (durable fabrics for young children, accessibility and lighting for retirees, washable materials for pets…) and can change what goes in the room (students and home-workers get a desk and chair even in a bedroom or living room).
- **Design program** (`server.js`): each room type has a priority list of what a designer would put in it (e.g. living room: sofa, coffee table, TV unit, rug, cushions, wall art, then lamps, curtains, side table, plant, armchair, pendant, mirror, bookcase, pouffe, console, sideboard). The list grows with the room's floor area, and curtains only appear if there's a window.
- **`POST /api/recommend`**: filters the 294-item catalog by fit, then Claude picks a coherent set for the chosen styles and budget and writes a short design concept. The server then enforces the budget (swaps to cheaper alternatives, then drops the lowest-priority extras) and a floor-space limit.
- **Auto-layout** (`public/layout.js`): arranges pieces around a "hero" piece (coffee table in front of the sofa, bedside tables beside the bed, pouffe at the foot of the bed, chair at the desk), keeps the door swing clear and tall pieces off windows, then adds a decor layer: wall art over the hero piece, mirrors, curtains at windows, cushions on seats, lamps on tables, a pendant over the table, plants in corners. Anything with no clean spot is left out and the list says so.
- **3D view** (`public/render3d.js`): three.js. Real-size models for every product type, walls with real door/window openings, and a room shell (wall colour/texture, floor, panelling) taken from your chosen style (`public/styledata.js`).
- **Floor plan**: drag, R to rotate, Del to remove. Things sitting on a piece move with it.
- **Style images** (`public/stylepreview.js`): 3D-rendered example rooms for the style cards. `npm run styles:export` regenerates them (macOS + Chrome); drop a photo into `public/styles/<id>.jpg` to replace one.
- `POST /api/analyze`: photo → Claude vision → style, palette, missing furniture (not yet used to shape the 3D room).

## Known PoC limits
- Rectangular rooms only. Doors/windows are entered by hand (not yet read from the photo).
- Wall decor is placed on the back and left walls (the ones the default camera faces).
- 3D models are stylised primitives, not the exact product shape.
- IKEA does not publish UPC barcodes, so the list shows the IKEA article number plus the product link.
- Catalog is a snapshot (~12 product families per category from one retailer; console tables and plants are thin). Prices go stale. Scraping is for private demo use only.

## Look and feel
Brand palette (CSS variables in `public/styles.css`): Sage Green `#556B5B` (buttons, navigation), Soft Ivory `#F8F6F1` (background), Warm Taupe `#C9B8A7` (cards, borders), Terracotta `#C56E4E` (highlights, buy buttons), Charcoal `#2F2F2F` (text), Dusty Blue `#8CA3B0` (secondary accent).
