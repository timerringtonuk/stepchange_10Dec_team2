# RoomRender: Frontend Design

> **Note:** This describes the earlier RoomRender prototype. The product is now Roomwise (`docs/prd.md`), so the screens need redesigning around capture, room editor, brief, concepts, studio and shopping plan. The palette, type and accessibility choices below still apply.

Working prototype: `modules/terrington-frontend` (run `npm run dev`). Screenshots of each screen below can be added to this folder.

## Design principles
- **Calm and warm.** Interior-design feel: soft ivory background, natural greens and earthy accents, serif headings.
- **One task per screen.** A four-step wizard: Upload, Review, Style, Render. Always one primary action.
- **Trust is the product.** The render screen shows how faithful the result is and exactly what changed, not just a pretty image.

## Palette
| Colour | Hex | Used for |
|---|---|---|
| Sage Green | `#556B5B` | Primary buttons, active step, logo, score |
| Soft Ivory | `#F8F6F1` | Page background, input fields |
| Warm Taupe | `#C9B8A7` | Borders, dividers, secondary surfaces |
| Terracotta | `#C56E4E` | Highlights: difference boxes, error accent, warning badge |
| Charcoal | `#2F2F2F` | Text and headings |
| Dusty Blue | `#8CA3B0` | Info badges, window/door chips, focus ring |

Contrast rule: Terracotta is for borders and highlights only, never as a background behind small text (white or charcoal text on it is below the recommended contrast). White on Sage and Charcoal on Dusty Blue both pass.

## Type and layout
- Headings: Georgia (serif), 2rem for page titles. Body: system sans-serif.
- Max content width 1080px, white cards with a Taupe border, 14px corner radius, soft shadow.
- Buttons are pill-shaped: Sage filled (primary), Sage outline (secondary), Taupe outline (back/ghost).

## Screens

### 1. Upload
```
+--------------------------------------------------------------+
| (logo) RoomRender                [Prototype: renders mocked] |
+--------------------------------------------------------------+
| (1 Upload)---(2 Review)---(3 Style)---(4 Render)             |
|                                                              |
|  Show us your room                                           |
|  Upload a screenshot from your room planner, or a photo...   |
|                                                              |
|  +- - - - - - - - - - - - - - - - - - - - - - - - - - - -+   |
|  |                         (+)                           |   |
|  |   Drop an image here, or click to browse              |   |
|  |   PNG, JPG or WebP, up to 20 MB                       |   |
|  +- - - - - - - - - - - - - - - - - - - - - - - - - - - -+   |
|           No image to hand? Try the sample room              |
+--------------------------------------------------------------+
```
- After choosing an image: preview, **Choose a different image** (ghost) and **Analyse room** (primary).
- States: drag-over (Sage border, Taupe tint); analysing (button reads "Analysing your room..."); error for wrong file type or size (terracotta-bordered message).

### 2. Review what we found
```
+--------------------------------------------------------------+
|  Here's what we found                                        |
|  Correct anything the AI got wrong...                        |
|  +---------------------+  Detected items (8)                 |
|  |   [ room image ]    |  [Furniture] 3-seat sofa, centre  x |
|  +---------------------+  [Furniture] Coffee table...      x |
|  Room type  [Living v]    [Window]     Window on left wall x |
|  Lighting   [Natural..]   [Door]       Door on right wall  x |
|                           [Furniture v] [Add an item...] Add |
|                                                              |
|  [Back]                                  [Choose a style]    |
+--------------------------------------------------------------+
```
- Every item is editable inline and removable. Window and door chips use Dusty Blue.
- Empty state: "Nothing detected. Add at least one item to continue." and the next button is disabled.

### 3. Pick a style
```
+--------------------------------------------------------------+
|  Pick a style                                                |
|  +------------+ +------------+ +------------+                |
|  | o o o      | | o o o      | | o o o      |                |
|  | Scandinav. | | Modern     | | Japandi    |                |
|  | Light, airy| | Clean lines| | Calm, nat. |                |
|  +------------+ +------------+ +------------+                |
|  +------------+ +------------+ +------------+                |
|  | Industrial | | Boho       | | Mid-century|                |
|  +------------+ +------------+ +------------+                |
|  Anything else? (optional)                                   |
|  [ e.g. warm evening light, oak floor, lots of plants      ]  |
|  [Back]                                   [Render my room]   |
+--------------------------------------------------------------+
```
- Each style card shows three palette swatches, a name and a one-line description. The selected card gets a Sage border and ring.

### 4. Your render (the key screen)
```
+--------------------------------------------------------------+
|  Your render                                                 |
|  +-----------------------------------+ +-------------------+ |
|  | Render         <=>        Original | |  88%  Fidelity    | |
|  |  [ before/after slider image  ]   | |  [Faithful]       | |
|  |   (1)[box]        (2)[box]        | |  First attempt    | |
|  +-----------------------------------+ |  scored low, so   | |
|  [x] Highlight differences  [Download] |  we re-rendered   | |
|                                        |  2 differences:   | |
|  [Original render] [Edit 1: ...]       |  (1) Window looks | |
|  Want a change? Tell us in plain words.|      narrower     | |
|  [ make the sofa green          ][Update]  (2) Plant pot... | |
|  Show the prompt we used               +-------------------+ |
|  [Change style]                    [Start a new room]        |
+--------------------------------------------------------------+
```
- **Before/after slider:** drag anywhere on the image. Original underneath, render on top.
- **Difference boxes:** Terracotta outlines with numbered Charcoal badges, matched to the numbered list in the fidelity panel.
- **Fidelity panel:** large Sage percentage, a Sage "Faithful to your plan" badge at 85% or above, otherwise a Terracotta "Check the differences" badge. Each difference shows a severity chip.
- **Progress while rendering:** a spinner and a live list of steps (building prompt, generating, checking fidelity, retrying), with the current step in bold.
- **Edit versions:** each chat edit becomes a tab so earlier renders stay available.

## Responsive and accessibility
- Under 820px, two-column layouts stack and step labels collapse to numbers; style cards go to two columns, then one under 520px.
- Keyboard: dropzone, style cards, slider and all buttons are reachable and show a Dusty Blue focus ring.
- Progress updates use a live region; the style picker is a radio group; the fidelity score has a text label.
- Reduced-motion users get a slower spinner.

## Out of scope for the prototype
Accounts and login, saving projects, payments, mobile app, multi-room projects.
