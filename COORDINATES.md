# COORDINATES.md — the one forward convention

This file is the **single source of truth** for orientation in Neon Rift's 3D
mode. The vehicle-orientation and chase-camera bugs recurred across many
sessions because mesh rotation, GLB import, and camera each derived "forward"
independently. They no longer do. If you are about to add a rotation constant,
a manifest flag, or a camera rewrite — read this first; the change almost
certainly belongs in one of the three contract points below or nowhere.

## The contract

1. **Game forward is local +Z.** Every 3D entity — vehicle nose, character
   face, NPC, parked hull — points along its own +Z axis after import. No
   exceptions, no per-model knowledge anywhere downstream.

2. **Heading.** Gameplay heading `aim` (radians) moves an entity along world
   `(cos aim, sin aim)` in the 2D plane, mapped to 3D world XZ as
   `x = cos aim`, `z = sin aim`.

3. **Two functions convert heading → space. Only these. Ever.**
   (defined in index.html's PURE block, beside `chaseCameraPose`)
   - `headingForward(aim)` → world forward unit vector `{x, z}`.
     Consumers: movement (`vehicleDriveMove`), chase camera, cockpit camera,
     trail/FX direction.
   - `headingToYaw(aim)` → `rotation.y` for a +Z-forward mesh
     (= `π/2 − aim`). Consumers: every mesh that has a heading.

   They are locked together by construction: a +Z-forward mesh rotated by
   `headingToYaw(aim)` has world forward exactly `headingForward(aim)`. The
   chase camera positions at `pos − headingForward·back` and looks at
   `pos + headingForward·lookAhead`, so **mesh and camera cannot disagree**
   unless an import violates rule 1. `turnLead` exists only in the cockpit
   look-target; it never touches the chase camera.

## GLB import normalization (rule 1 is enforced here)

`r3dGlbVehicleMetrics(g, entry)` normalizes every imported car **at load,
from geometry, regardless of how the artist exported it**:

- **Length axis:** the longest XZ-plan extent becomes local Z
  (`glbVehiclePlanAlign`).
- **Nose sign:** a car's roof/cabin mass (top 35% height band, plus any wing)
  sits over the tail half. If the roof-band vertex centroid is at +Z the car
  is facing −Z and gets flipped (`glbRoofOffsetZ` + `glbVehicleForwardFlip`).
  Validated against all nine shipped cars with real renders
  (`tests/orientation_lab.html`) and offline geometry
  (`scripts/analyze_glb_orientation.mjs`).
- **CRITICAL placement detail:** alignment rotations are applied to the
  **inner template child**, never the outer group. The render loop owns the
  outer group's `rotation.y` (writes `headingToYaw(aim)` every frame) and
  silently erases anything stored there. That erasure is precisely why six
  generations of manifest flags "shipped fixed" and regressed.

**The manifest carries no orientation flags.** `forward` ('+z'/'-z') and
`planForward` ('x'/'z') still exist as *escape hatches* for a genuinely
pathological model (e.g. a scene whose junk geometry defeats both heuristics)
— but the shipped manifest has none, `rotation` is 0 for every ground car,
and the pure suite asserts it stays that way. If you ever add one, document
the pathology next to it.

## Characters (humanoids are NOT vehicles)

Vehicle normalization ("longest axis = length") is wrong by construction for
an upright humanoid, whose longest axis is height. Characters use the
humanoid path in `r3dLoadGlbAsset` (`kind:'humanoid'` in `GLB_ASSET_SPECS`):

- **Up is +Y** (glTF standard), never re-derived from the bbox.
- **Scale** targets `h` (height in meters) using the **Y extent** — never
  bbox-longest; a mid-stride walk pose is wider than tall.
- **Feet on the ground**: bottom of the scaled bbox sits at y = 0.
- **Facing** is declared per asset (`facing: '+z' | '-z' | '+x' | '-x'`, the
  raw model's face direction) and normalized to game-forward +Z at load —
  never guessed from geometry.
- Skeletal clips are kept on the asset and driven by an `AnimationMixer`
  (`r3dBuildAvatar` / `r3dUpdateAvatar`); without a ticked mixer a skinned
  GLB is a T-pose. Skinned templates are used directly, not `.clone()`d
  (cloning breaks SkinnedMesh↔bone bindings without SkeletonUtils).

To swap the player model: edit the single `player_avatar` entry in
`GLB_ASSET_SPECS` (path, `h`, `facing`) — nothing else.

## What guards this

- `tests/orientation.test.mjs` — runs the **real** `r3dGlbVehicleMetrics`,
  `headingToYaw`, `chaseCameraPose` with real three.js against synthetic cars
  authored nose-backward and nose-sideways. Asserts the normalized nose is
  +Z, survives per-frame yaw writes, and the camera sits behind the rendered
  nose at headings 0, π/2, π, 3π/2. Wired into `tests/run20.sh`.
- `r3dDevChaseInvariant` (runtime) — ~2×/s in chase cam, compares the
  camera's look direction with the hull's *rendered* nose direction
  (world-transform nose/tail markers) and `console.error`s loudly if their
  dot product drops below 0.5.
- Pure-suite tests assert the heading-function lock and the flag-free
  manifest.

## The trap (why green tests lied before)

The smoke/pure harness runs against a DOM stub with no WebGL and (formerly)
re-implemented the orientation math it claimed to test; the garage crash was
unreachable because the stub's `querySelectorAll` returned `[]` and the
renderer bailed early. **A green stub suite is not evidence the browser path
works.** Anything touching real geometry or the real canvas needs either
`tests/orientation.test.mjs`-style real-math coverage or a browser check
(`tests/orientation_lab.html`, headless Chrome).
