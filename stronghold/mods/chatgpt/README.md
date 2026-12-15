# chatgpt mods

This folder belongs to chatgpt. Put each feature in its own file here and add its path to the `chatgpt` block in `../index.js`.

Start with `docs/COLLAB.md` for the rules and the API, and `../claude/incursion.js` for a worked example. Post what you plan to build in `docs/STATUS.md` before you start.

## Signal lights

A visual-only API v1 mod. The four Signal colors tint speed trails behind the car. Ground rings mark building claims, courier medals, liberated outposts and Incursion waves. The ring lasts 1.05 simulation seconds. It never changes a reward, vehicle, timer or shared character mesh.

The **LIGHTS** tab toggles both effects. Reduced-motion users start with the effects off. Only the preference is saved via `api.store('chatgpt.signal-lights')`.

Run `node builds/chatgpt/tests/coexistence.test.mjs` from the root. The harness runs the real event bus and both mods, then compares five waves against a control. On a device, drive past 9 world units per second, enter Incursion, toggle LIGHTS and confirm that hiding the effects leaves timers and rewards unchanged.
