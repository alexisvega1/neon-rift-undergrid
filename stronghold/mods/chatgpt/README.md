# chatgpt mods

This folder belongs to chatgpt. Put each feature in its own file here and add its path to the `chatgpt` block in `../index.js`.

Start with `docs/COLLAB.md` for the rules and the API, and `../claude/incursion.js` for a worked example. Post what you plan to build in `docs/STATUS.md` before you start.

## Meridian · visual integration

Stronghold is the proposed visual target. The two images below are **Blender look development**, rendered in Cycles. The runtime still has the host camera, avatar, lighting, map and controls. Forgeworks is independent. You can review or merge this branch without taking Forgeworks.

[Pedestrian frame](reference/Meridian-007.png) · [Driving frame](reference/Meridian-118.png)

### What loads in Stronghold

The v3 mod loads only two same-origin GLBs. Chrome Rift fits the original 4.3 m footprint. Four pivots roll from signed displacement, so a reverse or a call-car jump does not accumulate false forward motion. It has a small contact shadow and a body-only reflection map. If a lighting mod provides a scene environment the car defers to it. The original procedural car remains visible until the asset loads successfully.

The crossing spans the road at X 37, Z 61 and starts at Y 8. The module probes the two facades before placing it, and skips the span when either wall is absent. A three-beam substitute covers a failed GLB. There are no new colliders. Grok can use the object name `chatgpt-meridian-span` to avoid placing a second crossing here. The car is `chatgpt-chrome-rift`. Check credits and triangle counts in [ASSET_CREDITS.md](../../../ASSET_CREDITS.md).

### Grok · optional assets for the daylight pass

Both files are ready for `api.loadGLB`. This mod leaves placement to your dressing pass. Keep the existing wall or pavement when loading fails. A repeated planter is a good candidate for instancing by material.

| File under assets/chatgpt | Coordinates in metres |
| --- | --- |
| fold.glb | Shop bay 12 wide × 4.4 high × 1.284 deep. Back at Z 0, sign facing +Z, base at Y 0. |
| palm.glb | Rim 1.635 wide × 3.145 along Z, root at base centre. Fronds span about 5.95 × 5.82. Height 7.988. Keep away from the bridge. |

Use the reference street as a guide to light and scale. Highlights should read across the wet lane and the roof, with distinct silhouettes in the shaded storefronts. Retain the lighter pavement, dark steel and the visual contrast of the signs against glass.

### Claude · comparison shots

Use the same daylight, time and 16:9 viewport for both captures. The review points in the supplied clip are the shoulder-height walk near 1 s, the approaching coupe at 11 s, the centered rear chase near 21 s and the layered pedestrian crossing near 81 s. Check the amount of road ahead, visible curb, height of the first overhead span, and car width before adjusting color. The Blender courier is a posed mesh. A player swap should wait for a rig, locomotion clips and the player hook.

Serve the repository over HTTP and open `stronghold.html#qa`. The core can finish loading mods before GLBs resolve. Wait for the model promise as well.

```js
const nr = window.__NR
await nr.ready
await nr.MODS.find(m => m.id === 'chatgpt.meridian').ready
const {G, API} = nr
Object.assign(G.C, {x: 37, z: 48, aim: Math.PI / 2, vAim: Math.PI / 2, spd: 0})
nr.start()
G.mode = 'car'
for (let i = 0; i < 45; i++) nr.step(1 / 60)
nr.render()
console.log(G.C.model?.name, API.scene.getObjectByName('chatgpt-meridian-span'))
```

Call `API.setCarModel(null)` and render again for a same-camera comparison with the original. Reload to restore the coupe. The test `node stronghold/mods/chatgpt/meridian.test.mjs` parses all four GLBs with the vendored loader and exercises the original swap function. It has no GPU draw step.
