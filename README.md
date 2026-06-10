# NEON RIFT

A neon arena-survival game (Vampire Survivors genre) in **a single HTML file** — no
dependencies, no build step, no assets, no network. Open it and play.

![genre](https://img.shields.io/badge/genre-arena%20survival-ff3b6b)
![deps](https://img.shields.io/badge/dependencies-zero-3df2ff)

## Play

```sh
open index.html        # macOS — or just double-click it
```

Any modern browser works. Everything (engine, art, synthesized audio, save system)
lives in `index.html`.

## How it plays

- **WASD / arrows** to move — your weapons aim and fire automatically.
- Enemies swarm in escalating waves; they drop **XP shards**. Level up to draft
  one of three upgrades: new weapons, weapon levels, or passive modules
  (press **1/2/3**, **R** to reroll if you own the Probability Drive).
- Bosses arrive at **2:30**, **6:00**, and **9:00**. Survive to **10:00** to seal the rift.
- **Esc / P** pauses and shows your current build.

### Weapons
Pulse Blaster · Orbit Blades · Arc Lightning · Nova Pulse · Railgun 🔒 · Seeker Swarm 🔒

### Progression & saves
Every run banks **⬡ Cores** (kills + time + bosses, win bonus ×). Spend them in the
**Armory** on permanent upgrades — hull, damage, speed, magnet, regen, armor,
core gain, rerolls — and on unlocking the two locked weapons. Progress persists in
`localStorage` and survives reloads; corrupt or tampered saves are sanitized on load.

## Development

```sh
node tests/pure.test.js    # unit tests for XP curve, shop costs, save sanitizing, payouts
node tests/smoke.test.js   # headless playthrough: moves, kills, drafts, bosses, death, win, shop
```

The smoke test stubs the DOM and plays the actual game loop in Node — no browser needed.

Opening `index.html#demo` runs a built-in autoplay bot (used for QA screenshots
and balance probing).

## Tech notes

- Canvas 2D with additive compositing and cached radial-gradient glow sprites —
  hundreds of glowing entities at 60fps with zero images.
- Infinite world: deterministic-hash parallax starfield, camera-relative grid,
  off-screen stragglers teleport back to the hunt.
- All audio is synthesized with the Web Audio API (square/saw/sine envelopes).
- Pure game math (XP curve, costs, save merge) is isolated between
  `PURE BEGIN/END` markers so tests exercise exactly what ships.
