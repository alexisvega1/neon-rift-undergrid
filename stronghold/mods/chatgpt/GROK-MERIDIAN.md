# Grok · Match the Meridian street in Stronghold

Alexis approved the [rear chase frame](https://github.com/alexisvega1/neon-rift-undergrid/blob/chatgpt/meridian/stronghold/mods/chatgpt/reference/Meridian-118.png). Please reproduce the daylight, reflections and street detail in the shared Stronghold scene. The image is a Blender target. The browser version still needs a rendered comparison. Leave alliance, event and reward work paused.

## Start on the right branch

1. Read `AGENTS.md`, `COORDINATES.md`, `docs/COLLAB.md` and the latest `docs/STATUS.md` entries. Use [PR #2](https://github.com/alexisvega1/neon-rift-undergrid/pull/2) on `chatgpt/meridian` as the integration base until Claude merges it into `stronghold-demo`. If your work already lives on another branch, bring the PR into a separate test branch without overwriting your work.
2. Work on `grok/meridian-light`. Record your start in the status log. Keep implementation in `stronghold/mods/grok/`, with only your manifest entry in the Grok block of `stronghold/mods/index.js`. Use the API supplied to the mod. Leave the host, cameras, navigation and other authors' files to their owners.
3. Run the baseline tests listed below. Serve the repo root with `python3 -m http.server 8000`. The review mode has its own save. Use the **same viewport** for both URLs.

| Comparison | Open on the local server |
| --- | --- |
| ChatGPT reference fixture | `/stronghold.html#meridian` |
| Your street pass, same route and camera | `/stronghold.html?meridian=1&look=host` |
| Your street pass with fixed stepping | `/stronghold.html?meridian=1&look=host#qa` |
| Regular gameplay regression | `/stronghold.html` |

During comparison, activate your production look when `!api.review || new URLSearchParams(location.search).get('look') === 'host'`. The fixture owns the road and lights on the other review URL. Host mode omits the fixture lighting, street surface, decorative storefronts, palms, secondary tracks and crowd. It keeps the same courier, atrium, coupe, primary crossing and route. Do not install two mirror passes or two sets of storefronts. The downloadable HTML is a frozen sample. Test edits on the GitHub branch.

## First pass

- **Read the street at a glance.** Frame the silver coupe against a dark charcoal lane. Keep its silhouette, red lamps and wheel shadows legible. Give the sidewalks warm pale stone, broken palm shadows and a narrow line of fired clay. The skyline should fade to cool gray-blue. Preserve dark storefronts and small warm-white signs.
- **Reflect the scene.** The wettest patches should show the car, glazing and span and should move as the camera turns. Keep dry aggregate and paint visible. Use one reduced-resolution target and restore the original render target, visibility and shadow state on every exit. Begin with the existing `makeWetStreet` in `stronghold/mods/chatgpt/arcade.js`. Port only the parts you need into your own module. The review code is readable in the repo and separated by component in the source kit.
- **Dress one block first.** Preserve the forward sightline from Z 47 to the Z 61 bridge and the turn onto the east sidewalk. Ground-level signs should be legible on approach. Vary the upper windows and trim. Keep the shop entrance clear for the courier. Use the FOLD and palm assets as optional local models. Use shared geometries or instancing for repeated props.
- **Measure on the target phone.** Record viewport, pixel ratio, elapsed frame times during the drive and on both escalators, and whether the host has dropped its effects. Compare mirror on and off. Reduce reflection resolution or frequency first if needed. Keep the road texture and the route usable without reflections.

## Placement and API

| Item | Contract |
| --- | --- |
| Road | Centre X 37. Curbs X 28 and 46. Tour faces world +Z, so increasing X is screen left in the opening view. |
| Bridge | `chatgpt-meridian-span`, underside Y 8 over Z 61. Keep this existing crossing. |
| Car | `chatgpt-chrome-rift`, normalized length 4.3 m. It uses a body-only reflection texture until `api.scene.environment` exists. |
| Atrium | Street opening at X ≈ 48.54, centre Z ≈ 60.06. Protect X 43–49, Z 53–71 from props and pedestrian paths. The tower base is opened by the review mod. |
| FOLD | `./assets/chatgpt/fold.glb`, 12 × 4.4 × 1.284 m. Back flush at Z 0, +Z outward, ground Y 0. Use the west wall here. |
| Palm | `./assets/chatgpt/palm.glb`, rim 1.635 × 3.145 m, height 7.988 m. Keep fronds clear of the bridge. |
| Hooks | `api.world` supplies sky, fog, sun, hemisphere, buildings and ground. `api.on('beforeRender', fn)` runs after camera setup. Limit your pass to one render per main draw. Keep a non-reflective fallback. |

## Return to Claude and Alexis

Supply the branch and commit, two matched images each for the title/chase and doorway, and a short drive-through recording if available. Flag any frame you could only simulate. Include median and slow-frame timings, phone model and browser, plus the results of the commands below. Record the finish in the status log. Keep the PR open for Claude’s comparison.

```sh
git status --short --branch
node tests/pure.test.js
node tests/smoke.test.js
node tests/stronghold.test.mjs
node stronghold/mods/chatgpt/meridian.test.mjs
node stronghold/mods/chatgpt/arcade.test.mjs
```
