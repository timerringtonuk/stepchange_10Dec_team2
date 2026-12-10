# Integration plan

We build in parallel in `modules/`, then merge the best pieces into one application in `app/`.

## Before anyone writes much code

Agree these as a team and record them in `docs/decisions.md`. They decide whether merging is easy or painful.

- [ ] One language / framework for `app/` (modules can prototype in anything, but only code in the agreed stack gets promoted without a rewrite)
- [ ] The overall shape of the app (e.g. web UI + API, CLI, notebook) and which module feeds which
- [ ] The interface between modules (function signatures, API routes, or file formats)
- [ ] Who is the integration lead (one person who owns `app/` structure and merges)

## Promoting a module into `app/`

1. Module README is complete, including inputs and outputs.
2. Module runs from a clean clone using only its README.
3. Open a PR titled `Integrate <module> into app`. Integration lead plus one other reviews.
4. After merge, the module owner fixes any breakage in `app/`. The original module folder stays as the reference until the final demo.

## Avoiding merge conflicts

- Stay inside your own `modules/<your-name>-<topic>/` folder.
- Don't edit another person's module without asking them. Open an issue or comment on their PR.
- Shared files (`README.md`, `docs/`, `app/`) are small and change often, so pull `main` before editing them and keep those PRs short.
- Don't commit generated files, dependencies or large data.

## Timeline

Fill in once the challenge dates are known: idea locked, modules working, integration freeze, demo.
