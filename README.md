# NEON RIFT: UNDERGRID

A cyberpunk action RPG in **a single HTML file** — no dependencies, no build step,
no assets, no network. A procedural neon city wraps a survivors-style arena combat
core: walk the strip, take faction work, gear up, then dive the rift gates.

![genre](https://img.shields.io/badge/genre-cyberpunk%20ARPG-ff3b6b)
![deps](https://img.shields.io/badge/dependencies-zero-3df2ff)

## Play

```sh
open index.html        # macOS — or just double-click it
```

## The loop

**City** → take quests from faction fixers → **dive** a rift gate → survive waves,
draft upgrades, fight bosses → **return** with cores and salvage → turn in quests,
build reputation, buy and equip gear → dive deeper.

### The city
Five procedurally generated districts (seeded per save, persistent) strung along a
rain-soaked strip: Neon Market, The Stacks, Downtown Core, Forgeworks, The Undergrid.
Each has its own buildings, neon signage, NPCs — and a rift gate whose dives carry
**district modifiers** (Undergrid: enemies +25% HP but +40% cores & salvage;
Forgeworks: armored tanks but +50% drops; …).

### Factions & quests
- **Kessler Syndicate** ♦ — smugglers. **Aurora Collective** ✦ — rift cultists.
  **Forge Union** ⚒ — heavy industry. Rep with one costs a little with its rival.
- Each fixer runs an authored 3-quest chain (kill counts, elite hunts, boss kills,
  shard gathering, level sprints, endurance) ending in that faction's titan.
- Finished chains roll over into **procedural bounties**, seeded and endless.
- Finish all three chains and The Broker offers the finale: *Seal the Rift* —
  survive a full 10:00 dive.

### Inventory
Three gear slots (⌖ Augment, ▣ Shell, ▤ Chip), three rarities, procedural affixes
(damage, HP, speed, magnet, armor, regen, fire rate, XP gain, core gain). Salvage
drops from elites and bosses; vendors restock after every dive and discount by rep
tier. Equipped mods apply to every dive.

### Combat (the dive)
Unchanged at its core: WASD to steer, six auto-firing weapons, passive modules,
level-up drafts, elites, three scheduled bosses, permanent Armory upgrades, win at
10:00. District modifiers and equipped gear now feed into it.

### Controls
City: **WASD** move · **E** interact · **I** inventory · **J** journal · **1-4** dialogue ·
**Esc** close. Dive: **WASD** move · **1-3** draft picks · **R** reroll · **Esc** pause.

### Saves
Everything — cores, armory, inventory, equipment, reputation, quest state, bounty
counts, city seed — persists in `localStorage` (schema v2; v1 saves migrate, corrupt
saves are sanitized field-by-field).

## Development

```sh
node tests/pure.test.js    # 16 tests: XP/cost curves, save sanitizing, item validation, rep tiers
node tests/smoke.test.js   # 33 tests: headless playthrough of combat AND the RPG loop
```

The smoke test stubs the DOM and plays the real game in Node: it walks the city,
talks to Vex, accepts and completes quests, turns them in for rep, buys from vendors,
equips gear, verifies district modifiers, and checks persistence.

QA hashes (used with headless Chrome screenshots): `#demo` auto-plays a dive,
`#city` wanders the strip, `#citydlg` opens a quest dialogue.

## Tech notes

- Canvas 2D, additive compositing, cached glow sprites — no images anywhere.
- City generation is a seeded `mulberry32` PRNG: same save, same city, forever.
- Quests hook the combat engine's existing events (kill / elite / boss / gems /
  level / survive / win) — the arena core needed no rewrite to support them.
- Pure game math lives between `PURE BEGIN/END` markers and is tested directly.
- All audio synthesized with the Web Audio API.
