# Cockpit POV Spike Report

Branch: `spike-cockpit-pov` · QA hashes: `#cockpit`, `#cockpitdamage`

## What it is

A first-person cockpit prototype: the player sits inside the ship, flying down a
neon city canyon, behind a procedurally drawn cockpit frame with live instruments.
Steering (WASD/arrows/touch stick), boost (Shift/touch BOOST/recharging meter via
the existing `stepBoostEnergy` pure helper), simulated damage (H key, or automatic
in `#cockpitdamage`), and chassis-specific cockpit styling (keys 1–5 cycle the five
garage chassis: skiff, hypercar, retro88, interceptor, lightcycle — each restyles
frame color, glass tint, HUD color, and gauge type: digital / analog needle /
military / TRON grid).

## Rendering approach: pseudo-3D Canvas 2D (not WebGL, not true 3D)

Everything is one-point perspective projection done by hand on the existing 2D
context — the same renderer primitives the game already uses (`drawGlow`, `hash`,
gradients, additive compositing):

- **Canyon towers**: world-indexed tower pairs at fixed depth spacing; each frame
  projects depth → scale (`FOV/(FOV+z)`) and draws far-to-near (painter's
  algorithm). Windows, neon rooflines, and pulsing signs are seeded by the
  existing `hash()` so the city is stable as it scrolls past.
- **Motion**: forward speed advances a single `z` odometer; light trails, traffic
  streaks, and boost speed-lines all derive from it. Steering shifts the vanishing
  point and parallaxes the skyline/stars at different rates.
- **Cockpit frame**: screen-space shapes — canopy arch (quadratic curves), side
  struts, dashboard gradient panel, instrument cluster (speed gauge, hull/boost
  bars, sweeping radar with blips, warning-light row), drifting glass reflection,
  and procedural crack webs added per damage event.
- **Damage feedback**: sparks (gravity particles from the dash), HUD RGB-split
  glitch + scanline slices, alarm vignette, near-death reactor flicker and engine
  sputter (speed oscillation).

No new render infrastructure was added; zero changes to the classic or 2.5D paths.

## Isolation

- Activated only via `startCockpit()` (QA hashes or test hook). `frame()` early-
  returns into `cockpitStep`/`cockpitRender`; no run/city/dive state is touched
  (asserted by test: starting the cockpit leaves `run === null` and the save
  byte-identical).
- Both hashes are registered in `QA_HASHES`, so the session is a storage-isolated
  sandbox — nothing can write to a real campaign.
- Total footprint: ~330 lines, all in one contiguous block plus four small wiring
  edits (frame routing, keydown, hash boot, test hooks).

## Performance

Per frame: ~32 tower rects + windows, ~26 trail strokes, ~26 boost lines, the
dashboard, and particles — far below the main game's swarm rendering load. No
offscreen canvases beyond the existing glow-sprite cache. 60fps is not at risk;
the prototype is cheaper to render than a mid-game dive.

## Integration paths

| Option | Effort | Risk | Notes |
|---|---|---|---|
| A. Garage/showcase view | Low | None | "Sit in your ship" button in the garage; chassis styling already wired |
| B. Race mode | Medium | Low | City races already exist; cockpit + checkpoint rings down the canyon is a natural fit |
| C. Boss intro / boost tunnel | Medium | Low | 5-second cockpit fly-in before a dive or boss; pure presentation |
| D. Full dive integration | High | High | Combat readability (swarms, pickups, drafts) is fundamentally top-down; not recommended |

## Recommendation

**Keep, and integrate via A then B.** The garage showcase is nearly free and puts
the wow-shot one click from the title screen. Races are the first real gameplay
use. Option D would fight the genre — the dive's information density needs the
top-down view. This spike intentionally proves the *feel* without committing the
game to it.
