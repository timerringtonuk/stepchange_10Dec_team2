# Module: room-planner (Roomwise mobile prototype)

A connected, mobile-first prototype of **Roomwise**: welcome → who it's for → budget → style → room → photo and measurements → "your dream space is taking shape" → personalised room design → shop → product details, plus Saved, Home, Explore, Design and Profile tabs. It follows the Roomwise PRD and shows two example customers: **Sophie** (budget-conscious renter, ~£1,000) and **James** (luxury homeowner, ~£75,000).

- **Sophie** gets real products from IKEA UK (scraped catalogue, real prices and links).
- **James** gets an **illustrative designer collection** (fictional brands, products and prices; `public/designer-catalog.js`). No real retailer is involved.
- Claude (Anthropic API) designs the room and writes the concept; layout, fit and budget rules are deterministic code. Without an API key the app still works with rule-based picks.
- **All imagery is illustrative**, rendered by our own 3D engine. The "Full room" view is an illustrative 3D render of the *design*, not a measured model of the user's room, and automatic room scanning is shown as "coming soon".
- The earlier desktop wizard is still available at `/classic`.

## Run
```bash
cp .env.example .env      # then put your ANTHROPIC_API_KEY in .env
npm install
npm run scrape            # one-off: builds data/catalog.json from IKEA UK (GBP, cm; pages cached in data/raw)
npm start                 # http://localhost:3000  (best viewed in a phone-sized window)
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


## Mobile app structure (`public/rw/`)
- `app.js` router and all screens · `data.js` content (styles, rooms, personas, budget scale, inspiration) · `engine.js` talks to the server and lays the room out · `state.js` persisted state (localStorage; the photo is never stored) · `ui.js` icons, toast, bottom sheet · `rw.css` design system (palette: Sage `#556B5B`, Ivory `#F8F6F1`, Taupe `#C9B8A7`, Terracotta `#C56E4E`, Charcoal `#2F2F2F`, Dusty Blue `#8CA3B0`).
- Budget slider is logarithmic (£250 to £150,000+); budgets of £8,000 and over use the designer collection.
- Shop: filters (price, category, retailer, colour, material), swap any piece for an alternative (totals and the 3D room update), save items. Product thumbnails for the designer collection are rendered by the 3D engine.
- Imagery: `npm run images` re-renders everything in `public/img/` (needs the app running, macOS and Chrome).
- Demo shortcuts: `?noai=1` skips Claude (instant, rule-based picks). In the console, `RW.startSample('sophie')` or `RW.startSample('james')` runs a sample design.

## Not built yet
Kitchen and bathroom (shown as "coming soon"), L-shaped rooms (planned as a rectangle), real retailer links for the designer collection, delivery information, accounts. The single-file offline demo (`npm run build:demo`) still packages the classic planner, not this app.
