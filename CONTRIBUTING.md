# Contributing

## How the repo works

- `modules/<your-name>-<topic>/` is your own space. Build and experiment freely there.
- `app/` is the integrated final product. It changes only via reviewed PRs.
- See `docs/integration.md` for how modules get promoted into `app/`.

## Starting your module

1. Copy `modules/_template/` to `modules/<your-name>-<topic>/`.
2. Fill in its README.
3. Work in that folder only.

## Workflow

1. Never commit directly to `main`.
2. Create a branch: `git checkout -b <your-name>/<short-topic>`
3. Commit small and often, with clear messages.
4. Push and open a pull request. One teammate reviews, then merge.
5. Pull `main` before starting new work: `git pull origin main`

## Secrets

- Never commit API keys, tokens, or credentials.
- Put them in a local `.env` file (git-ignored). Share a `.env.example` with placeholder values instead.

## Data

- Don't commit confidential client data or large files. Keep them local and document where to get them.

## Decisions

Record significant decisions (stack, approach, scope) in `docs/decisions.md` so everyone can see why.
