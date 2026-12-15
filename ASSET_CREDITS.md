# Asset Credits

NEON RIFT is **mostly procedural**: meshes, textures, sprites, and audio are
generated at runtime inside `index.html`. Two optional **local GLB models** swap
in when the vendored GLTFLoader can fetch them from `assets/` (same-origin only —
no CDN, no network beyond files committed to this repo). If a loader or file is
unavailable (`file://` quirks, headless tests, old browsers), procedural fallbacks
keep the game fully playable.

## Policy

- Procedural generation stays canonical; imported models are **view-layer swaps only**.
- Do **not** import Cyberpunk 2077 / CD PROJEKT RED assets (including the
  Quadra vehicles) — they are protected IP.
- No CDN or network runtime loading, ever.
- Any new external model must be added to this file with title, author, URL,
  license, triangle count, and the reason it is allowed, **before** it is
  committed — and must ship with a procedural fallback.

## Imported models (committed)

| Title | Author | URL | License | Tris (approx.) | File | Why allowed | Fallback |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Space Fighter | Comrade1280 | [Sketchfab](https://sketchfab.com/3d-models/space-fighter-*) | CC-BY-4.0 | ~17.7k | `assets/space_fighter.glb` | Free commercial use with attribution; hero player ship + faction traffic recolors | Procedural wedge (`vehicleSpec` / `r3dBuildVehicle`) |
| Cyberpunk character | 4d_Bob | [Sketchfab](https://sketchfab.com/3d-models/cyberpunk-character-*) | CC-BY-4.0 | ~24.5k | `assets/cyberpunk_character.glb` | Free commercial use with attribution; retained as alternate avatar (swap via `GLB_ASSET_SPECS.player_avatar`, facing '-z', h 2.0) | Procedural citizen mesh (`r3dBuildAvatar`) |
| Sci-fi Girl v.02 Walkcycle Test | patrix | [Sketchfab](https://sketchfab.com/3d-models/sci-fi-girl-v02-walkcycle-test-07ac452d75cc47969234b224422ea85d) | **CC-BY-NC-SA-4.0** | ~46k | `assets/characters/scifi_girl_v02_walkcycle.glb` | **Non-commercial + share-alike** — OK for this unmonetized portfolio project, NOT for paid distribution; on-foot player avatar, `walk` clip driven by `AnimationMixer` | Procedural citizen mesh (`r3dBuildAvatar`) |
| 1975 Porsche 911 (930) Turbo | Lionsharp Studios (Karol Miklas) | [Sketchfab](https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e) | CC-BY-4.0 | ~241k | `assets/porsche_930.glb` | Free commercial use with attribution; **ground street hull only** — player + NPC traffic | Procedural whale-tail wedge (`vehicleSpec('porsche930')`) |
| 1977 Porsche 911 Turbo 3.3 | Galaxy Car Showroom (adrianaflak09) | [Sketchfab](https://sketchfab.com/3d-models/1977-porsche-911-turbo-33-13a0d7de92ac4b7a8d86917fd4a1a347) | CC-BY-4.0 | ~55k | `assets/car_p911turbo77.glb` | Free commercial use with attribution; ground garage hull (G-series whale tail) | Procedural whale-tail wedge (`vehicleSpec('p911turbo77')`) |
| Mazda RX-7 | Anokino | [Sketchfab](https://sketchfab.com/3d-models/mazda-rx-7-car-404b2aefdf084f01bc3d75559c9c4088) | CC-BY-4.0 | ~120k | `assets/car_rx7.glb` | Free commercial use with attribution; ground garage hull + NPC traffic | Procedural wedge (`vehicleSpec('rx7')`) |
| Ferrari 488 Pista Widebody | Dev365TH | [Sketchfab](https://sketchfab.com/3d-models/ferrari-488-pista-widebody-16c28f5b3ed24991ac3d1208f4a8bc1f) | CC-BY-4.0 | ~180k | `assets/car_ferr488.glb` | Free commercial use with attribution; ground garage hull | Procedural wedge (`vehicleSpec('ferr488')`) |
| Ferrari LaFerrari | SC (srineshchethiya) | [Sketchfab](https://sketchfab.com/3d-models/ferrari-laferrari-f75b682bb0de4a14b3b6c1f52862ca48) | CC-BY-4.0 | ~587k | `assets/car_laferrari.glb` | Free commercial use with attribution; ground garage hull | Procedural wedge (`vehicleSpec('laferrari')`) |
| Ferrari 296 GT3 | MattDoesBlender | [Sketchfab](https://sketchfab.com/3d-models/ferrari-296-gt3-e6760847bb2d4b579d43cf916f348526) | CC-BY-4.0 | ~411k | `assets/car_ferr296gt3.glb` | Free commercial use with attribution (BY, not NC-SA); ground garage hull | Procedural wedge (`vehicleSpec('ferr296gt3')`) |
| Porsche 918 Spyder | UniBlend | [Sketchfab](https://sketchfab.com/3d-models/2014-porsche-918-spyder-rigged-mid-poly-1d34d42ce58c48f49146346ff67e492d) | CC-BY-4.0 | ~259k | `assets/car_p918spyder.glb` | Free commercial use with attribution; ground garage hull | Procedural wedge (`vehicleSpec('p918spyder')`) |
| LAPD cruiser | Mateusz Woliński (jeandiz) | [Sketchfab](https://sketchfab.com/3d-models/los-angeles-police-department-car-795fa0620bc44db8afcb06720a4dadd7) | CC-BY-4.0 | ~95k | `assets/car_lapd.glb` | Free commercial use with attribution; ground garage hull + patrol traffic | Procedural wedge (`vehicleSpec('lapd')`) |
| French delivery van | Daniel Zhabotinsky | [Sketchfab](https://sketchfab.com/3d-models/french-delivery-van-low-poly-model-a350a422d200485ea57778dc42139edc) | CC-BY-4.0 | ~18k | `assets/car_delivery.glb` | Free commercial use with attribution; NPC street traffic only | Procedural box van (`vehicleSpec('delivery')`) |
| Lila Decyrus (swimsuit) | ifraz01 | [Sketchfab](https://sketchfab.com/3d-models/a21-pc-lila-decyrus-swimsuit-1027092c723a41ebb51f7ac7575823e6) | CC-BY-4.0 | ~85k | `assets/npc_lila.glb` | Free commercial use with attribution; apartment / leisure NPC avatar | Procedural citizen mesh (`r3dBuildCitizen`) |
| Medieval Knight | by__Rx | [Sketchfab](https://sketchfab.com/3d-models/medieval-knight-sculpture-game-ready-6cdd055b4afa41eb9360dbbfe75c7f10) | CC-BY-4.0 | ~420k | `assets/npc_knight.glb` | Free commercial use with attribution; armored NPC avatar + foot patrol hostile | Procedural citizen / trooper mesh |
| Bullpuppy rifle | 3Dji | [Sketchfab](https://sketchfab.com/3d-models/bullpuppy-rifle-b86dd14b28a547b7b98bc4ead6bcfad6) | CC-BY-4.0 | ~95k | `assets/weapon_bullpup.glb` | Free commercial use with attribution; on-foot rifle view layer | Procedural muzzle flash only |
| Pistol | SINNIK | [Sketchfab](https://sketchfab.com/3d-models/pistol-54c52df11e164b42992a7d418d99cd3f) | CC-BY-4.0 | ~35k | `assets/weapon_pistol.glb` | Free commercial use with attribution; reserved for future NPC holster swap | Procedural shapes only |

Attribution is also embedded in the GLB metadata where the author provided it. Vehicle design trademarks remain with Porsche AG; the 3D mesh is a separate CC-licensed work by the artist.

### Ground-car GLB size audit (Jun 2026)

| File | Size | Tris (approx.) | Runtime note |
| --- | --- | --- | --- |
| `porsche_930.glb` | 6.3 MB | ~241k | OK |
| `car_rx7.glb` | 4.2 MB | ~120k | OK |
| `car_ferr488.glb` | 6.8 MB | ~180k | OK |
| `car_lapd.glb` | 8.1 MB | ~95k | OK |
| `car_p911turbo77.glb` | 4.4 MB | ~55k | OK |
| `car_p918spyder.glb` | 14 MB | ~259k | OK |
| `car_laferrari.glb` | 26 MB | ~587k | Heavy — loads once, cached |
| `car_ferr296gt3.glb` | 55 MB | ~411k | Heaviest car — loads once, cached |

White/untextured rendering was a **material shader bug** (PBR + missing albedo maps), not file size. Fixed by flattening GLB materials to Lambert albedo in `r3dTintGlbMaterials()`.

## Vehicle manifest (`assets/vehicles/manifest.json`)

Imported vehicles load through a single manifest instead of hardcoded paths. Each entry records:

`id`, `label`, `path`, `source_url`, `author`, `license`, `scale`, `rotation`, `yOffset`, `colliderRadius`, `cockpitCameraOffset`, `chaseCameraOffset`.

The runtime fetches this file on 3D boot and falls back to inline `GLB_ASSET_SPECS` defaults if fetch fails (headless tests, offline). Procedural wedges remain the canonical fallback when a GLB cannot load.

## Skipped downloads (reference only — not committed)

These were supplied locally or linked during design but **not** imported:

| Reference | Reason skipped |
| --- | --- |
| Storm trooper PLY (`Downloads/storm-trooper`) | No license metadata; Star Wars / Lucasfilm protected IP — procedural white-armor trooper used instead |
| `armor_set` (Sketchfab) | CC-BY-NC-SA — non-commercial / share-alike |
| Daniel Defense MK18 (`Downloads/free-daniel-defense-mk18-mil-spec`) | Textures only — no mesh in download |
| Porsche 911 GT3 / GT3 Touring, CLK LM, Shelby GT500, F430, 250 GTO, 300SL, Hoonicorn, G-Wagon, Skyline R35 (Sketchfab `cars/`) | CC-BY-NC-SA or missing `scene.gltf` — not imported |
| **MattDoesBlender / vecarz.com car pack (Jun 2026)** — Kimera Evo 37, 992 GT3 R, 992 GT3 RS (2024), 991 GT3 RS, 1982 930 Turbo, Mustang Mach 1, Nissan S15 Silvia, Mercedes-AMG GT3, BMW M4 GT3 | CC-BY-NC-SA-4.0 in GLB metadata — non-commercial / share-alike |
| **vecarz.com batch 2 (Jun 2026)** — 1987 Ferrari F40, Mercedes-Benz 300SL Gullwing, BMW G82 M4 (Adro kit) | FBX-only export; license not embedded — could not verify CC-BY before commit |
| BMW M4 GT3 (vecarz zip GLB) | ~2.5M tris, no license metadata in GLB — skipped |
| Porsche 918 Spyder (vecarz folder) | Superseded by UniBlend CC-BY-4.0 Sketchfab export (committed as `car_p918spyder.glb`) |
| Hyundai NV74 (`Downloads/hyundainv74`) | FBX-only export; license not embedded — could not verify CC-BY before commit |
| DMC DeLorean BTTF II (`dmc-delorean-back-to-the-future-part-ii`) | Film prop / Universal IP; FBX-only |
| Cyberpunk bike concept (`cyberpunk-bike-concept-design`) | Collada (`.dae`) + textures only — no in-repo DAE→GLB pipeline yet; verify CC-BY on source before converting |
| Sci-fi bolter, AR-15, PP-19 Vityaz, Glock hybrid, FN 502, incinerator rifle, sci-fi rifle (Sketchfab `new/`) | Not yet converted; bullpup + pistol cover rifle/pistol slots for now |
| `9_mm` pistol folder | Duplicate of imported pistol asset |
| `scifi_girl_v.01.glb` | CC-BY-NC-SA (~327k tris) — non-commercial license |
| Oscar Creativo FBX packs (`girl-cartoon-cyber`, `girl-warrior-motorcycle-cyber`, `character-cyberpunk-free-3d`, droids, etc.) | FBX-only; no in-repo conversion pipeline yet |
| `cyber-blade`, `cyber-katana`, `cyber-vehicle` (FBX folders) | FBX-only; katana/vehicle rendered procedurally instead |
| Spitfire / Wasp cockpit GLBs | Too heavy for runtime (~427k+ tris); layout reference for a future procedural cockpit rebuild |
| Knife spaceship (skfb.ly/6RsMN) | License/commercial concerns; no local GLB provided |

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
| "Pasha Cyberpunk city" | CC Attribution | ~295k tris | Studied for city massing and neon density. Considered as a static benchmark scene but rejected to keep the single-file constraint; nothing imported. |
| "golukumar" cyberpunk city | Downloadable | ~1.4M tris | Visual reference only — far beyond the triangle budget. Nothing imported. |

## In-repo budgets

- Every **procedural** vehicle (5 garage chassis + 4 traffic kinds) is budgeted at
  **≤ 1200 triangles** and covered by `tests/pure.test.js`
  ("every vehicle spec stays inside the low-poly triangle budget").
- Hero GLB, avatar GLB, NPC GLB, weapon GLB, and ground-car GLB assets are exempt
  from that budget but load once and swap in only in 3D mode; headless tests never
  fetch them.
- City props (balconies, catwalks, cables, tanks, vents, billboards,
  storefront clutter) are primitive boxes/cylinders/planes, deterministic per
  city seed, and shed by the performance guard at tier 2.

## Vendored libraries

| Library | Version | License | File |
| --- | --- | --- | --- |
| Three.js | r165 | MIT | `lib/three.module.min.js` |
| GLTFLoader (Three.js addon) | r165 | MIT | `lib/GLTFLoader.js` (import rewritten to `./three.module.min.js`) |

## Stronghold · Meridian

Original geometry and materials generated for Neon Rift in Blender by ChatGPT.
The meshes contain no downloads, third-party textures, or extracted game assets.
Project use covers editing, distribution and commercial use by the owner.
The file links are the source URLs in this repository.

| Asset and URL | Author | License / permission | Triangles | Runtime fallback |
| --- | --- | --- | ---: | --- |
| [Chrome Rift coupe](assets/chatgpt/chrome-rift-mobile.glb) | ChatGPT, Blender | Original project asset for the owner | 63,922 with all four wheels | Built-in player car |
| [Meridian crossing](assets/chatgpt/meridian-span.glb) | ChatGPT, Blender | Original project asset for the owner | 1,644 | Three procedural beams |
| [FOLD storefront](assets/chatgpt/fold.glb) | ChatGPT, Blender | Original project asset for the owner, lettering baked from Blender's built-in type | 2,703 | Optional placement only, keep existing walls |
| [Palm planter](assets/chatgpt/palm.glb) | ChatGPT, Blender | Original project asset for the owner | 4,242 | Optional placement only, keep existing sidewalks |
| [Meridian courier](assets/chatgpt/runner.glb) | ChatGPT, Blender | Original project geometry, skinning and motion for the owner | 16,660 | Host figure and action poses |
| [Meridian Arcade](assets/chatgpt/atrium.glb) | ChatGPT, Blender | Original project geometry for the owner with baked Blender lettering | 25,226 | Procedural room, steps and galleries |
