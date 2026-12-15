# NEON RIFT: UNDERGRID

A cyberpunk action RPG in **a single HTML file** — no build step, no CDN, no npm.
Almost everything is procedural; optional local GLB models (hero ship, on-foot
avatar, NPC avatars, ground cars, weapons) swap in for 3D mode with full
procedural fallbacks. A neon city wraps a survivors-style arena combat core: roam the grid, take faction work, gear up, then
dive the rift gates.

![genre](https://img.shields.io/badge/genre-cyberpunk%20ARPG-ff3b6b)
![deps](https://img.shields.io/badge/dependencies-vendored%20Three.js%20%2B%20GLTFLoader-3df2ff)

## Play

**Online:** [https://alexisvega1.github.io/neon-rift-undergrid/](https://alexisvega1.github.io/neon-rift-undergrid/)

**Local:**

```sh
open index.html        # macOS — or just double-click it
```

## The loop

**City** → take quests from faction fixers → **dive** a rift gate → survive waves,
draft upgrades, fight bosses → **return** with cores and salvage → turn in quests,
build reputation, buy and equip gear → dive deeper.

### The city
The city is a seeded 20-district, 5×4 grid. The authored row still anchors Neon
Market, The Stacks, Downtown Core, Forgeworks, and The Undergrid, while procedural
districts fill the surrounding rows with their own names, buildings, hues, rift
gates, stations, discovery state, and **district modifiers** (Undergrid: enemies
+25% HP but +40% cores & salvage; Forgeworks: armored tanks but +50% drops;
procedural districts can bring datafalls, blackouts, patrols, mag-storms, and
quiet zones).

### The living city
The city simulates itself one "night" per dive (it wakes once you complete your
first quest). **Faction power** drifts, your quest work tips the scales, and
overwhelming power **flips district ownership** — colors, prices, and NPC homes
follow. Displaced loyalists relocate to friendly turf or go underground; bystanders
can die in the crossfire. **Procedural events** — gang wars, corporate raids,
blackouts, smuggler convoys, assassination contracts, market crashes — hit
districts with real economic effects, urgent contracts, and consequences if
ignored. Named NPCs **remember** you: meetings, jobs done, refusals, whether you
stood the line for them or sold them out. Everything lands in a **chronicle**
(journal → City Status), and when you finally seal the rift, The Broker asks one
last question — who gets the spoils? — and the game composes a **unique epilogue**
from faction power, territory, wealth, reputation, stability, the dead, and the
saved.

### Factions & quests
- **Kessler Syndicate** ♦ — smugglers. **Aurora Collective** ✦ — rift cultists.
  **Forge Union** ⚒ — heavy industry. Rep with one costs a little with its rival.
- Each fixer runs an authored 3-quest chain (kill counts, elite hunts, boss kills,
  shard gathering, level sprints, endurance) ending in that faction's titan.
- Finished chains roll over into **procedural bounties**, seeded and endless.
- Finish all three chains and The Broker offers the finale: *Seal the Rift* —
  survive a full 10:00 dive — then choose **Overclock** to keep fighting with
  escalating pressure and rack up marathon kill counts, or seal the rift and
  collect loot immediately.

### Cursed cyberware
Twenty rule-breaking systems, each with a real price: Rift Parasite (+120% damage,
it eats your hull), Ghost Protocol (untrackable while moving, half-blind to loot),
Lazarus Thread (cheat death once, two weapons max), Gambler's Spine (the Spine
drafts for you), Debt Engine, Blackout Core, Mirror Rig, Quantum Echo, Chrono
Stutter, Null Anchor, Pale King's Bargain… Bosses always drop a **cursed cache**
(elites rarely); take it mid-dive — install on the spot, replace an installed
system, or salvage it — and it banks to your collection afterward. Socket up to
**3** from the inventory; Silas deals one piece per restock. Press **B** in a dive
for the Build screen (live computed multipliers), and every run ends with a
**Systems Report** showing which systems actually carried you.

### Inventory
Three gear slots (⌖ Augment, ▣ Shell, ▤ Chip), three rarities, procedural affixes
(damage, HP, speed, magnet, armor, regen, fire rate, XP gain, core gain). Salvage
drops from elites and bosses; vendors restock after every dive and discount by rep
tier. Equipped mods apply to every dive. Cargo starts at the legacy 24 slots and
can expand permanently through Armory upgrades. When loot overflows capacity, the
game keeps the highest-value gear and autosells weaker items first. Gear can also
be salvaged into scrap, circuits, and prisms, then upgraded in-place so favorite
items keep their identity while their affixes scale upward.

### Combat (the dive)
Unchanged at its core: WASD to steer, nine auto-firing weapons (including three
WMD unlocks: Flak Storm, Void Lance, Singularity Bomb), passive modules,
level-up drafts, elites, three scheduled bosses, permanent Armory upgrades. Survive
**10:00** to seal the rift — or enter **Overclock** and push for a marathon kill
count with rising enemy pressure. Boss kills drop richer loot, workshop materials,
and **permanent ship performance** (Reactor Output, Ablation Plating, Ion
Thrusters, Coolant Grid, Tractor Array) that stack across all future dives.
District modifiers, equipped gear, and mild chassis bonuses now feed into
it. Level scaling continues into extreme levels; if every normal weapon/passive is
maxed, drafts roll into prestige damage, repairs, rerolls, or core payouts instead
of dead choices.

**Combat VFX layer:** every weapon now has visible charge / firing / projectile /
impact states on top of unchanged damage math. The Railgun winds up — glow swells
on the mount, a compression reticle tightens around the target — then fires a
white-cored lance that sparks off every ship in line, leaves a lingering ionized
trail, and flashes the arena. Seeker missiles tube-launch sideways out of the
bays, stream smoke, fly independent tracking arcs with red lock boxes over their
targets, and detonate as an expanding ring with debris. Arc Lightning renders a
stable jagged chain with side branches, node bloom, alpha flicker, and EMP sparks
at every strike. The Pulse Blaster alternates barrels, throws elongated plasma
bolts with white-hot cores, and pops a muzzle flash per shot. A weapon status
rack (bottom-left) reports READY / CHARGING / CYCLING / FIRING / *n* IN FLIGHT
per weapon with animated cooldown bars; the cockpit sortie gets the same
treatment — lock-compressing reticle, per-weapon CANNON/MISSILE readout with an
arming ring, smoke-trailed missiles, and explosions that shed debris fragments.

### Visual layer
The Garage offers five procedural chassis: Rift Skiff, Neon Wedge, Deluxe-88 Hover
Coupe, Outer Rim Interceptor, and Lightcycle Blade. Each has a distinct Canvas
silhouette, engine trail identity, glow palette, and mild passive bonus. Trail
cosmetics are separate credit sinks. The Workshop lets you reroll one affix or
upgrade equipped gear using salvage materials (scrap, circuits, prisms).

### 3D city mode (experimental)
The city can render as a **stylized 3D cyberpunk world** via a vendored
**Three.js** view layer (`lib/three.module.min.js`, r165 — no CDN, no build step).
Set `visualMode:'3d'` (or open the `#3dcity` QA hash) and the top-down grid becomes
a night boulevard: lit towers with procedural window textures, district-colored
storefront strips, neon roof trim, building signs, rift-gate rings, holographic
district name plates, a distant skyline ring, exponential fog, and falling rain.

- **Driving model:** 3D street mode uses **vehicle-relative controls** — W/Up
  accelerates along the nose, S/Down brakes then reverses, A/D steer with a
  speed-scaled turn rate (tight at low speed, damped at cruise), and Shift boosts
  forward only. The ship carries velocity with drag, coasts to a stop when you
  release the keys, scrubs speed against building walls, and arrives parked after
  metro teleports. Touch sticks and the classic 2D city keep world-relative
  movement. Tuning constants live in `DRIVE3D`; the `#3dperf` overlay shows live
  speed, bearing, and drive mode.
- **Citizens** are low-poly humanoids assembled from the same subculture schema as
  the 2D sprites — jacket silhouettes, hair meshes (mohawk, twin-tail, long), visors,
  chrome arms, glowing shoes, and underglow sprites — plus **identity gear kits**
  (see City life) rendered as real geometry: messenger bags, tool belts, shoulder
  rigs, drone and neural packs, katana sheaths, chrome legs, spine augments,
  facial LEDs, and cyber jaws. Same crowds, same seeds.
- **Your ship:** every garage chassis is built from a **pure procedural vehicle
  spec** (`vehicleSpec`) with a cyberpunk wedge identity: low wide body, sharp
  raked nose, rear haunches, red horizontal tail light bar, headlight slit,
  wheel discs in deep wells, chunky exhausts with engine glow, and emissive
  underglow — all under a tested 1200-triangle budget. Each chassis keeps its
  hand-tuned silhouette on top: the Rift Skiff sport body, the Neon Wedge racer
  (low slab, splitter, big spoiler), the Deluxe-88 chrome rig (brushed side
  panels, chrome bumpers, hood ornament), the Outer Rim Interceptor (asymmetric
  engine pod and single swept wing), and the Lightcycle Blade (razor-thin hull
  with glowing wheel discs) — painted in your chassis and trail colors. In 3D
  mode, when the local **Space Fighter** GLB loads (`assets/space_fighter.glb`,
  CC-BY-4.0 — see `ASSET_CREDITS.md`), it hot-swaps the player hull and appears
  in the `#3dvehicles` showroom with faction recolors; procedural wedges remain
  the fallback everywhere else. GLB loads resolve through `r3dAssetUrl()` (same
  path on GitHub Pages and local dev servers); the console logs
  `[NEON RIFT GLB space_fighter]` lines for load/ready/fallback so a silent
  invisible mesh never happens — third-person chase always shows either the GLB
  or the procedural wedge.
- **On foot:** press **F** to disembark when slowed — your ship parks on the
  street and you walk the boulevard as a cyberpunk avatar (local GLB when loaded,
  procedural citizen otherwise). **WASD** moves on foot; **V** toggles first ↔
  third person; **Space** swings a katana or fires a rifle (toggle with **G** —
  bullpup GLB when loaded, procedural slash / muzzle flash otherwise); **E** still
  talks to NPCs, starts activities, and enters buildings. Press **F** again beside
  your parked ship to board. Each district metro has a **Garage Bay** POI — enter
  on foot, walk among your owned hulls on display pads, pick with **1–9**, and **E**
  to launch. The `#onfoot` QA hash auto-disembarks in 3D for screenshots.
- **Foot patrol hostiles:** trooper and knight patrols spawn in dangerous districts
  (Undergrid and high-danger zones). They alert when you get close, chase on foot,
  and can be fought with katana or rifle on foot. From your ship, press **[Space]** to
  arm your dive loadout (blaster plus armory unlocks) — weapons auto-fire on patrols
  and chaos criminals in range. While armed you get the dive **weapon rack** and
  **radar** (hostile dots + seeker lock brackets); bullets, missiles, pulse bolts,
  rail beams, and lightning arcs render in both classic 2D and 3D street mode.
  Procedural white-armor troopers are the default; the knight uses the CC-BY-4.0 medieval knight GLB when loaded. `#hostiles` QA hash drops
  you in the Undergrid on foot with rifle mode armed.
- **Luxury ground garage:** eight purchasable **ground-only** street hulls swap in
  CC-BY-4.0 GLBs when loaded (930 Turbo, 911 Turbo 3.3 '77, RX-7, 488 Pista widebody,
  LaFerrari, 296 GT3, 918 Spyder, LAPD cruiser) —
  procedural wedges remain the fallback. They ride on the street (not rift ships) and
  **cannot breach rift gates**; swap to a rift hull at the Garage Bay to dive. The
  same models appear in NPC traffic (`porsche`, `rx7`, `lapd`, `delivery` kinds).
  `#porsche` QA hash selects the 930 in 3D city.
- **NPC avatars:** rare citizens and apartment visitors can swap to CC-BY-4.0 GLB
  meshes — Lila Decyrus (apartment leisure) and the medieval knight (armored visitor)
  — with procedural citizen meshes as fallback.
- **Street traffic:** taxis, racers, cargo vans, and low-flying drones built from
  the same vehicle spec loop along each district's boulevard and avenue lanes —
  deterministic per city seed, ~6 per district, with district-colored emissive
  strips (van-heavy over Forgeworks, racer-heavy in the Undergrid). Traffic is
  ambience only: no gameplay collision yet. The perf guard thins it by tier.
- **Emergent city chaos:** pseudo-random street crime spawns across districts — muggings,
  mass shootings (including white-armor trooper rampages), faction gang firefights, and
  high-speed car chases with return fire. Metro police cruisers and ambulances respond on
  a delayed timer (always a bit late). **Intervene on foot** with katana/rifle, **ram or boost-scare**
  criminals from your ship, and earn small core payouts plus district rep when you resolve an
  incident. Victims, criminals, police, and medics carry color-coded HUD markers; an incident
  card shows type, distance, dispatch ETA, and status. Attacking civilians or responders raises a
  **session-only wanted** flag. Ignoring major nearby incidents is noted in the chronicle.
  `#chaos`, `#robbery`, `#rampage`, `#shootout`, `#chasecrime`, and `#wanted` QA hashes force
  scenarios in the Undergrid for screenshots.
- **Slum-layer props:** city readability cues generated per seed — stacked
  balconies with neon rails, catwalks bridging close towers, hanging cables
  sagging over the boulevards, rooftop water tanks and vents, low alley
  billboards (RAMEN, PAWN, CHROME DOC…), and storefront clutter (awnings,
  crates, glowing vending machines). The whole prop group sheds at perf tier 2.
- **Cameras:** while driving in 3D, press **[1] third person**, **[2] first person**, or
  **[3] cockpit** (interior POV with procedural dash, canopy, and instrument HUD). **[C]**
  cycles the same three modes. Your choice persists and controls the rift gate: camera **3**
  launches a **cockpit sortie** dive; **1** or **2** launch the classic top-down breach run.
  Spring-damped chase cam banks into turns; first person sits on the nose; cockpit view
  parented to the camera never clips world geometry. Cockpit dash screens are hi-res live
  canvases (nav, systems, comms) showing speed, heading, boost, weapons status, wanted
  heat, and nearest interact targets.
- **Outer World / Frontier biomes:** drive past the 20-district grid into a
  procedural **Outer World** ring (additive — the neon city stays canonical).
  Six compass biomes unlock outside the city bounds: **Old City ruins**, **Mountain
  pass**, **Coast road**, **Deep forest**, **Sand frontier**, and **Winter zone**.
  Each biome gets its own fog tint, road material, procedural props (ruins, cliffs,
  coast water, bioluminescent trees, dunes, aurora sheets…), distant moons/planets,
  a labeled mission POI, and a skyline silhouette of the neon city behind you at
  the boundary. HUD switches to labels like `FRONTIER: COAST ROAD`; the minimap
  gains a dashed frontier ring. Classic 2D and 3D both render frontier terrain;
  no save schema change. QA: `#frontier` (drive east beyond the grid),
  `#oldcity`, `#mountain`, `#coast`, `#forest`, `#desert`, `#winter`.
- **Ambient air traffic:** 8–24 ships per district fly elevated looping lanes
  above the streets — deterministic per city seed, with altitude, speed, heading,
  and banking variation. Nine classes (skiff, racer, luxury shuttle, cargo hauler,
  police interceptor, courier bike, corporate limo, junker, rare exotic hypercraft)
  each have a distinct silhouette, palette, light trail, and nav lights. District
  culture sets the mix: cargo over Forgeworks, luxury and limos over the Stacks,
  junkers and police over the Undergrid, courier bikes over the Market. Rare
  exotic craft carry a tiny label; everything else flies unlabeled. Occasional
  **police sweep / corporate convoy** flybys cross your district with a notify
  ping. The same system renders in the classic 2D city (procedural canvas shapes
  with glow trails and ground shadows) and past the penthouse glass wall.
- **Readability:** every interaction target is marked in 3D — rift gates get spinning
  rings with landing pads, activities get type-colored beams and arches, NPCs stand
  as full citizen meshes with name plates and bobbing diamonds (gold when a quest
  turn-in is ready), metro entrances get pylons, and your apartment tower is labeled.
  Floating labels fade with distance, a pulsing ground ring snaps to whatever **E**
  would interact with, and the classic minimap is mirrored into a DOM canvas so it
  stays visible in 3D. Fog and sky color-grade toward each district's hue as you
  cross borders, and fog density tracks district danger.
- **Live objectives:** during a street race the checkpoint rings render as red torus
  gates (the active one pulses and faces you) and rivals appear as colored vehicles;
  courier runs project a yellow beacon over the drop-off.
- **Boost feedback:** boosting leaves a fading trail of glow sprites and rushes thin
  speed-line streaks past the camera; the engine glows scale up.
- **Performance guard:** the renderer tracks a frame-time average and degrades
  gracefully on slow machines — tier 1 drops rain and puddle glows and thins air
  traffic to 60%, tier 2 also hides the skyline ring and billboards and cuts
  traffic to 35%, and crowd animation culls to a tighter radius. Air traffic is
  reduced before major scene elements are disabled. It steps back up automatically
  when frames recover (`#3dperf` shows the live tier).
- **Penthouse:** entering your apartment in 3D mode renders a furnished interior —
  glass wall with mullions, real ship-class air traffic gliding past behind it,
  sunken leather lounge, holo table, pendant lights, trophy wall, workstation, and
  a rotating ship on a garage display pad, with your visitors posed around the room.
- **Fallback:** the 3D layer is purely additive. If WebGL or the vendored module is
  unavailable (older browser, `file://`, headless tests), the game silently stays on
  the classic 2D renderer. Game state, saves, and all systems are unchanged either way.
  Classic mode stays available on purpose: it is the canonical, fully-tested renderer
  and the safety net for old hardware and `file://` launches.
- **Known limitations:** there is no 3D collision — the camera and vehicle can pass
  through buildings (the 2D simulation remains authoritative for movement). Rift
  dives, garage flight tests, and the metro/dialog/garage panels intentionally
  switch back to the classic renderer or DOM overlays.

### NPC portraits
Every dialogue now opens with a **procedural portrait** — a head-and-shoulders bust
generated from the citizen schema (hair style and color, visor or optic glint, jacket
and collar, chrome shoulder, scanline sheen). City NPCs get a deterministic portrait
identity per NPC id; apartment visitors reuse their own citizen look in the dialogue
box's portrait frame.

### City life
Between dives the grid stays alive with seeded street activities — checkpoint
races, courier runs, faction drops, black-market fencing, back-alley chases, and
terminal hacks. **Activities are overlays, not modal panels**: once a race or
courier run starts, **WASD and Shift boost keep working** while objective text
shows in the top **activity HUD** (ring/place/timer for races, destination for
couriers). Only real modal UI — dialogue, shop, metro map, inventory, journal,
garage, workshop — blocks movement.

Press **M** for the **Metro Map**: a stylized **transit diagram** with colored lines,
circular station nodes, faction rings, event glyphs, and property icons (⌂). Click a
discovered station to travel; the side panel shows faction standing, activities, owned
property, and travel cost.

### District subcultures
Every district has its own **street population**, generated procedurally from a
subculture schema: **Neon Market** (pink/cyan/lime hair, chrome arms, couriers and
racers), **The Stacks** (platinum minimalism, heirs and brokers), **Downtown Core**
(executive futurism, agents and traders), **Forgeworks** (copper-haired mechanic
crews), **The Undergrid** (goth punk hackers and fixers), and **Velvet Garden**
(rose-gold nightlife elegance). Procedural districts adopt the subculture that matches
their danger and wealth stats. Each crowd follows its district's **population mix**
(e.g. Neon Market is 40% couriers, 25% vendors, 15% racers), so different people
naturally appear in different places. Crowds are deterministic from the city seed.

Citizens render as **stylized cyberpunk silhouettes** — each archetype has a
silhouette kit (street racer, netrunner, corpo, club kid, forge worker, smuggler,
goth cyborg, nightlife elite) with its own jacket shape, hair, visor or optic glint,
chrome limbs, glowing shoes, cables, and underglow aura. On top of the kit, every
citizen rolls deterministic **identity gear** biased by their subculture:
a face kit (visor, optic implant, cyber jaw, facial LEDs, scar), an accessory
(messenger bag, tool belt, shoulder rig, drone pack, katana sheath, neural pack),
and cyberware (chrome arm, chrome leg, neural cables, spine augment, glowing
implant). Forge crews carry tool belts, netrunners wear neural packs, Undergrid
cyborgs sling katanas — the silhouette tells you who someone is before the
dialogue does, in the 2D sprites, the 3D meshes, and the dialogue portraits alike.
View the cast with the `#characters` demo hash.

### Your apartment in the city
Purchased **apartments** spawn as a distinct **mid-century modern + futurist building**
in their district (warm wood, cantilever roof, glass balcony, neon trim, landing pad).
Drive up and press **E** to enter a walkable **luxury interior**: warm wood floors,
a sunken conversation lounge with leather sectional and holo coffee table, an art
wall with recessed lighting, plants, a parallax city skyline beyond the glass, a
stash workbench, a holo workstation (save terminal), and a ship display nook.

Apartment tiers:
- **Tier 1 — Studio**: compact lounge, picture window, stash, save terminal, ship nook, trophy shelf.
- **Tier 2 — Apartment**: larger sunken lounge, pendant lights, green wall, visitor seating.
- **Tier 3 — Penthouse**: floor-to-ceiling glass wall with balcony, premium brass lighting, framed trophy gallery, spotlit rotating ship display.

Interior controls: **WASD** walk · **E** interact · **Esc** or the door to exit.
Interact points: **Rest** (full heal + **+10% XP on your next dive**), **Stash**
(inventory + bonus-slot status), **Garage Display** (opens the garage), **Save
Terminal**, **Trophy Wall** (rifts/races/sorties/level), and tier extras.

Upgraded apartments attract **visitors from other districts** — one per tier, up to
three, posed around the penthouse: seated on the couch, standing at the glass wall,
leaning by the workstation. Walk up and press **E** to talk; a dialogue box shows
their archetype, home district, personality, and flavor line — the apartment is the
hub where the city's subcultures intersect.

### Property and faction standing
Buy and upgrade **properties** from the Metro Map — apartment (extra stash + save
hub), garage, workshop, salvage yard, race circuit, data broker stall, and black
market garage. Businesses generate passive cores between dives. Faction rep now
maps to **Hated → Hostile → Neutral → Trusted → Allied**, changing vendor prices,
patrol aggression, metro travel cost, business permits, and mission access.

### Controls
City (vehicle): **WASD** move (in 3D mode: **W/S** throttle and brake-reverse, **A/D** steer relative to the vehicle's nose) · **Shift** boost (hold while moving) · **E** interact (dives, NPCs, street activities, garage bay) · **F** disembark on foot (when slowed) · **M** metro map · **I** inventory · **J** journal · **1-4** dialogue ·
**C** chase ↔ cockpit camera (3D vehicle mode) · **Esc** close.
City (on foot): **WASD** walk · **V** first ↔ third person (3D) · **Space** katana slash or rifle fire · **G** toggle katana ↔ rifle · **E** interact · **F** board parked ship · garage bay: **1-9** select hull · **E** launch · **Esc** exit bay.
Dive: **P1** WASD · **P2** arrows · **P3/P4** gamepads (left stick or d-pad) ·
**Shift** / gamepad RT or **A** to boost · **1-3** draft picks · **R** reroll · **Esc** pause. Solo P1 can use WASD or arrows.
The title screen opens the Garage directly; Rig-Doc Mendel opens the Garage and Workshop from the city.

**Boost** drains a rechargeable energy meter (shown under hull/XP in dives and top-left in the city). It multiplies ship speed and leaves a chassis-colored exhaust trail — you cannot hold it forever.

**Damage visuals** (no change to actual damage numbers): at 60% hull, light sparks; 35%, smoke and flicker; 20%, alarm pulse and reactor glow; near death, intermittent engine sputter. Hits flash armor, spray directional sparks, nudge the ship, and glitch the HUD briefly.

Touch devices auto-enable a mobile HUD: left thumb virtual joystick for movement,
**BOOST** button (hold while moving), large action buttons for interact, inventory, journal, build, and pause, plus
large draft/reroll buttons during level-up. The layout respects phone safe areas
for notches and rounded corners.

### Co-op (1–4 pilots)
Pick a squad size on the title screen — the whole squad jacks in at rift gates.
Shared screen, shared XP, **separate builds**: level-up drafts rotate through the
squad ("P2 SYSTEMS"), so each pilot assembles their own arsenal. Enemies hunt the
nearest pilot and scale with squad size (+55% spawn rate, +30% HP per extra pilot;
bosses +50%). A downed pilot drops a revive ring — a teammate standing in it for
2.5s brings them back at 40% HP. The run ends only on a full squad wipe.
Solo play is completely unchanged.

### Saves
Everything — cores, armory, Garage chassis/trails, Workshop tier, **properties**,
materials, consumables,
inventory, equipment, reputation, quest state, bounty counts, world state, city activity stats,
discovered districts, city seed — persists in `localStorage`, and saves are
**forward-compatible by contract**:

- Explicit `saveVersion` with a chained migration framework (`migrateSave`:
  v1 → v2 → v3 → …). Every future feature that touches the schema ships with a
  migration step; old saves keep working indefinitely. Fields are never removed
  or renamed without migration.
- Field-by-field sanitization on load — corrupt or hand-edited saves degrade
  gracefully instead of crashing.
- An **automatic backup snapshot** is taken at every launch (pre-migration) and
  before every import.
- **Save Data** panel (title screen or journal): export your save as a JSON
  file, import one back (v1-era files migrate forward), and rollback to the
  backup — rollback swaps current ↔ backup, so it's undoable.

## STRONGHOLD demo (separate page)

`stronghold.html` is a standalone third-person open-world demo that sits beside
the main game. It does not read or write the main game's save, and nothing in
`index.html` depends on it.

- **Play:** serve the repo over HTTP (`python3 -m http.server`) and open
  `/stronghold.html`. It imports the vendored `lib/three.module.min.js`.
- **What it is:** walk and drive a neon city grid, clear outposts with a blade
  (stances, parry, dodge, standoffs), and raise a stronghold on build timers
  that kills and courier races speed up. A rotating scored event, a simulated
  crew, daily contracts, idle income and a collectible album sit on top.
- **Controls:** touch stick and buttons, or WASD move · mouse drag look ·
  J strike · K dodge · L parry · Q stance · H heal · E action · B stronghold ·
  G track.
- **Mods:** features load from `stronghold/mods/<contributor>/` through a small
  API, so several contributors can build without editing the same file. The
  first mod is Incursion, a five-wave defence event. Rules: `docs/COLLAB.md`.
- [Meridian](stronghold/mods/chatgpt/README.md) adds a local car and overhead crossing. Open `/stronghold.html#meridian` for the separate visual test. **Take the tour** drives to the atrium. Switch to manual play with **Take control**, then press E or tap the ride prompt beside an escalator. HUD + restores the standard interface. The normal game save is separate.
- The model checks are `node stronghold/mods/chatgpt/meridian.test.mjs` (32). Run `node stronghold/mods/chatgpt/arcade.test.mjs` for the route, both escalators, camera visibility and recovery tests.
- **Tests:** `node tests/stronghold.test.mjs` (56 pure-logic tests).
  `stronghold.html#qa` stops the render loop and exposes `window.__NR` for
  headless stepping.
- **Notes for the next contributor:** `docs/STRONGHOLD_HANDOFF.md`.

## Development

```sh
node tests/pure.test.js    # 132 tests: chase follow lock, GLB vehicle axis align, …
node tests/smoke.test.js   # 194 tests: garage previews, armed weapons + driving, …
bash tests/run20.sh        # 20 consecutive smoke runs (flake check)
```

The smoke test stubs the DOM and plays the real game in Node: it walks the city,
talks to Vex, accepts and completes quests, turns them in for rep, buys from vendors,
equips gear, verifies district modifiers, and checks persistence.

QA hashes (used with headless Chrome screenshots): `#demo` auto-plays a dive,
`#demo2` auto-plays a two-pilot squad dive, `#city` wanders the grid,
`#citydlg` opens a quest dialogue, `#citizens` auto-drives along the Neon Market row to showcase district crowds,
`#map` / `#metromap` open the transit-style Metro Map with all districts revealed,
`#apartment` starts near your owned apartment building,
`#apartmentinside` opens the walkable interior scene,
`#apartmentt3` opens a forced tier-3 penthouse interior for screenshots,
`#characters` shows the cyberpunk archetype lineup,
`#2p5d` / `#isodemo` preview the isolated **2.5D cyberpunk city** rendering prototype (isometric skew, fake-height buildings, depth-sorted entities, neon signs, long shadows, parallax skyline),
`#ship` showcases chassis variants in a dive,
`#vfx` runs an auto-playing dive with all four spectacle weapons (railgun charge + lance, missile swarms, lightning chains, plasma barrels) and the weapon status rack,
`#3dvehicles` opens a 3D showroom — hero GLB (when loaded) or procedural chassis at center plus 10 traffic variants (taxis, racers, cargo vans, drones) on neon pads under a slow orbiting camera (falls back to the 2D city headless, no save writes),
`#3dvehicle` drives the imported hero GLB in 3D with manifest-tuned scale, collision radius, and chase camera (W/S throttle, A/D steer, Shift boost),
`#3dvehicle-fallback` forces the procedural wedge hull to verify fallback safety,
`#frontier` drives east beyond the grid into the Outer World (3D chase, city skyline behind),
`#oldcity` / `#mountain` / `#coast` / `#forest` / `#desert` / `#winter` teleport to each biome POI,
`#onfoot` auto-disembarks in the 3D city for on-foot avatar, katana, and garage-bay screenshots,
`#hostiles` drops into the Undergrid on foot with rifle mode for patrol-hostile screenshots,
`#chaos` forces street crime + delayed police/ambulance response in the Undergrid,
`#porsche` drives the 930 Turbo ground hull in 3D (GLB when loaded; rift gates blocked),
`#garage` / `#shipdemo` open the Garage, `#workshop` opens the Workshop,
`#race` auto-starts a street race with AI rivals and auto-drive,
`#courier` auto-starts a courier run and navigates toward the drop,
`#highlevel` opens a level-1420 draft screen,
`#cockpit` / `#cockpitdamage` open the isolated **cockpit POV prototype** (see below),
`#3d` / `#3dcity` auto-drive the **3D city** with the chase camera, `#3dcockpit` does the
same from inside the procedural cockpit interior, `#3dapartment` opens the **3D penthouse**,
`#3dactivity` runs a looping 3D street race (rings, rivals, auto-drive),
`#3dmetro` opens the Metro Map over the 3D city, `#3dperf` drives the 3D city with
the live FPS / perf-tier / speed-and-heading overlay,
`#airtraffic` pans the classic 2D city under the ambient ship lanes,
`#3dairtraffic` drives the 3D city below the same skyline traffic,
`#penthouseairtraffic` watches ship classes pass the penthouse glass wall,
and `#touchcity` shows the mobile touch HUD over the city.

**QA sandbox:** every QA hash boots a storage-isolated session — demos can mutate
state freely for screenshots, but nothing is ever written back to a real campaign,
and the backup slot is never touched. A smoke test extracts every hash literal
from the source and fails if one isn't registered in the sandbox list.

### Cockpit POV prototype (`#cockpit`)

A first-person pseudo-3D cockpit: neon canyon rushing past behind a procedurally
drawn canopy, dashboard, gauges, and sweeping radar. **WASD/arrows** steer,
**Shift** (or touch BOOST) boosts with speed streaking, **H** simulates a hit
(sparks, cracked glass, HUD glitch, alarms — `#cockpitdamage` automates this to
the near-death reactor-flicker state), **1–5** switch chassis cockpit styling
(retro88 analog amber, lightcycle TRON grid, interceptor military glass…),
**Esc** exits. Fully isolated from gameplay and saves; see
`docs/cockpit_spike_report.md` for the rendering approach and integration paths.

### Cockpit combat: Flight Test sortie (`#cockpitrun` / Garage)

The cockpit is also a playable **navigation-first survival mission**: launch
"✈ Flight Test — Cockpit Sortie" from the Garage (uses your selected chassis)
or open `#cockpitrun`. Fly a 7,000m corridor to extraction while drones,
strafing interceptors, heavy bombers, and missile-firing aces close in through
the depth lanes — **your guns aim themselves**. Steer (**WASD/arrows/touch**),
boost (**Shift/BOOST**), and thread energy gates, debris fields, mines, and
traffic; the auto-cannons track whatever your flying puts in the forward cone
(lock brackets, heat/overheat management, missiles on sustained lock). Hull is
backed by a regenerating shield; reach the extraction point to win cores
(kills pay too). Fighter-style instruments: reticle, horizon ladder, forward
radar scope, extraction readout, threat arrows, MISSILE LOCK / IMPACT warnings.
Garage launches persist rewards; the QA hash is sandboxed. Details in
`docs/cockpit_combat_report.md`.

## Tech notes

- Canvas 2D, additive compositing, cached glow sprites — no raster images in the
  classic renderer.
- The 3D city is a **vendored Three.js r165** view layer (`lib/three.module.min.js`
  + `lib/GLTFLoader.js`, MIT — no CDN, no npm, no build). It reads game state
  (city, crowds, ship, apartment, on-foot avatar) and never owns it; most meshes
  and textures are generated procedurally (canvas textures for windows, signs,
  holograms).   Optional local GLBs under `assets/` (hero ship, avatar, NPCs,
  ground cars, weapons — see `ASSET_CREDITS.md` and `assets/vehicles/manifest.json`) swap in when fetch succeeds;
  procedural fallbacks always remain. If WebGL or the module can't load, the classic 2D
  renderer takes over automatically.
- City generation is a seeded `mulberry32` PRNG: same save, same 20-district data roster, forever.
- Quests hook the combat engine's existing events (kill / elite / boss / gems /
  level / survive / win) — the arena core needed no rewrite to support them.
- Pure game math lives between `PURE BEGIN/END` markers and is tested directly.
- All audio synthesized with the Web Audio API.
