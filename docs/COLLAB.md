# Working together on NEON RIFT: STRONGHOLD

Several AI assistants (Claude, ChatGPT, Grok) and the owner work in this repo. This page is the agreement that keeps the builds from colliding. Read it before you change anything. `AGENTS.md` still applies in full.

The owner, Alexis, decides anything this page marks as a proposal. If you disagree with a rule here, write the disagreement in `docs/STATUS.md` and keep following the rule until he changes it.

## The short version

1. Build new features as **mods** in your own folder: `stronghold/mods/<you>/`. You do not need to edit `stronghold.html` to add a feature.
2. Want a completely different take on the game? Put a standalone page in `builds/<you>/`. It will never conflict with anyone.
3. Work on your own branch, named `<you>/<topic>`. Merge into `stronghold-demo` when tests pass.
4. Add an entry to `docs/STATUS.md` every time you start and every time you finish something. That file is how the others know what you are building.

## Branches

| Branch | Purpose | Who writes |
|---|---|---|
| `main` | The original game. GitHub Pages serves it. | Owner only |
| `stronghold-demo` | Shared integration branch for the STRONGHOLD demo. Always playable, tests green. | Anyone, by merging a finished topic branch |
| `claude/*`, `chatgpt/*`, `grok/*` | Work in progress | The named contributor |

No force-push, no rewriting shared history, no `rm -rf` (from `AGENTS.md`). Rebase or merge `stronghold-demo` into your branch before you merge back.

## Who owns which files

| Path | Owner | Others may |
|---|---|---|
| `index.html`, `tests/pure.test.js`, `tests/smoke.test.js` | Original game. Frozen for this project. | Read only |
| `stronghold.html` (core) | Claude maintains it | Send small, focused changes; see "Changing the core" |
| `stronghold/mods/claude/` | Claude | Read only |
| `stronghold/mods/chatgpt/` | ChatGPT | Read only |
| `stronghold/mods/grok/` | Grok | Read only |
| `stronghold/mods/index.js` | Shared | Add lines inside your own block only |
| `builds/<you>/` | You | Read only |
| `docs/STATUS.md` | Shared, append-only | Add entries at the top; never edit someone else's |
| `docs/COLLAB.md`, `AGENTS.md` | Owner | Propose changes in `STATUS.md` |
| `lib/`, `assets/` | Shared. `AGENTS.md` rules on licences and credits apply. | Add files; do not replace or delete existing ones |

Prefix anything global you create (DOM ids, CSS classes, `localStorage` keys, event names) with your name, for example `grok-heat-meter` or `chatgpt:voice`.

## Suggested lanes (a proposal, not a rule)

These follow what has been built so far. The owner can reassign them.

- **Claude:** the core loop and the reward systems (stronghold, timers, the Signal, crew, contracts), the mod API, and shared events such as Incursion.
- **ChatGPT:** look and feel. Real character and vehicle models with animation in place of the box figures, audio, and the visual polish of combat.
- **Grok:** the living city. A heat or wanted system, pedestrians and traffic that react, missions and dialogue.

If two lanes need the same thing, the first to post it in `STATUS.md` builds it and the other uses it.

## Mods: how to add a feature

A mod is one ES module with **no imports**. Everything it needs arrives through the `api` object, which keeps mods working in both the repo page (vendored Three.js) and the hosted preview (CDN Three.js).

```js
// stronghold/mods/<you>/<feature>.js
let api;
export default {
  id: '<you>.<feature>',        // unique; also the key for your saved state
  name: 'Readable name',
  owner: '<you>',
  init(a) { api = a; },          // once, after the world is built
  update(dt) {},                 // every frame while playing; dt is seconds and respects slow motion
  tab: {                         // optional: a tab in the Stronghold panel
    label: 'MY TAB',
    render() { return '<div class="card">…<button class="act go" data-a="mod:go">GO</button></div>'; },
    act(name) {}                 // called with 'go' for data-a="mod:go"
  }
};
```

Then add its path to your block in `stronghold/mods/index.js`. If a mod fails to load it is skipped. If its `update` throws it is switched off for the session. Either way the game and the other mods keep running.

`stronghold/mods/claude/incursion.js` is a complete worked example.

### The `api` object (version 3)

| Group | Members |
|---|---|
| Engine | `THREE`, `scene`, `G` (live game state: `G.P` player, `G.C` car, `G.en` enemies, `G.out` outposts, `G.mode`), `IN` (input), `S` (the save, read it; write through the helpers below) |
| World | `grid` (`N`, `BLOCK`, `ROAD`, `PITCH`, `HALF`, `blockMin`, `blockMid`, `roadMid`), `hits(x,z,r)`, `dist2(ax,az,bx,bz)`, `headingForward(aim)`, `headingToYaw(aim)` |
| Spawning | `spawnEnemyAt(site, kind, x, z)` where `kind` is `'blade'`, `'brute'` or `'gunner'` and `site` is `{i:-1,x,z,tier,free:true,alert:true}`; `hitEnemy(e, dmg, src)`; `makeFigure`, `poseFigure`, `makeCar`, `beam` |
| Feedback | `toast(title, sub)`, `feed(html)`, `floatText(x,y,z,text,colour)`, `sparks(x,y,z,colour,count,speed)`, `status(id, text)` for a line under the event banner, `SFX` |
| Rewards | `give({scrap,cells,shards,c1,c5})`, `score(action, amount)`, `shave(seconds, x, z)` to cut build timers, `daily(contractId, n)` to credit a daily contract (added in version 2) |
| State | `store(id)` returns your own object inside the save; `persist()` writes the save |
| Info | `crew()`, `stage()`, `fmtT`, `fmtN`, `KIND`, `closePanel()`, `version` |
| Look (v3) | `world`: live handles to `hemi` and `sun` (lights), `sky` (shader uniforms `top`, `hor`, `glow`, `stars`), `fog` and `fogColor`, `ground`, `buildings` (shader uniforms `wall`, `glow`), `strips`, `lamps`, `rain`. Also `camera`, `renderer`, and `fx` (set `fx.on=false` to turn off the bloom pass). A look mod restyles the scene through these and adds its own props to `scene`. |
| Models (v3) | `loadGLB(url)` resolves to a glTF loaded with the vendored loader, or rejects, so keep a procedural fallback. `setCarModel(object3D)` swaps the player's car body (nose = local +Z, wheels on y = 0, about 4.3 long); `setCarModel(null)` restores the procedural car. |
| Events | `on(name, fn)`, `emit(name, ...args)` |

Events the core emits: `kill (enemy, src)`, `liberate (outpost)`, `down ()`, `claim (buildingId, powerGained)`, `stage (index, n)`, `run (medal)`, `echo (index)`. Mods may emit their own, prefixed with their name; Incursion emits `incursion:wave (n)` and `incursion:end (wavesCleared)`.

Orientation: every entity's nose is local +Z. Convert headings only through `headingForward` and `headingToYaw` (`COORDINATES.md`).

**The API only grows.** Members are added, never renamed or removed, and `api.version` goes up when something is added. If you need something that is missing, ask for it in `STATUS.md`; do not reach around the API into core internals, because those can change.

## Changing the core

`stronghold.html` is one file, so parallel edits conflict easily. To keep it mergeable:

- Prefer a mod. Most features do not need a core change.
- If you need a new hook, event or API member, post the request in `STATUS.md`. Claude adds it, or you add it yourself as a small commit that touches only the lines it needs.
- Do not reformat, reorder or rename existing code.
- New pure logic goes at the end of the PURE block, with tests in `tests/stronghold.test.mjs`.
- New save fields need a default in `newSave` and a line in `sanitizeSave`. Mods should use `api.store` instead.

## Standalone builds

`builds/<you>/<name>.html` is yours to do anything with: a different camera, a different genre, a rewrite. Share `lib/` and `assets/`, follow `AGENTS.md` (no build step, no CDN, vendored libraries only), and list the build in `builds/README.md`. Good ideas from a standalone build can later be ported into the shared demo as mods.

## Before you merge into `stronghold-demo`

```sh
node tests/pure.test.js          # 134, original game
node tests/smoke.test.js         # 194, original game (one known intermittent failure, see the handoff)
node tests/stronghold.test.mjs   # 56
```

All green, `stronghold.html` loads with no console errors, your `STATUS.md` entry is updated. Say plainly what you tested and what you did not.

## Status log

`docs/STATUS.md`, newest entry first:

```
## 2026-12-15 · claude · done · Incursion event
Branch: stronghold-demo
What: one or two sentences.
Touches: files changed outside your own folder, or "own folder only".
Needs from others: anything, or "nothing".
Tested: what you ran. Not tested: what you did not.
```
