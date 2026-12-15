# NEON RIFT Agent Guardrails

These invariants apply to all future agent work in this repository.

## Project Shape

- `index.html` contains all game logic, state, and the classic 2D renderer.
- Runtime must remain static-site compatible on GitHub Pages.
- No build step.
- No CDN or network-loaded libraries; no runtime network access beyond
  same-origin fetches of files committed to this repo.
- Vendored local dependencies only: `lib/three.module.min.js` (pinned r165)
  and `lib/GLTFLoader.js` (r165, import rewritten to the vendored module).
  No other dependencies.
- Local model assets (`assets/`) are allowed only when all of these hold:
  - the license is verified and permits use (record it in `ASSET_CREDITS.md`
    with title, author, URL, license, triangle count, and why it is allowed);
  - the file is committed to the repo (never network-loaded);
  - a procedural fallback exists — procedural generation stays canonical and
    the game must remain fully playable if the asset fails to load.
- All other geometry, textures, and audio are procedural.
- The classic 2D Canvas renderer remains supported as the default fallback.
- 3D must be additive: game state, saves, tests, and gameplay remain
  canonical in the existing systems. The 3D layer is a view, never the
  source of truth.
- New 3D work ships behind `visualMode:'3d'` and the `#3dcity` QA hash
  until reviewed; do not make 3D the default.
- Do not rewrite the game.
- Do not remove existing systems.

## Tests And Coverage

- Before modifying code, run:
  - `node tests/pure.test.js`
  - `node tests/smoke.test.js`
  - `git status`
- If baseline tests fail, stop and report before editing.
- All pure game math must remain testable and covered by `tests/pure.test.js`.
- DOM and gameplay behavior is covered by `tests/smoke.test.js` through `window.__TEST`.
- Stop after 3 failed retries on the same test.
- Report exact test counts after verification.

## Save Compatibility

- Do not break existing saves.
- Existing player progress must be preserved.
- Any save schema change must:
  - bump `SAVE_VERSION`;
  - add a `MIGRATIONS` step;
  - sanitize new fields;
  - add migration tests.
- Never remove or rename save fields without migration.
- Existing QA hashes must keep working.

## Documentation

- Update `README.md` when controls, test counts, or feature behavior change.

## Multi-Agent Work

- More than one AI assistant works in this repository. Before changing anything,
  read `docs/COLLAB.md` (branches, file ownership, the STRONGHOLD mod API) and
  the newest entries in `docs/STATUS.md`.
- Add a `docs/STATUS.md` entry when you start and when you finish a piece of work.
- Stay inside your own folders unless `docs/COLLAB.md` says otherwise.

## Git Safety

- Do not use `rm -rf`.
- Do not force-push.
- Commit only when the relevant tests are green.
- Keep commits scoped to the requested change.
