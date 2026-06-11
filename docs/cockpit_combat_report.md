# Cockpit Combat Mode Report

Branch: `feature-cockpit-combat-mode` · QA hash: `#cockpitrun` · Garage: "Flight Test — Cockpit Sortie"

## What is playable now

A complete 2–3 minute navigation-first survival sortie:

- **Mission loop**: fly a 7,000m flight corridor to extraction. Hull 100 + a
  50-point regenerating shield (4s out-of-fire delay). Extraction reached → win
  banner + core reward (kills ×2 + 150); hull zero → loss (+25 consolation).
  Launched from the Garage with your selected chassis, or via `#cockpitrun`
  (QA sandbox, nothing persists).
- **Four enemy classes** spawn on the horizon and close through pseudo-3D depth:
  drones (fast/fragile triangles), interceptors (strafing chevrons), bombers
  (slow hexagons firing heavy shots), and rare aces (jinking diamonds that fire
  homing missiles with a MISSILE LOCK warning). Craft that slip past aligned
  with your position deal collision shock; misses streak past the canopy.
- **Auto-fire**: the player never aims. `ckAutoTarget` (pure, tested) picks the
  nearest live threat inside the forward cone *relative to your evasion
  position* — so steering chooses targets implicitly. Lock brackets animate from
  ACQUIRING to TARGET LOCK (0.35s), twin nose cannons alternate tracers (heat
  gauge, overheat lockout at 100), and a sustained 1s lock launches a missile
  (4× damage, 3.5s cooldown). Cannon damage inherits equipped-gear `+dmg%`.
- **Lane hazards**: energy gates (thread the glowing gap or take a GATE STRIKE),
  debris fields, pulsing mine clusters, and fast traffic streams. All evaded by
  steering — the core loop is *thread the needle while the guns work*.
- **Fighter-jet instruments**: targeting reticle, horizon ladder with pitch
  degrees, forward radar scope (you at the bottom, corridor ahead), extraction
  readout + progress bar, hull/shield panels, cannon-heat gauge with OVERHEAT
  flash, reactor (boost) readout, threat arrows at the canopy edges for
  off-cone hostiles, status strip (AUTO-CANNON / REACTOR / NAV / SHIELD), and
  MISSILE LOCK / IMPACT WARNING alerts. All five chassis themes still restyle
  the cockpit (keys 1–5).
- **Damage feedback** (inherited from the spike + shield layer): canopy flash,
  sparks, growing crack webs, HUD glitch, alarm vignette, shield flare ring on
  absorbed hits, near-death reactor flicker and engine sputter. `H` debug damage
  is QA-sandbox-only.

## What remains pseudo-3D

Everything. The corridor is a one-point-perspective projection
(`ckProject(z) = FOV/(FOV+z)`, pure and unit-tested) over Canvas 2D. Threats
live in a normalized (x, y ∈ [-1,1], z) corridor space; "evasion" is the view
offset normalized into the same space, which makes collision math trivial
(`ckApplyHit`, also pure). There is no camera matrix, no meshes, no depth
buffer — painter's-algorithm sorting only.

## What real WebGL 3D would require

- A WebGL context + shader pipeline (or a hand-rolled matrix stack) replacing
  the projection helpers; meshes or SDF-style raymarching for craft/buildings.
- A real camera (view/projection matrices) so roll/pitch aren't faked by
  offsetting a vanishing point.
- Depth-buffered rendering replacing painter's sorting; glow via bloom passes
  instead of cached radial-gradient sprites.
- Estimated cost: a renderer rewrite for this mode (~1.5–2k lines) with little
  gameplay gain — the corridor abstraction already delivers the feel.

## Recommended next step

**Cockpit races.** The city already has race activities and checkpoint logic;
swapping enemies for checkpoint gates (the energy-gate hazard is 90% of it)
turns this mode into the race view with almost no new systems. After that:
boss-intro flybys (pure presentation), then optionally full flight missions
with objectives. Full dive replacement remains not recommended — swarm combat
needs the top-down read.

## Test coverage

58 pure (projection monotonicity, spawn-lane bounds, class weighting,
auto-target cone/nearest selection, shield-first hit math) + 107 smoke
(mission boot + 240-frame render, spawn/approach, auto-kill without input,
steering/boost, collision shock, win and loss paths both reaching exit with
rewards, top-down dive regression). Suite verified 30/30 consecutive runs;
two pre-existing random-seed flakes in the city tests were also fixed.
