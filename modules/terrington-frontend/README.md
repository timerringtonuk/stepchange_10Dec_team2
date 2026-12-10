# Module: terrington-frontend

Clickable frontend prototype for RoomRender (React + TypeScript + Vite). Backend calls are mocked so the team can build the real pieces against a fixed contract.

## What it does
Four-step flow: **Upload** a room image (or use the built-in sample) → **Review** the items the AI detected and correct them → pick a **Style** → **Render** result with a before/after slider, fidelity score, highlighted differences, chat edits and download.

## How to run
Requires Node 22+.

```bash
cd modules/terrington-frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and production build
```

## Using the real backend
By default the app uses the mock. To call `modules/terrington-backend` instead, create `.env.local` with `VITE_USE_BACKEND=true` (see `.env.example`) and run the backend too. `src/api/client.ts` switches between the two; `/api` is proxied to `localhost:8787` in dev.

## Inputs / outputs (the contract)
All shapes are in `src/types.ts`. The mock backend is a single file, `src/api/mockApi.ts`. Replace these two functions with real calls:

| Function | Owner module | Input | Output |
|----------|--------------|-------|--------|
| `analyzeRoom(sourceUrl)` | Input understanding | image | `RoomSpec` (room type, items, materials, lighting) |
| `renderRoom(request, onProgress)` | Render engine + prompt engine + fidelity checker | `RenderRequest` (image, spec, style, optional chat instruction) | `RenderResult` (image URL, prompt used, `FidelityReport`) |

`onProgress` streams status lines shown to the user while rendering (prompt building, attempts, fidelity retries).

Mock-only behaviour to remove when going real:
- The "render" is the source image with a CSS filter (`previewFilter`).
- Fidelity results are hard-coded (88%, two minor differences, one automatic retry).
- Difference boxes (`box`, in percent of the image) only exist for the sample room.

## Dependencies
React 19, Vite, TypeScript. No API keys needed yet.

## Design
Palette (CSS variables in `src/styles.css`): Sage `#556B5B` primary, Ivory `#F8F6F1` background, Taupe `#C9B8A7` borders and cards, Terracotta `#C56E4E` highlights, Charcoal `#2F2F2F` text, Dusty Blue `#8CA3B0` secondary accent. Terracotta is only used for borders and highlights, never as a background for small text, because white or charcoal text on it is below the recommended contrast.

## Status
- [x] Working prototype (mocked backend)
- [x] Contract documented
- [ ] Wired to real backend
- [ ] Ready to integrate into `app/`
