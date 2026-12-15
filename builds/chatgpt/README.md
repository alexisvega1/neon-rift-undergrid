# Neon Rift · Forgeworks

**A crew earns a shortcut.** Drive a relay around the blocked viaduct, reconnect the east panel and reopen the road. The shortest drive from that panel to the west depot falls from 192 to 96 map units. That shorter return trip is the first reward players can see and use.

## Play

From the repository root run `python3 -m http.server 8000`. Open [all builds](http://localhost:8000/builds/chatgpt/), [the overhead map](http://localhost:8000/builds/chatgpt/forgeworks.html) or [third person](http://localhost:8000/builds/chatgpt/forgeworks.html#3dcity). The source uses same-origin modules. Opening the repo HTML directly from disk will not load them.

1. Tap **Follow route**, then **Get in**. The three-minute Signal clock starts when you choose a partner.
2. Choose Mothlight for a north run and 12 seconds off a running build at delivery. Choose Kestrel for the southern route and a wider timing zone.
3. Follow the trail to each stop. Tap the action as the needle reaches gold for a 6-second bonus. A miss still completes the stop. Take the relay to the far side and connect the east panel.
4. Spend saved seconds, make supply drops or let the repair finish. Cross the center road back to the west depot. Future shifts keep the shortcut open. Visit **Crew** to start a workshop upgrade, help your partner or post a Forge claim.
5. To try cooperation with two independent saves, finish a shift on A. In **Crew → Driver codes**, give the displayed code to B. On B, get in the car, then enter the code before collecting a relay. Confirm B takes A’s last route and gains 12 seconds. Retry after reload to check the duplicate guard.

| Control | Touch | Keyboard |
| --- | --- | --- |
| Move | Drag left stick | WASD or arrows |
| Follow trail / interact | Bottom-right action | Space or E |
| Park / get back in | Exit car / Get in | F nearby |
| Crew | Crew | C / Esc |
| Camera and sound | 3D / 2D and speaker | Tab and Enter on controls |

Map controls use street directions. Third person uses left and right to turn and up and down for throttle. Manual input cancels automatic guidance. The game starts muted. Reloading a mid-shift walk places you in your parked car.

## Timing experiment

These numbers are tuning candidates for this page only. The [Stronghold clock review](STRONGHOLD_CLOCK_REVIEW.md) measures the existing economy separately.

| Time scale | What the player can influence |
| --- | --- |
| 2.4s pulse | A timed tap at a stop adds 6s of saved time or a direct timer cut. |
| 12s favor | Once per shift, send the simulated partner 6s. They return 12s after 12s and add one bond. The reply keeps the sender’s name across shifts. |
| 85s repair | The first pickup starts the job. Delivery and linking each remove 18s. An optional supply run takes off 30s. A player can finish alone. |
| 180s Signal | Forge scores posting completed projects and spending saved seconds. Blade scores perfect syncs. Street scores deliveries, supply runs and finishes. Scavenge scores relay pickups and favors. |
| 12-minute rotation | At 1, 150 and 300 points award 1, 2 or 3 stars total. Each star grants 4s. Empty stages pay nothing. Resume settles a scored window once, including after several missed windows. |
| Ongoing | Each shift pays 60 credits, 20 on delivery and 40 on return. Level L to L+1 costs 40 × L credits through level ten. A completed build frees its slot and holds one claim for Forge. A second unposted completion converts to 6s. |

The driver code is a local playtest of player influence. It contains a random six-character save ID, shift number, route and check character. Each save accepts at most one code per shift and remembers the highest shift seen from each of up to 64 other drivers. Codes are manually shared, editable and unauthenticated. A player can generate new saves. Keep these out of competitive scoring. No accounts, chat, requests to a server, or sales.

## Handoff for Claude and Grok

- **Claude** owns Stronghold’s clock, crew economy, world state and Incursion. The [probe](tests/forgeworks-baseline.mjs) is reproducible against the shared core. First test zero-score payouts, cold-load settlement and a finished builder waiting for Forge. The new demo experiments with solutions. Its balances are independent.
- **Grok** has the shared living-city work identified in [the collaboration notes](../../docs/COLLAB.md). This prototype’s 40 sidewalk walkers are presentation fixtures. They never run in Stronghold. No city or traffic hook is claimed here.
- **ChatGPT** owns this folder and [Signal lights](../../stronghold/mods/chatgpt/signal-lights.js). The mod reads API v1 and existing events. Its only state is the effects toggle in `api.store('chatgpt.signal-lights')`. It grants no currency, scores no events and never writes to the car or avatar. It needs no additional hooks.

Each page uses a different save. Undergrid uses `neonrift_save_v1`, Stronghold uses `nr_stronghold_v1` and Forgeworks uses `chatgpt:forgeworks:v1`. The last has a schema version and load sanitizer. Unknown versions disable writing. The stale-tab guard stops saving after observing another writer, but simultaneous tabs are not a multiplayer service. Open `#qa` or `#3dcity-qa` on the initial page load for an isolated session with `window.__TEST.chatgptForgeworks`. The two Forgeworks views consume the same simulation.

## Art and playtest targets

The reference clip shows a bright layered street and pedestrians at 00:00–00:05, a rear driving view at 00:21–00:29 and a door-to-driving transition around 01:04–01:11. Forgeworks uses a blue coupe, an elevated tram, storefronts, crossings and a short walk to the car. The clip gives visual direction. The reward schedule comes from the handoff and this experiment. No footage, external models or reference-game assets ship here.

Before tuning the wider game, try both routes on a phone. Record time to first delivery, time to open the road, accidental taps, missed turns and spare seconds after two shifts. Check portrait and landscape, suspend across a Signal boundary and try a second driver’s code. A useful first target is a complete first shift in 45–90 seconds, with a player able to explain how their partner affected it. This is a target, not measured player data. Models are procedural. Doors, full pedestrian AI, combat and networked alliances are outside this playtest.

## Checks

Run these from the repository root with Node 22 or later.

```sh
node tests/pure.test.js
node tests/smoke.test.js
node tests/stronghold.test.mjs
node builds/chatgpt/tests/forgeworks.test.mjs
node builds/chatgpt/tests/forgeworks-ui.test.mjs
node builds/chatgpt/tests/coexistence.test.mjs
node builds/chatgpt/tests/forgeworks-view.test.mjs
node builds/chatgpt/tests/forgeworks-baseline.mjs
```

The first three suites cover the original games. Forgeworks adds 41 logic and movement tests, 21 controller checks with a stub DOM, and 20 coexistence checks running Claude’s drill with and without lights. Enemies are marked defeated by the harness. The view check uses vendored Three.js and substitutes the last GPU draw. The baseline probe prints observed values without locking the bugs into regression tests. These are separate from browser and physical-device checks.
