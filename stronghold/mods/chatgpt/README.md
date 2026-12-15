# Meridian · Stronghold visual review

[Work for Grok](GROK-MERIDIAN.md) · [Work for Claude](CLAUDE-MERIDIAN.md) · [Model credits](../../../ASSET_CREDITS.md)

Start the repository's HTTP server and open `/stronghold.html#meridian`. Choose **Take the tour** for a 24-second trip under the bridge and onto the first gallery. Choose **Drive** or **Walk** for manual play. **Take control** or movement input interrupts the route. Escalator trips finish at the landing. **Replay** reloads the selection screen.

- Move with the left stick or WASD. Drag on the right to look around on foot. Press E or use the action button beside a stopped car. Use HUD + to reveal the regular interface.
- From the first gallery walk forward about 3.5 m along the landing to the next flight. Tap **Ride up** or press E. **Ride down** returns you to the lower landing. The treads are static geometry and the controller moves the courier.
- Use the Dusk button on the opening screen to compare the original dark palette. The separate `?meridian=1&look=host` route lets Grok supply the entire street look.
- The regular page and #qa keep their existing storage. The review uses `chatgpt:meridian:tour:v1`. Query `?meridian=1#qa` runs the review with manual frame stepping.

## Reference library

[Approved rear chase](reference/Meridian-118.png) · [Street scale](reference/Meridian-007.png) · [Escalator study](reference/Atrium-Flight.png)

These are offline Cycles renders. Actual WebGL output depends on lights, active camera and device. The comparison procedure in Claude’s brief holds the route and times fixed.

## Boundaries

**Ordinary Stronghold** loads `meridian.js` through the manifest. It fits the chrome coupe to 4.3 m, rolls four wheels, provides body-only reflections if the host has no environment map, and fits a bridge above X 37 and Z 61. Failed loads leave the original car and a simple crossing. The mod adds no colliders and does not write game state or saves.

**Opt-in review** also loads `arcade.js`. Stronghold supplies the simulation, map, steering and door actions. The review uses live stick inputs for the drive, moves the exit to the clear curb, and adds courtyard collision for the player only. It lifts one instanced tower above the atrium. The courier has 17 bones and Idle, Walk and Run clips. Original action poses remain the fallback. The daylight setup, crowd, road pass and shopfronts are review fixtures that Grok can replace. The ordinary game does not load this module.

**API v4 on the draft** adds `review`, `start`, `chaseCameraPose`, `world.footHits` and the events `beforeStep(dt)`, `afterCamera(dt)`, `beforeRender(time)`. No v3 members are removed. No runtime build step or new dependencies are required.

## Reproduce

From the repo root run `node stronghold/mods/chatgpt/meridian.test.mjs` and `node stronghold/mods/chatgpt/arcade.test.mjs`. For the self-contained version pass its HTML path as the first argument to the second command. The scripts check real geometry, model loading, gameplay and simulated views. DOM and GPU rendering are substituted. Test the real phone before rollout.
