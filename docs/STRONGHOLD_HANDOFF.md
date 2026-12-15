# NEON RIFT: STRONGHOLD — handoff

Written 2026-12-15 for whoever picks this up next (human or AI). It covers what exists, how it is built, what was and was not tested, and what to do next. Read `AGENTS.md` and `COORDINATES.md` first; their rules apply to this page too.

**More than one assistant now works here.** `docs/COLLAB.md` has the branch rules, file ownership and the mod API; `docs/STATUS.md` is the running log of who is building what. Since this handoff was first written, the page gained a mod system and one mod, Incursion (`stronghold/mods/claude/incursion.js`).

## What this is

`stronghold.html` is a standalone, playable third-person open-world demo that sits next to the original game (`index.html`). It does not touch `index.html`, its saves, or its tests.

The goal of the project: combine open-world action play (driving, on-foot blade combat, liberating territory, in the spirit of GTA, Cyberpunk 2077 and Ghost of Tsushima) with the reward and social structure of 4X mobile games such as Whiteout Survival (a gating core building, build timers, staged scoring events, alliances, daily loops).

The one deliberate design change from the mobile-game model: **play is the speedup**. There is no shop, no pay-to-finish button, and no countdown offers. Kills cut build timers and courier races pay out time chips. How the game earns money is an open decision that belongs to the owner (see "Open decisions").

## Where things are

| Item | Location |
|---|---|
| Repo | `alexisvega1/neon-rift-undergrid` |
| Branch | `stronghold-demo` (branched from `main` at `cbd617f`) |
| The demo | `stronghold.html` (one file, about 88 KB, no build step) |
| Logic tests | `tests/stronghold.test.mjs` (47 tests) |
| This document | `docs/STRONGHOLD_HANDOFF.md` |
| Three.js | `lib/three.module.min.js`, vendored r165 (sha256 `1af5bef9…4a87fa`, identical to npm `three@0.165.0`) |

A copy is also published as a private Claude artifact for phone testing. That copy is identical except that it imports Three.js r165 from jsDelivr, because the artifact host cannot serve the vendored file.

## Run and test

```sh
python3 -m http.server 8000        # the page uses an ES module import, so file:// will not work
# open http://localhost:8000/stronghold.html

node tests/stronghold.test.mjs     # 56 passed
node tests/pure.test.js            # 134 passed (original game, unchanged)
node tests/smoke.test.js           # 194 passed (original game, unchanged)
```

QA mode: open `stronghold.html#qa`. The animation loop does not start, and `window.__NR` exposes `{G, IN, FX, S, step(dt), render(), start(), hits, score, hitEnemy, startDuel, startUpgrade, claimJob, useChip, openPanel, closePanel, power()}` so a headless browser can step the simulation and render single frames.

Headless Chrome flags that worked: `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.

## How the file is laid out

Everything is in one `<script type="module">`, in this order:

1. **PURE block** (`/* ==== PURE BEGIN ==== */ … /* ==== PURE END ==== */`). No DOM and no Three.js. The test file evaluates this block directly, the same way `tests/pure.test.js` does for `index.html`. It holds:
   - Carried over verbatim from `index.html`: `mulberry32`, `hashStr`, `lerpAngle`, `headingForward`, `headingToYaw`, `chaseCameraPose`, `vehicleDriveMove`, `FACTIONS`.
   - World grid constants: `N=7` blocks, `BLOCK=56`, `ROAD=18`, `PITCH=74`, `HALF=268`.
   - Buildings, costs, timers, power, prerequisites: `BUILDINGS`, `buildTime`, `buildCost`, `buildPower`, `canUpgrade`.
   - The event system: `STAGES`, `stageAt`, `stagePoints`, `rivalStageScore`, `rivalPower`, `rankOf`, `bandFor`.
   - Income, album, contracts, save: `incomeRate`, `vaultAmount`, `ALBUM`, `CONTRACTS`, `newSave`, `sanitizeSave`.
2. **Boot, save, audio.** `localStorage` key `nr_stronghold_v1`, wrapped in try/catch. Synth audio only.
3. **Renderer and post-processing.** A hand-written bloom, chromatic aberration, vignette and ACES pass. It switches itself off if the frame rate stays under 24.
4. **World.** One instanced draw for buildings; windows are drawn in the fragment shader from world position. Ground is a tiled canvas texture. Collision is axis-aligned boxes in a per-block map (`hits(x,z,r)`).
5. **Figures and car.** Procedural box figures and a procedural car. Every entity's nose is local +Z, per `COORDINATES.md`.
6. **Effects, input.** Touch stick, look-drag, buttons, keyboard.
7. **Game state `G`, entities, combat, standoff, driving, courier runs.**
8. **Meta systems, panel UI, tracking, HUD, camera, main loop.**

## Systems and their numbers

**Stronghold (the gate).** Four buildings, levels 1 to 10. The Core caps every other building. Core level L to L+1 needs the Dojo at L and a partner at L (Lab on odd L, Garage on even L). Timer is `15 × 1.55^(L−1)` seconds (Core ×1.6), reduced 3% per crew member up to 30%. One builder at the start; a second unlocks when the first outpost is freed. A finished build waits for a manual **claim**; power is only added at claim time.

**Speedups.** Each kill cuts 2 s from running builds, each perfect parry 1 s. Time chips come in 1-minute and 5-minute sizes and are earned from courier medals, outposts, contracts and event rewards.

**The Signal (staged scoring event).** Four stages of 180 s rotate forever: FORGE (power gained at claim, seconds skipped with chips), BLADE (kills, perfect parries, standoff kills, outposts), STREET (checkpoints, medals, ram kills), SCAVENGE (echoes, vault claims, contracts). Actions score only during their own stage, which is what makes holding a claim or a chip worthwhile. Eleven simulated rivals climb deterministic score curves. Reward bands at stage end: 1st, 2nd–3rd, 4th–6th, 7th and below.

**Crew (alliance stand-in).** Crew size is 2 plus freed outposts, up to 8. Crew members periodically cut time from a running build and post it in the feed, and they ask for help back (a "Help all" button pays a little scrap). Crew chat gives timing advice, for example to hold a claim until FORGE opens. The first five rivals are flagged as crew, and the event board shows the crew total and the player's share.

**Combat.** Three-hit combo, dodge with invulnerable frames, parry with a 0.18 s perfect window. Two stances: STONE breaks brutes, WIND breaks blades and gunners; the blade colour matches the enemy colour it beats. Enemies telegraph with a glint: blue can be parried, red must be dodged. Gunner shots can be parried back. At most two enemies wind up at once. A resolve meter (three pips) fills from kills and parries and is spent to heal.

**Standoff.** Offered when approaching an unalerted outpost from 15.5 to 27 units. Hold to draw, release when the enemy lunges (window 0.36 s, shrinking 0.03 s per chain link). Chain length is `1 + floor(Dojo level / 3)`.

**Driving.** Arcade car with boost and handbrake drift, built on `vehicleDriveMove`. The chase camera comes from `chaseCameraPose`. Ramming damages enemies. A "Call car" action brings the car to the nearest road.

**Courier runs.** Three start beacons. Six checkpoints along a random road route; gold, silver or bronze by time against par.

**Other loops.** Vault (idle income from held outposts, capped at two hours, accrues while away). Five daily contracts and a daily chest. Twelve collectible echoes in three faction sets, each set giving a permanent bonus. A gold "guiding wind" particle stream points at the tracked objective.

## What was tested, and what was not

Tested:
- 47 pure-logic tests pass; the original 134 and 194 still pass.
- Headless Chrome (software renderer): title, on-foot, combat, driving, standoff win, panel, portrait and landscape layouts all rendered and were checked by eye.
- A 6,000-step random-input run with two forced stage rollovers, a build, a claim and panel open/close produced no page errors.

Flaky, pre-existing:
- `tests/smoke.test.js` failed once in about fifteen runs on "RPG state persists through localStorage round-trip" (`k1 quest rep missing from save`). It passed twelve times in a row afterwards, six on this branch and six on `main`, and this branch does not change `index.html`. The test's own comment says world events can shift faction rep between tests, which is the likely cause. Worth fixing so a red run means something.

Not tested:
- **No run on a real phone or a real GPU.** Frame rate, touch feel, and the parry and standoff timing windows are unverified by a human.
- The jsDelivr import in the published artifact copy was not loaded from the build machine (the vendored file's hash was matched against npm instead).
- Audio was not listened to.
- Balance (costs, timers, rival score targets, enemy health) is a first guess and has not been played through.

## Known gaps

- Figures are box stand-ins. The repo's GLB cars, avatars and weapons are not wired in. If they are added, follow `COORDINATES.md`: use the existing `r3dGlbVehicleMetrics` normalisation for cars and the humanoid path for characters, and keep the procedural versions as fallbacks.
- Crew and rivals are simulated locally. There is no server, no accounts, no real chat.
- No wanted or heat system, no pedestrians, and ambient traffic has no collision.
- No pause menu, settings, or sound toggle.
- Camera collision only shortens the boom against building footprints.
- `README.md` has only a short section on this page.

## Suggested next steps

1. Play it on a phone and tune the timing windows, enemy health, costs and rival targets.
2. Replace the simulated crew and rivals with a real backend behind the same calls. The seams are `rivalStageScore`, `rivalPower`, the crew-help block in `tickMeta`, `helpAll`, and `settleStage`.
3. Wire in the GLB car and avatar with procedural fallbacks.
4. Add a shared defence event (waves attack held outposts; crew reinforce each other).
5. Add a heat system and denser street life.

## Open decisions (owner's call)

- **Monetisation.** The demo has none. The retention structure (social obligation, staged scoring, timers) is in; pay-to-skip, fake discounts and countdown scarcity are out. Lawsuits against other publishers in this genre have targeted exactly those sales practices, so any paid layer needs legal review before it ships.
- Whether this replaces, merges into, or stays separate from the original `index.html` game.
- Whether to keep the single-file, no-build constraint as the page grows.

## Rules to keep

From `AGENTS.md`: no build step, no CDN in the repo copy, vendored Three.js only, procedural fallbacks for every asset, do not rewrite or remove the original game, run the tests before and after changes, commit only when green, no force-push. Orientation goes through `headingForward` and `headingToYaw` only.
