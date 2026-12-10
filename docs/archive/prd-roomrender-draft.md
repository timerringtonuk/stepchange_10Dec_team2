# PRD: RoomRender (working title)

**Status:** Draft v0.1 for team review
**Owner:** TBC
**Items marked (ASSUMPTION) need the team to confirm or replace.**

---

## 1. Background / Context

Room-planning apps (Planner 5D, Floorplanner, RoomSketcher, Coohom and others) let people measure, lay out and furnish a room. Their built-in previews are usually schematic 3D, watermarked or low resolution. Tools such as Render a House fill the gap by turning a planner screenshot, photo or 3D model into a photorealistic AI render, but they are explicitly "not a space planner" and warn that the AI can change details of the source image (moved furniture, altered windows, wrong proportions).

Generative AI makes photorealistic rendering fast and cheap. The unsolved problem is **trust**: users cannot tell whether the pretty render still matches the room they actually planned.

This project is our entry for the AI challenge. We are building a web app that turns a plan or photo of a room into a photorealistic render and **verifies that the render stays faithful to the original**.

Inspiration: [Render a House](https://www.renderahouse.com/blog/best-room-planner-apps#render-the-planned-room).

---

## 2. Problem Statement

People who plan a room, whether homeowners or designers, struggle to **visualise the finished result realistically and trust that the visual matches the plan.**

- Planner previews look flat and schematic, so it is hard to judge mood, materials and lighting.
- Existing AI render tools produce attractive images but silently alter furniture, openings and proportions, so a render can mislead a purchase or a client decision.
- Trying a different style or change means starting the process again.

**We want to** let a user go from a plan or photo to a photorealistic render in minutes, see what the AI changed relative to the source, and iterate in plain language.

---

## 3. Personas and Pain Points

(ASSUMPTION: personas are hypotheses. Validate with a few quick conversations if time allows.)

### Persona A: Priya, the home renovator
Plans her own living room using a free planner app. Not a designer.
- Can't picture how the room will feel from a flat 3D preview.
- Is afraid of buying furniture that won't look right.
- Doesn't want to learn complex software or write detailed AI prompts.
- Wants to compare several styles quickly.

### Persona B: Marcus, the independent interior designer
Produces concept boards and client presentations, often remotely.
- Needs polished visuals fast to win or keep clients.
- Clients challenge renders that don't match the agreed plan.
- Revisions after client feedback are slow.
- Pays for multiple tools and stitches outputs together by hand.

### Persona C: Aisha, the property marketer / estate agent
Lists empty or dated properties.
- Empty rooms photograph poorly and sell slowly.
- Needs staged visuals that are honest about the room's real dimensions and features.
- Misleading images create compliance and trust risk.

---

## 4. Core Features

Priority: **M** = Must (MVP), **S** = Should, **C** = Could.

| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F1 | Image upload | Upload a planner screenshot, plan view or room photo (PNG, JPG, WebP) | M |
| F2 | Room understanding | AI vision extracts a structured room spec: room type, furniture, windows, doors, materials, lighting | M |
| F3 | Spec review and edit | User can see and correct what the AI detected before rendering | M |
| F4 | Style selection | Preset styles (e.g. Scandinavian, Modern, Industrial) plus optional free-text mood, materials and lighting | M |
| F5 | Photorealistic render | Generate a render from the source image and approved spec | M |
| F6 | Fidelity check | AI compares render against source and flags changed, missing or added items, with a fidelity score; auto-retries below a threshold | M |
| F7 | Before / after view | Side-by-side or slider comparing source and render, with flagged differences highlighted | S |
| F8 | Chat edits | Natural-language changes ("make the sofa green", "warmer lighting") that re-render while keeping the rest | S |
| F9 | Gallery and export | Save renders, view history, download images | S |
| F10 | Multiple style variants | Generate several styles from one source in one go | C |

---

## 5. User Stories and Acceptance Criteria

**US1 Upload a room (F1)**
As a user, I want to upload a screenshot or photo of my room so that I can get a render of it.
- Given I'm on the home page, when I upload a PNG, JPG or WebP under the size limit, then I see a preview of the image and can continue.
- Given I upload an unsupported file type or an oversized file, then I see a clear error and nothing is processed.

**US2 See what the AI understood (F2, F3)**
As a user, I want to see and correct the items the AI detected so that the render reflects my real room.
- Given an uploaded image, when analysis finishes, then I see a list of detected furniture, windows and doors, and the room type.
- Given the list, when I rename, remove or add an item, then my changes are saved and used for rendering.
- Given analysis fails or finds nothing, then I see a helpful message and can add items manually or re-upload.

**US3 Choose a style (F4)**
As a user, I want to pick a design style and add my own notes so that the render matches my taste.
- Given a reviewed room spec, when I select a preset style, then it is shown as selected and used in the render.
- Given I enter free text (e.g. "warm evening light, oak floor"), then it is included in the render request.

**US4 Generate a render (F5)**
As a user, I want a photorealistic render of my room so that I can judge how it will look.
- Given a confirmed spec and style, when I click Render, then I see progress and receive an image.
- Given generation takes longer than expected, then I still see progress rather than a frozen screen.
- Given the render fails, then I see an error and can retry without re-entering my inputs.
- Target (ASSUMPTION): p90 render time under 60 seconds.

**US5 Trust the result (F6)**
As a user, I want to know whether the render stayed faithful to my plan so that I don't make decisions based on a misleading image.
- Given a render, when it is shown, then I see a fidelity score and a list of detected differences (e.g. "window on left wall missing").
- Given the score is below the threshold, then the system retries automatically up to a set limit before showing the best result with a warning.
- Given the final result still has flagged differences, then the user is told which ones.
- Target (ASSUMPTION): at least 90% of key items preserved on our test set of sample rooms.

**US6 Compare before and after (F7)**
As a user, I want to compare my source with the render so that I can see exactly what changed.
- Given a render, when I open the compare view, then I can slide or toggle between source and render.
- Given flagged differences, then they are marked on the image.

**US7 Edit with chat (F8)**
As a user, I want to request changes in plain language so that I don't need to start over.
- Given a render, when I send "make the sofa green", then a new render is produced where the sofa is green and other items stay the same, and the fidelity check runs again.
- Given an ambiguous request, then the app asks a clarifying question or states how it interpreted the request.
- Previous versions remain accessible.

**US8 Save and export (F9)**
As a user, I want to save and download my renders so that I can share them.
- Given a render, when I click Download, then I get the image file.
- Given I return later in the same session, then I can see my earlier renders.

---

## 6. MVP and Future Iterations

### MVP (what we demo)
One end-to-end flow: **upload image → review detected items → choose style → render → fidelity check → before/after view.**

Includes F1 to F7. F8 (chat edits) is the first stretch goal if time allows.

Out of scope for MVP: 3D model input, video, accounts and login, payments or credits, mobile app, multi-room projects.

Proposed success measures for the demo (ASSUMPTION):
- Works end to end on at least 3 different sample rooms.
- Fidelity check visibly catches at least one deliberate error.
- A new user completes the flow without help.

### Iteration 2
- F8 chat edits and version history
- F9 gallery, accounts and persistence
- F10 multiple style variants in one run
- Higher resolution output

### Iteration 3 and beyond
- 3D model and floor-plan input (SKP, GLB, PDF plans)
- Virtual staging of empty rooms (Aisha's use case)
- Product-aware rendering using real furniture catalogue items
- Video walkthroughs
- Direct integrations with planner apps
- Whole-home projects and sharing with clients

---

## Appendix: Open Questions and Assumptions

1. Which image generation model is approved for use, and does it accept an input image plus a text instruction?
2. Data handling: are we allowed to send user images to external AI APIs? (Use only non-confidential sample rooms until confirmed.)
3. Primary persona for the demo: Priya, Marcus or Aisha?
4. Fidelity thresholds and retry limits are placeholders until we test.
5. Final product name.
