# RoomRender (AI Challenge, Team 2)

Upload a room plan or photo, pick a style, and get a photorealistic render, plus a fidelity check that shows what the AI changed. Proof of concept for our AI challenge.

Everyone builds their own piece in `modules/`, and we merge the best parts into one application in `app/`.

## Status

- [x] Idea agreed and PRD drafted (`docs/prd.md`)
- [x] Frontend design (`docs/design/frontend-design.md`)
- [x] Clickable frontend prototype on a mocked backend (`modules/terrington-frontend`)
- [x] Optional Claude backend for analysis and fidelity check (`modules/terrington-backend`, needs an API key)
- [ ] Everyone adds their own module
- [ ] Integrate into `app/`
- [ ] Demo script

## Try the prototype

Requires Node 22+.

```bash
git clone https://github.com/timerringtonuk/stepchange_10Dec_team2.git
cd stepchange_10Dec_team2/modules/terrington-frontend
npm install
npm run dev
```

Open the URL it prints and click **Try the sample room**. The AI steps are simulated in this version.

See [CONTRIBUTING.md](CONTRIBUTING.md) for how we work together.

## Layout

| Path | Purpose |
|------|---------|
| `modules/` | One folder per person: `modules/<your-name>-<topic>/` |
| `app/` | The integrated final product |
| `docs/` | PRD, design, decisions, integration plan |

## Team

- Add your name and GitHub username here
