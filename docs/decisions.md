# Decisions

Log of key decisions. Newest first.

## 2026-12-10: Prototype follows the updated PRD's five-question journey (defaults proposed, owner to confirm)
- **Decision:** The flow is now Who's it for, Budget, Vibe, Room, Show us your room, then the existing furniture, concepts, studio and plan steps. Answers are stored as one profile.
- **Proposed defaults for conflicts in the new PRD (each needs an owner):**
  1. **Personas:** the MVP serves Sophie (£500-£1,500). James (£50,000+) is future, because a luxury and bespoke catalogue is a much larger data problem. The budget slider stops at £2,500 and says so.
  2. **Trust rules** from the earlier PRD stay as requirements (editable measurements, never "fits" without dimensions, no invented products or links), even though the new PRD doesn't repeat them.
  3. **Room types:** living room only. Bedroom, bathroom and others are shown as "coming soon" because the catalogue and layout engine only cover living rooms.
  4. **Python back end:** not adopted. The prototype is a browser-only app that doesn't need one yet.
- **Photo analysis:** the new PRD puts photo-based dimension estimates in a later iteration. The in-browser photo analysis already built is kept as an optional extra on "Show us your room", not the main path. The main path is a measuring guide plus manual entry.

## 2026-12-10: Photo analysis runs in the browser with a bundled model
- **Decision:** The uploaded photo is analysed locally by SegFormer-b0 (ADE20K) via Transformers.js, served from the app. Its output pre-fills the room size, windows and doors, existing furniture and colours for every later step.
- **Why:** No API key is available, and running locally also answers the open privacy question for the prototype: photos never leave the device.
- **Trade-offs:** Accuracy is modest. Room size from one photo is a heuristic scaled from a reference object, and item sizes are typical values; both are flagged as estimates and cannot produce a definite "fits". The model licence (NVIDIA SegFormer) likely restricts commercial use, so it must be replaced before any commercial release.
- **Revisit if:** we get an approved vision API (better accuracy), or need real geometry (depth or multi-photo reconstruction).

## 2026-12-10: One photo is enough to start capture
- **Decision:** Room capture needs a minimum of one photo (up to eight allowed). This changes FR-002, which previously asked for 4-8 overlapping photos.
- **Why:** Lower effort to get started, which supports the "reduce time to first concept" objective.
- **Trade-off:** One photo cannot show the whole room, so a real geometry estimate from it will be less accurate. The product therefore shows a stronger "rough guess" warning for one-photo estimates, asks the user to measure the longest wall, and never labels an estimate as verified or lets items show a definite "fits" until the user confirms the measurements.
- **Revisit if:** pilot testing shows one-photo estimates are too far off to be useful (see the open question on acceptable measurement accuracy in the PRD).

## 2026-12-10: Product direction is Roomwise
- **Decision:** The product is Roomwise (see `docs/prd.md`): phone-first room capture with editable measurements, design concepts, and dimension-checked products within a budget. It replaces the earlier RoomRender idea.
- **Why:** This is the team's PRD. It is built around trust (editable measurements, catalogue-verified products, deterministic fit checks) rather than photorealistic rendering, which the PRD puts out of scope for the MVP.
- **What happens to the earlier work:** The RoomRender PRD draft is kept in `docs/archive/`. The prototype in `modules/` (upload flow, style picker, compare slider, optional Claude backend) is kept for reuse but does not yet match Roomwise and needs re-aligning.

## 2026-12-10: Proof-of-concept demo runs on a mock, no API key
- **Decision:** The demo uses the mocked backend (`modules/terrington-frontend/src/api/mockApi.ts`). AI steps (room analysis, render, fidelity check) are simulated and the demo says so. No accounts or login.
- **Why:** No API key is available, and it is a proof of concept. The mock shows the full flow end to end with nothing to configure.
- **Alternatives considered:** Claude vision backend (built in `modules/terrington-backend`, needs a key and approval to send images externally); in-browser models via Transformers.js (no key, but needs access to Hugging Face and a large first download).
- **Revisit if:** we get an approved key, or want real detection in the demo.

## 2026-12-10: Idea and product shape (superseded by Roomwise, above)
- **Decision:** Build "RoomRender": upload a room plan or photo, pick a style, get a photorealistic render plus a fidelity check showing what changed. Inspired by Render a House. See `docs/prd.md`.
- **Why:** The unsolved problem in AI room renders is trust: users can't tell whether the render still matches the plan.

## 2026-12-10: Stack for the prototype
- **Decision:** React + TypeScript + Vite frontend; Node + Express + TypeScript backend.
- **Why:** One language across the stack keeps merging simple.

## 2026-12-10: Integration contract
- **Decision:** Modules talk through the shared data shapes in `modules/terrington-frontend/src/types.ts` (`RoomSpec`, `RenderRequest`, `RenderResult`, `FidelityReport`). The backend keeps a synced copy.
- **Why:** Everyone can build their piece against a fixed contract and swap it in for the mock.

## Template

### YYYY-MM-DD: Decision title
- **Decision:**
- **Why:**
- **Alternatives considered:**
