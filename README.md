# Roomwise (AI Challenge, Team 2)

Make confident, affordable interior design accessible to anyone: capture your room with your phone, get editable room measurements, and receive design concepts with real, dimension-checked products within your budget. Full requirements are in [docs/prd.md](docs/prd.md).

> The prototype currently in `modules/` was built for an earlier idea (RoomRender: upload a room, pick a style, get a render with a fidelity check). It is being re-aligned to Roomwise. The earlier PRD draft is in `docs/archive/`.

Everyone builds their own piece in `modules/`, and we merge the best parts into one application in `app/`.

## Status

- [x] PRD (`docs/prd.md`)
- [ ] Frontend designs for Roomwise (earlier RoomRender design is in `docs/design/`)
- [ ] Roomwise prototype build
- [ ] Everyone adds their own module
- [ ] Integrate into `app/`
- [ ] Demo script

## Try the current prototype (earlier RoomRender idea)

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
