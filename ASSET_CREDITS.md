# Asset Credits

NEON RIFT ships **zero external assets**. Every mesh, texture, sprite, and sound
is generated procedurally at runtime inside `index.html` (plus the vendored
Three.js library, `lib/three.module.min.js`, MIT license). Nothing is loaded
from a CDN or the network.

## Policy

- Prefer procedural meshes over imported assets.
- Do **not** import Cyberpunk 2077 / CD PROJEKT RED assets (including the
  Quadra vehicles) — they are protected IP.
- No CDN or network runtime loading, ever.
- Any future external model must be added to this file with title, author,
  URL, license, triangle count, and the reason it is allowed, **before** it is
  committed.

## Visual references (NOT imported)

The following Sketchfab listings were reviewed as *visual design targets only*
during the 3D vehicle + city readability pass. **No files from these listings
were downloaded, imported, traced, or committed.** They informed proportions
and mood; all in-repo geometry is original procedural output of
`vehicleSpec()` / `r3dBuildCity()` / `r3dBuildCityProps()`.

| Reference | License on listing | Size | How it was used |
| --- | --- | --- | --- |
| "Quadra" sports car (Cyberpunk 2077 fan upload) | Not free-downloadable; CD PROJEKT RED IP | ~770k tris / 409k verts | Silhouette reference only: wedge nose, wide rear haunches, red horizontal tail light bar, rear spoiler, deep wheel wells, chunky exhausts. Explicitly **not** imported — the in-game car is an original "Quadra-inspired" procedural wedge. |
| "Cyberpunk Slums Scene" | Free Standard ("feel free to use in your projects") | ~372k tris | Mood/reference for street readability cues: stacked balconies, catwalks, hanging cables, storefront clutter. Too heavy for this runtime; nothing imported. |
| "Pasha Cyberpunk city" | CC Attribution | ~295k tris | Studied for city massing and neon density. Considered as a static benchmark scene but rejected to keep the zero-asset, single-file constraint; nothing imported. |
| "golukumar" cyberpunk city | Downloadable | ~1.4M tris | Visual reference only — far beyond the triangle budget. Nothing imported. |

## In-repo budgets

- Every procedural vehicle (5 garage chassis + 4 traffic kinds) is budgeted at
  **≤ 1200 triangles** and covered by `tests/pure.test.js`
  ("every vehicle spec stays inside the low-poly triangle budget").
- City props (balconies, catwalks, cables, tanks, vents, billboards,
  storefront clutter) are primitive boxes/cylinders/planes, deterministic per
  city seed, and shed by the performance guard at tier 2.

## Vendored libraries

| Library | Version | License | File |
| --- | --- | --- | --- |
| Three.js | r165 | MIT | `lib/three.module.min.js` |
