# Module: terrington-backend

Express + TypeScript API for RoomRender. Real Claude vision for **room analysis** and the **fidelity check**; the **render engine is still a stub** until the team picks an approved image-generation model.

## What it does
- `POST /api/analyze` — image in, `RoomSpec` out (Claude vision, schema-constrained JSON).
- `POST /api/render` — runs prompt build, render, fidelity check, and auto-retry (up to 3 attempts, 85% threshold). Streams newline-delimited JSON: `{type:"progress"|"result"|"error"}`.
- `GET /api/health` — `{ok, claude, model}`.

## How to run
Requires Node 22+.

```bash
cd modules/terrington-backend
cp .env.example .env     # then set ANTHROPIC_API_KEY
npm install
npm run dev              # http://localhost:8787
```

Then run the frontend against it:

```bash
cd modules/terrington-frontend
echo VITE_USE_BACKEND=true > .env.local
npm run dev              # /api is proxied to :8787
```

## Inputs / outputs (the contract)
Types are in `src/types.ts` (a copy of `modules/terrington-frontend/src/types.ts` — keep in sync).

- Images are sent as base64 data URLs (PNG, JPEG, WebP, GIF; max 5 MB). The frontend normalises everything to a capped JPEG first because Claude cannot read SVG.
- `RoomSpec` → `{roomType, items[{id,kind,label}], materials[], lighting}`.
- `RenderResult` → `{imageUrl, prompt, fidelity{score, threshold, attempts, differences[{severity, description, box?}]}, isMockRender}`. `box` is in percent of the rendered image.

## Plugging in the real render engine
Replace `generateImage()` in `src/renderEngine.ts`. It receives the source image, spec, style, built prompt and attempt number, and must return `{imageUrl: <image data URL>, isMockRender: false}`. Everything else (fidelity check, retries, streaming) already works around it.

While the stub is in place, the "render" is the unmodified source image, so the fidelity check will normally score about 100%. It only becomes meaningful once a real model changes the image.

## Dependencies
`@anthropic-ai/sdk`, `express`; dev: `tsx`, `typescript`. Model defaults to `claude-opus-4-8` (override with `ANTHROPIC_MODEL`).

## Data handling
Images are sent to the Anthropic API. **Use only non-confidential sample rooms until the team confirms this is allowed** (open question in `docs/prd.md`). Never commit `.env`.

## Status
- [x] Room analysis (Claude vision)
- [x] Fidelity check + retry loop (Claude vision)
- [x] Streaming progress
- [ ] Real image-generation model in `renderEngine.ts`
- [ ] Tested against a live API key
- [ ] Ready to integrate into `app/`
