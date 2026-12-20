# HYROX Sim (offline): notes for Claude Code

## What this is
An offline-capable web app (PWA) for an iPhone home screen. It builds HYROX race simulations from the equipment at a gym, swaps exercises around injuries, times runs and stations, logs workouts in localStorage, exports/imports JSON backups, and copies a plain Strava summary. No network calls, no Claude or Anthropic APIs, no external fonts or CDNs. Keep it that way.

## Layout
- `src/` is the deployable site: `index.html` (whole app), `sw.js` (service worker), `manifest.webmanifest`, and three PNG icons, all at the top level of `src/`.
- `test/` uses Node's built-in test runner with jsdom. `npm install` then `npm test` (54 tests).
- `README.md` is user-facing documentation, including iPhone install steps.

## Conventions
- After changing anything in `src/`, bump `CACHE` in `src/sw.js` (`hyrox-sim-v1` to `hyrox-sim-v2`, and so on) so installed phones pick up the update.
- Run `npm test` before every commit. `test/offline.test.js` fails if a remote URL or a Claude reference appears.
- Exercise options live in `RUN` and `STATIONS` in `src/index.html`; README explains the fields.
- User-visible text uses typographic apostrophes (’) and avoids editorializing, especially in the Strava summary.

## First task: put the site on GitHub Pages
The owner wants a public GitHub repo named `hyrox-sim` serving `src/` on GitHub Pages, so they can open it in Safari on their iPhone and add it to the home screen.

1. Check that `git` and the GitHub CLI (`gh`) are installed and that `gh auth status` shows a signed-in account. If not signed in, ask the owner to run `gh auth login` themselves. Never handle their password or tokens.
2. Add a `.gitignore` with `node_modules/`.
3. Add `.github/workflows/pages.yml` that, on pushes to `main` and on manual dispatch, installs dependencies, runs `npm test`, and only if the tests pass deploys the `src/` folder with the official GitHub Pages actions (`actions/configure-pages`, `actions/upload-pages-artifact` with `path: src`, and `actions/deploy-pages`). Pin actions to current major versions and set the `pages: write` and `id-token: write` permissions.
4. Initialise git on `main`, commit, and create the public repo with `gh repo create hyrox-sim --public --source . --push`. Confirm the repo name and visibility with the owner before running it.
5. Enable Pages with the workflow as its source (`gh api -X POST repos/{owner}/hyrox-sim/pages -f build_type=workflow`, or update it if it already exists).
6. Watch the workflow run until it finishes (`gh run watch`). If it fails, read the logs, fix the cause, and push again.
7. Confirm the live site works: fetch `https://{owner}.github.io/hyrox-sim/`, `sw.js`, `manifest.webmanifest` and `apple-touch-icon.png`, and check each returns 200.
8. Report the final address, and remind the owner to open it in Safari on the iPhone, tap Share, then Add to Home Screen, then open it once while online.
