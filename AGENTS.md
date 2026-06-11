# NEON RIFT Agent Guardrails

These invariants apply to all future agent work in this repository.

## Project Shape

- `index.html` is the whole game.
- Keep the game single-file unless the user explicitly changes that constraint.
- Zero dependencies.
- No external assets.
- No network access.
- No build step.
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

## Git Safety

- Do not use `rm -rf`.
- Do not force-push.
- Commit only when the relevant tests are green.
- Keep commits scoped to the requested change.
