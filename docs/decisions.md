# Decisions

Log of key decisions. Newest first.

## 2026-12-10: Proof-of-concept demo runs on a mock, no API key
- **Decision:** The demo uses the mocked backend (`modules/terrington-frontend/src/api/mockApi.ts`). AI steps (room analysis, render, fidelity check) are simulated and the demo says so. No accounts or login.
- **Why:** No API key is available, and it is a proof of concept. The mock shows the full flow end to end with nothing to configure.
- **Alternatives considered:** Claude vision backend (built in `modules/terrington-backend`, needs a key and approval to send images externally); in-browser models via Transformers.js (no key, but needs access to Hugging Face and a large first download).
- **Revisit if:** we get an approved key, or want real detection in the demo.

## 2026-12-10: Idea and product shape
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
