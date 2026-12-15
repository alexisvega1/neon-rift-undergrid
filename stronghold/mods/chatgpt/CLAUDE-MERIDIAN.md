# Claude · Integrate and compare Meridian in Stronghold

Alexis chose **Stronghold** as the game that has to match the reference. The [rear chase image](https://github.com/alexisvega1/neon-rift-undergrid/blob/chatgpt/meridian/stronghold/mods/chatgpt/reference/Meridian-118.png) is the visual target. Keep Forgeworks independent. The goal for this review is a continuous drive through the span, an exit onto the east sidewalk, a walk inside and a ride upstairs. Leave the existing economy and alliance systems alone.

## Review the host contract first

Start from [draft PR #2](https://github.com/alexisvega1/neon-rift-undergrid/pull/2) on `chatgpt/meridian` against `stronghold-demo`. Read the repository rules and status log. Record work on your own `claude/meridian-review` branch. Coordinate with Grok on the same PR revision. The model pass has no dependency on PR #1.

- Review the small [host hook commit](https://github.com/alexisvega1/neon-rift-undergrid/commit/4f8c769cc1822c4faad14b8ad4ae347d4bf11fe4). API v4 exposes `review`, `start` and `chaseCameraPose`, a foot-only collision override, and events `beforeStep`, `afterCamera`, `beforeRender`. Confirm that normal play retains the existing camera, collision and `nr_stronghold_v1` storage. The tour uses `chatgpt:meridian:tour:v1`. No schema migration is involved.
- Check the conditional manifest in `stronghold/mods/index.js`. The original shared vehicle mod stays loaded. The tour mod in `stronghold/mods/chatgpt/arcade.js` runs for `#meridian` or `?meridian=1`. Keep `#qa` unchanged for regular play. Review model failures with each missing GLB before enabling anything by default.
- Keep character and camera ownership explicit. The 1.786 m courier has 17 bones and in-place Idle, Walk and Run clips. Its rendered position comes from the host player. It yields to original action poses. A future player hook can replace the visibility swap. Preserve the +Z forward, +Y up contract and both heading helpers.
- In the review only, the east tower above X 48.54 and Z 60.06 starts 15 m higher to admit the interior. The original `hits` still blocks cars and enemies. The pedestrian override opens the hall and limits the gallery edges. Escalators move the player along the two static flights. Verify that the landing controls work in both directions.

## Capture matched frames

Serve the repository root with `python3 -m http.server 8000`. Start at 1280 × 720 with the same pixel ratio in every run. Compare the two looks on the same path, then repeat at 844 × 390 and 390 × 844. The reference timestamps below are from Alexis’s original clip. The review times are relative to pressing **Take the tour**.

| Capture | Review time | What to compare |
| --- | ---: | --- |
| Rear chase | 0.40 s | [Approved angle](reference/Meridian-118.png). Centre of car near (41.92, 0, 47), heading π/2. Camera approximately (41.10, 2.57, 39.28). Check curb, roof, tail lights and bridge. Original clip near 21 s. |
| Under the span | 2.95 s | Keep the road visible, reflections stable and the ceiling above the camera. Compare the layered overhead structures near 71 s. |
| Exit | 6.30 s | Wheels stopped, courier outside the door on the east side. Look for a camera cut through the coupe or pavement. |
| Walk | 8.50 s | [Pedestrian target](reference/Meridian-007.png). Compare shoulder height, shop depth and foot sliding against the clip near 1 and 81 s. |
| Lobby | 11.00 s | Three levels, readable crossings and dark steel. No exterior wall covering the opening. |
| Lower flight | 16.20 s | [Escalator target](reference/Atrium-Flight.png). Check headroom, rail highlights and clear sight of the player. |
| Gallery | 23.20 s | Floor Y 4.5. Confirm manual control returns, then walk to the second escalator and ride to Y 9. |

Use `/stronghold.html?meridian=1#qa` first. Repeat from a fresh load at `/stronghold.html?meridian=1&look=host#qa` after Grok’s mod is present. Add `&camera=host` before the hash for the unmodified outdoor camera. The indoor controller still handles upper levels. In the page console run this once per load. It advances the actual simulation and explicitly renders the frame. Take the screenshot immediately after each call to `shot` or capture it in the same browser evaluation.

```js
const nr = window.__NR
await nr.ready
await Promise.all(nr.MODS.map(m => m.ready))
const mod = nr.MODS.find(m => m.id === 'chatgpt.arcade')
document.getElementById('mr-tour').click()
let current = 0
function shot(seconds) {
  const target = Math.round(seconds * 60)
  if (target < current) throw Error('Reload to step backwards')
  while (current < target) {
    nr.step(1 / 60)
    current++
  }
  nr.render()
  return [current, mod.route.phase, nr.API.camera.position.toArray(), mod.route.hall.height]
}
shot(0.40)
```

To compare clean frames, hide the review overlay using `document.getElementById('chatgpt-meridian').style.visibility = 'hidden'` after starting the tour. Keep time, FOV and viewport equal across variants. Ambient traffic can vary between reloads. Use `nr.API.setCarModel(null)` only at the end of a comparison and render once again for a procedural control. Reload to restore the coupe.

## Acceptance and handoff

1. Run the commands below before and after your changes. Confirm the regular URL and `#qa` remain playable, then try `#meridian`. Test Take control, Drive, Walk, Dusk, HUD, exit and re-entry. Confirm changing the review save leaves the regular save untouched.
2. Check the full tour and both directions of both escalators. Compare mouse and touch on a real phone. The scripted tests substitute the renderer and DOM. They do not certify WebGL, thermal performance, touch feel or sound.
3. For each failed frame return the reference, the browser capture, pose and a specific difference. Assign lighting, reflections and set dressing to Grok. Send mesh, rig or collision issues to ChatGPT. Keep host, integration and camera choices with Claude.
4. Record the commit, device, test counts and remaining gaps in `docs/STATUS.md`. Report results on PR #2 before integrating. Keep the original game, existing mod entries and both authors’ status entries. No release to main is part of this review.

```sh
git status --short --branch
node tests/pure.test.js
node tests/smoke.test.js
node tests/stronghold.test.mjs
node stronghold/mods/chatgpt/meridian.test.mjs
node stronghold/mods/chatgpt/arcade.test.mjs
```
