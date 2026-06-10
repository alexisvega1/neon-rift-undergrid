// Headless smoke test: stubs the DOM, evals the whole game script,
// then actually plays — moves, kills, levels up, buys upgrades, dies, wins.
'use strict';
const fs = require('fs');
const path = require('path');

/* ---- universal stub: callable, chainable, settable ---- */
function anything() {
  const f = function () { return anything(); };
  return new Proxy(f, {
    get(t, p) {
      if (p === Symbol.toPrimitive) return () => 0;
      if (p === 'dataset') return {};
      if (typeof p === 'symbol') return undefined;
      return anything();
    },
    set() { return true; },
    apply() { return anything(); },
    construct() { return anything(); },
  });
}

/* ---- element stub with real classList/dataset/style behavior ---- */
function makeEl() {
  const classes = new Set();
  const el = {
    style: {},
    dataset: {},
    classList: {
      add: c => classes.add(c),
      remove: c => classes.delete(c),
      toggle: (c, on) => { (on === undefined ? !classes.has(c) : on) ? classes.add(c) : classes.delete(c); },
      contains: c => classes.has(c),
    },
    listeners: {},
    addEventListener(ev, fn) { (el.listeners[ev] = el.listeners[ev] || []).push(fn); },
    appendChild: () => el,
    getContext: () => anything(),
  };
  let _inner = '', _text = '';
  Object.defineProperty(el, 'innerHTML', { get: () => _inner, set: v => { _inner = String(v); } });
  Object.defineProperty(el, 'textContent', { get: () => _text, set: v => { _text = String(v); } });
  return el;
}

const elements = {};
const store = new Map();
const windowListeners = {};

global.window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  addEventListener(ev, fn) { (windowListeners[ev] = windowListeners[ev] || []).push(fn); },
  AudioContext: undefined, webkitAudioContext: undefined,
};
global.document = {
  getElementById(id) { return elements[id] || (elements[id] = makeEl()); },
  createElement: () => ({ width: 0, height: 0, getContext: () => anything() }),
};
global.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
global.requestAnimationFrame = () => 0;

/* ---- load the game ---- */
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) { console.error('FAIL: script tag not found'); process.exit(1); }
// eslint-disable-next-line no-eval
eval(m[1]);
const T = global.window.__TEST;

let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { failed++; console.error('FAIL  ' + name + ' — ' + (e && e.stack || e)); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function step(n, dt) { for (let i = 0; i < n; i++) { T.update(dt || 1 / 60); T.render(); T.updateHUD(); } }
function key(k, down) {
  for (const fn of windowListeners[down ? 'keydown' : 'keyup'] || []) fn({ key: k, preventDefault() {} });
}

t('script evaluates and exposes hooks', () => {
  assert(T && typeof T.startRun === 'function');
  assert(T.state === 'menu');
});

t('a run starts with sane state', () => {
  T.startRun();
  const r = T.getRun();
  assert(T.state === 'run');
  assert(r.p.hp === 100 && r.p.maxhp === 100, 'hp should be 100 with no meta');
  assert(r.weapons.length === 1 && r.weapons[0].id === 'blaster');
});

t('player moves with WASD and stops on keyup', () => {
  const r = T.getRun();
  const x0 = r.p.x;
  key('d', true); step(30); key('d', false);
  assert(r.p.x > x0 + 50, 'player did not move right');
});

t('blaster kills a nearby enemy and drops XP', () => {
  const r = T.getRun();
  T.spawnEnemy('grunt', r.p.x + 150, r.p.y);
  const kills0 = r.kills;
  step(240); // 4 seconds of auto-fire
  assert(r.kills > kills0, 'no kill registered');
  assert(r.gems.length > 0 || r.xp > 0 || r.lvl > 1, 'no xp dropped/collected');
});

t('time-based spawner produces enemies', () => {
  const r = T.getRun();
  step(300);
  assert(r.enemies.length > 0, 'spawner produced nothing');
  assert(r.t > 9, 'run clock not advancing');
});

t('xp gain triggers the level-up draft with 3 choices', () => {
  T.gainXP(1000);
  step(1);
  assert(T.state === 'levelup', 'level-up screen did not open');
  const r = T.getRun();
  assert(r.choices.length === 3, 'expected 3 cards, got ' + r.choices.length);
});

t('picking a card applies it and resumes (or chains)', () => {
  const r = T.getRun();
  const weapons0 = r.weapons.length;
  const passives0 = Object.keys(r.passives).length;
  while (T.state === 'levelup') T.pickCard(0);
  assert(T.state === 'run', 'did not resume');
  assert(r.weapons.length > weapons0 || Object.keys(r.passives).length > passives0
    || r.weapons.some(w => w.lvl > 1), 'choice had no effect');
});

t('keyboard shortcut also picks cards', () => {
  T.gainXP(2000);
  step(1);
  assert(T.state === 'levelup');
  while (T.state === 'levelup') key('1', true);
  assert(T.state === 'run');
});

t('boss spawns on schedule and has a boss flag', () => {
  const r = T.getRun();
  r.t = T.BOSSES[0].at - 0.01;
  step(5);
  assert(r.boss && r.boss.boss === true, 'boss missing at ' + T.BOSSES[0].at + 's');
  assert(r.boss.name === T.BOSSES[0].name);
});

t('killing the boss clears it and counts', () => {
  const r = T.getRun();
  // isolate the boss so the nearest-enemy targeting actually shoots it
  r.enemies = r.enemies.filter(e => e.boss);
  r.boss.hp = 1;
  r.boss.x = r.p.x + 160; r.boss.y = r.p.y;
  step(120);
  assert(!r.boss, 'boss not cleared');
  assert(r.bossKills === 1, 'boss kill not counted');
});

t('pause toggles and shows build info', () => {
  T.togglePause();
  assert(T.state === 'pause');
  T.togglePause();
  assert(T.state === 'run');
});

t('death ends the run, banks cores, persists the save', () => {
  const r = T.getRun();
  r.p.hp = 0.0001; r.p.inv = 0;
  T.spawnEnemy('grunt', r.p.x, r.p.y);
  step(10);
  assert(T.state === 'over', 'run did not end on death');
  assert(T.getSave().cores > 0, 'no cores earned');
  assert(T.getSave().stats.runs === 1, 'run not counted');
  assert(store.has('neonrift_save_v1'), 'save not written to localStorage');
  const onDisk = JSON.parse(store.get('neonrift_save_v1'));
  assert(onDisk.cores === T.getSave().cores, 'persisted cores mismatch');
});

t('shop purchase deducts cores and applies next run', () => {
  const save = T.getSave();
  save.cores = 500;
  const ok = T.buyMeta('vit');
  assert(ok, 'purchase failed');
  assert(save.meta.vit === 1 && save.cores === 470, 'cost 30 not deducted correctly');
  assert(!T.buyMeta('nonexistent'), 'bought a nonexistent item');
  T.startRun();
  assert(T.getRun().p.maxhp === 120, 'Hull Plating did not apply (+20 HP)');
});

t('insufficient cores blocks purchase', () => {
  const save = T.getSave();
  save.cores = 0;
  assert(!T.buyMeta('pow'), 'bought with 0 cores');
});

t('surviving to 10:00 wins and pays the bonus', () => {
  const save = T.getSave();
  const cores0 = save.cores;
  const r = T.getRun();
  r.t = 599.99; r.p.hp = 99999; r.p.maxhp = 99999;
  step(5);
  assert(T.state === 'over', 'run did not end at the win time');
  assert(save.stats.wins === 1, 'win not counted');
  assert(save.cores - cores0 >= 250, 'win bonus not paid');
});

t('save survives a reload (mergeSave round-trip through localStorage)', () => {
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.meta.vit === 1 && raw.stats.wins === 1 && raw.stats.runs >= 2);
});

t('long stress run: 30 simulated seconds with all weapons, no crash', () => {
  T.startRun();
  const r = T.getRun();
  for (const id of ['orbit', 'bolt', 'nova', 'rail', 'seeker'])
    T.applyChoice({ kind: 'w', id, lvl: 1 });
  for (const id of ['power', 'haste', 'magnet']) T.applyChoice({ kind: 'p', id, lvl: 1 });
  // unlock-gated weapons are applied directly here on purpose: stress every code path
  key('w', true);
  for (let i = 0; i < 1800; i++) {
    T.update(1 / 60); T.render(); T.updateHUD();
    if (T.state === 'levelup') T.pickCard(0);
    if (T.state === 'over') break;
    if (i === 600) { key('w', false); key('a', true); }
    if (i === 1200) { key('a', false); key('s', true); }
  }
  key('s', false);
  assert(r.t > 5, 'simulation stalled');
  console.log(`      (survived ${r.t.toFixed(1)}s, ${r.kills} kills, ${r.enemies.length} enemies alive, state=${T.state})`);
});

/* ================= RPG layer ================= */
function cstep(n) { for (let i = 0; i < n; i++) { T.cityUpdate(1 / 60); T.cityRender(); T.updateHUD(); } }

t('city generates deterministically from the seed', () => {
  const a = T.genCity(42), b = T.genCity(42), c = T.genCity(43);
  assert(a.districts.length === 5 && a.gates.length === 5, 'expected 5 districts/gates');
  assert(a.buildings.length > 30, 'too few buildings: ' + a.buildings.length);
  assert(a.npcs.length === T.NPC_DEFS.length, 'NPCs missing');
  assert(JSON.stringify(a.buildings) === JSON.stringify(b.buildings), 'same seed differs');
  assert(JSON.stringify(a.buildings) !== JSON.stringify(c.buildings), 'different seeds identical');
});

t('entering the city lands downtown and renders', () => {
  T.enterCity(2);
  assert(T.state === 'city');
  const c = T.getCity();
  assert(c.districts[2].id === 'downtown');
  assert(Math.abs(T.cityPos.x - c.districts[2].cx) < 1);
  cstep(30);
});

t('walking the strip moves the player and tracks districts', () => {
  const x0 = T.cityPos.x;
  key('a', true); cstep(40); key('a', false);
  assert(T.cityPos.x < x0 - 60, 'did not walk west');
});

t('talking to a fixer offers the first chain quest; accepting tracks it', () => {
  const vex = T.npc('vex');
  T.cityPos.x = vex.x + 30; T.cityPos.y = vex.y;
  cstep(2);
  assert(T.getNear() && T.getNear().kind === 'npc' && T.getNear().npc.id === 'vex', 'vex not in range');
  T.interact();
  assert(T.getCityPanel() === 'dialog', 'dialog did not open');
  assert(T.getDlg().opts[0].label.includes('Pest Control'), 'k1 not offered: ' + T.getDlg().opts[0].label);
  T.dlgChoose(0);
  assert(T.getSave().quests.active.k1, 'k1 not active after accepting');
  assert(T.getCityPanel() === null, 'dialog did not close');
});

t('kills during a dive advance the kill quest', () => {
  T.startRun();
  const r = T.getRun();
  T.spawnEnemy('grunt', r.p.x + 140, r.p.y);
  step(240);
  assert(T.getSave().quests.active.k1.p > 0, 'no quest progress from kills');
});

t('turning in a complete quest pays cores, rep, and chains to the next', () => {
  const save = T.getSave();
  save.quests.active.k1.p = 60;
  const cores0 = save.cores;
  T.enterCity(0);
  T.openDialog(T.npc('vex'));
  assert(T.getDlg().opts[0].label.includes('Collect'), 'turn-in option missing');
  T.dlgChoose(0);
  assert(save.cores === cores0 + 60, 'cores not paid');
  assert(save.rep.kessler === 20, 'rep not granted');
  assert(save.quests.done.includes('k1') && !save.quests.active.k1, 'k1 not closed out');
  assert(T.getDlg().opts[0].label.includes('Marked Targets'), 'k2 not offered next');
  T.closePanel();
});

t('finished chains roll over to deterministic procedural bounties', () => {
  const save = T.getSave();
  save.quests.done.push('k2', 'k3');
  const q1 = T.getQuest('bounty_kessler_0'), q2 = T.getQuest('bounty_kessler_0');
  assert(q1 && q1.type === 'kill' && q1.count >= 30, 'bounty malformed');
  assert(q1.etype === q2.etype && q1.count === q2.count, 'bounty not deterministic');
  T.openDialog(T.npc('vex'));
  assert(T.getDlg().opts[0].label.includes('bounty'), 'bounty not offered: ' + T.getDlg().opts[0].label);
  T.dlgChoose(0);
  assert(save.quests.active.bounty_kessler_0, 'bounty not accepted');
  delete save.quests.active.bounty_kessler_0;
});

t('survive-type quests complete from run results', () => {
  T.acceptQuest('f1');
  T.startRun();
  T.getRun().t = 250;
  T.endRun(false);
  assert(T.questComplete('f1'), 'survive quest did not complete at 250s');
  delete T.getSave().quests.active.f1;
});

t('level-type quests complete from in-run levels; win event works', () => {
  T.acceptQuest('a2');
  T.startRun();
  T.gainXP(50000);
  assert(T.questComplete('a2'), 'level quest did not complete');
  delete T.getSave().quests.active.a2;
  T.acceptQuest('seal');
  T.questEvent('win', 1);
  assert(T.questComplete('seal'), 'win event ignored');
  delete T.getSave().quests.active.seal;
  T.endRun(false);
});

t('equipped gear feeds dive stats', () => {
  const save = T.getSave();
  save.inventory.push({ uid: 901, name: 'Test Shell', slot: 'shell', rarity: 'rare',
    mods: { hp: 30, dmg: 10 }, price: 50 });
  const idx = save.inventory.length - 1;
  assert(T.equipItem(idx), 'equip failed');
  assert(T.itemStat('hp') === 30 && T.itemStat('dmg') === 10, 'itemStat wrong');
  T.startRun();
  assert(T.getRun().p.maxhp === 150, 'expected 100 +20 meta vit +30 item = 150, got ' + T.getRun().p.maxhp);
  T.endRun(false);
  assert(T.unequipItem('shell'), 'unequip failed');
  T.sellItem(save.inventory.length - 1);
});

t('boss kills always drop salvage into the run', () => {
  T.startRun();
  const r = T.getRun();
  r.enemies = [];
  const b = T.spawnBoss(T.BOSSES[0]);
  b.hp = 0.01; b.x = r.p.x + 120; b.y = r.p.y;
  step(120);
  assert(r.bossKills === 1, 'boss not killed');
  assert(r.salvage.length === 1, 'boss dropped no salvage');
  assert(r.salvage[0].rarity === 'rare', 'first boss should drop rare, got ' + r.salvage[0].rarity);
  const inv0 = T.getSave().inventory.length;
  T.endRun(false);
  assert(T.getSave().inventory.length === inv0 + 1, 'salvage not banked at run end');
});

t('vendors sell, deduct cores, and mark stock sold', () => {
  const save = T.getSave();
  save.cores = 5000;
  T.enterCity(0);
  const mama = T.npc('mama');
  T.openVendor(mama);
  const stock = T.vendorStock(mama);
  assert(stock.length === 3 && stock.every(Boolean), 'bad stock');
  const inv0 = save.inventory.length, cores0 = save.cores;
  assert(T.buyVendor(0), 'purchase failed');
  assert(save.inventory.length === inv0 + 1, 'item not delivered');
  assert(save.cores === cores0 - T.vendPrice(mama, stock[0]), 'wrong price charged');
  assert(!T.buyVendor(0), 'double-bought the same stock slot');
  T.closePanel();
});

t('district modifiers change the dive (undergrid +25% enemy HP)', () => {
  T.startRun();
  const base = T.spawnEnemy('grunt', 0, 0).maxhp;
  T.endRun(false);
  T.startRun(T.getCity().districts[4]);
  const buffed = T.spawnEnemy('grunt', 0, 0).maxhp;
  assert(Math.abs(buffed / base - 1.25) < 0.01, `expected 1.25x HP, got ${(buffed / base).toFixed(3)}`);
  T.endRun(false);
});

t('journal and inventory panels render without crashing', () => {
  T.enterCity(2);
  T.togglePanel('journal'); T.closePanel();
  T.togglePanel('inv'); T.closePanel();
});

t('RPG state persists through localStorage round-trip', () => {
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.v === 2, 'save not v2');
  assert(raw.rep.kessler === 20, 'rep not persisted');
  assert(raw.quests.done.includes('k1'), 'quest completion not persisted');
  assert(typeof raw.citySeed === 'number' && raw.citySeed > 0, 'citySeed missing');
});

t('exit to title returns to the menu', () => {
  T.exitToTitle();
  assert(T.state === 'menu');
});

/* ================= co-op ================= */

t('squad of two spawns with separate builds and split controls', () => {
  T.getSave().settings.party = 2;
  T.startRun();
  const r = T.getRun();
  assert(r.party === 2 && r.players.length === 2, 'squad not created');
  assert(r.players[0].weapons !== r.players[1].weapons, 'builds are shared objects');
  assert(r.p === r.players[0], 'run.p alias broken');
  const x1 = r.players[0].x, x2 = r.players[1].x;
  key('d', true); step(30); key('d', false);
  assert(r.players[0].x > x1 + 40, 'P1 did not move on WASD');
  assert(Math.abs(r.players[1].x - x2) < 25, 'P2 moved on WASD');
  const y2 = r.players[1].y, px = r.players[0].x;
  key('arrowdown', true); step(30); key('arrowdown', false);
  assert(r.players[1].y > y2 + 40, 'P2 did not move on arrows');
  assert(Math.abs(r.players[0].x - px) < 25, 'P1 moved on arrows in squad mode');
});

t('enemies hunt the nearest pilot', () => {
  const r = T.getRun();
  r.enemies = [];
  r.players[0].x = -300; r.players[0].y = 0;
  r.players[1].x = 300; r.players[1].y = 0;
  const e = T.spawnEnemy('grunt', 240, 200);
  e.hp = e.maxhp = 999999;
  const d0 = Math.hypot(e.x - r.players[1].x, e.y - r.players[1].y);
  step(20);
  const d1 = Math.hypot(e.x - r.players[1].x, e.y - r.players[1].y);
  assert(d1 < d0, 'enemy did not close on P2 (nearest)');
});

t('level-up drafts rotate through the squad', () => {
  const seen = new Set();
  T.gainXP(3000);
  step(1);
  assert(T.state === 'levelup', 'no draft opened');
  let guard = 0;
  while (T.state === 'levelup' && guard++ < 30) {
    seen.add(T.getRun().draftPl.i);
    T.pickCard(0);
  }
  assert(seen.has(0) && seen.has(1), 'draft did not rotate: ' + [...seen]);
});

t('a downed pilot leaves the run going and can be revived', () => {
  const r = T.getRun();
  const p2 = r.players[1];
  r.enemies = [];
  p2.hp = 0.01; p2.inv = 0;
  const killer = T.spawnEnemy('grunt', p2.x + 4, p2.y);
  killer.hp = killer.maxhp = 999999;
  step(10);
  assert(p2.down, 'P2 not downed');
  assert(T.state === 'run', 'run ended with P1 still alive');
  r.enemies = [];
  r.players[0].x = p2.x + 30; r.players[0].y = p2.y;
  step(220); // > 2.5s channel
  assert(!p2.down && p2.hp > 0, 'P2 not revived by proximity');
});

t('full squad wipe ends the run', () => {
  const r = T.getRun();
  for (const pl of r.players) {
    pl.hp = 0.01; pl.inv = 0;
    const e = T.spawnEnemy('grunt', pl.x + 4, pl.y);
    e.hp = e.maxhp = 999999;
  }
  step(60);
  assert(T.state === 'over', 'squad wipe did not end the run');
});

t('enemy pressure scales with squad size', () => {
  T.getSave().settings.party = 1;
  T.startRun();
  const solo = T.spawnEnemy('grunt', 0, 0).maxhp;
  T.endRun(false);
  T.getSave().settings.party = 2;
  T.startRun();
  const duo = T.spawnEnemy('grunt', 0, 0).maxhp;
  const r = T.getRun();
  const boss = T.spawnBoss(T.BOSSES[0]);
  assert(Math.abs(duo / solo - 1.3) < 0.01, `expected 1.3x grunt HP, got ${(duo / solo).toFixed(3)}`);
  assert(Math.abs(boss.maxhp / T.BOSSES[0].hp - 1.5) < 0.01, 'boss HP not squad-scaled');
  T.endRun(false);
  T.getSave().settings.party = 1;
});

t('solo runs are unchanged: one pilot, arrows still steer P1', () => {
  T.startRun();
  const r = T.getRun();
  assert(r.party === 1 && r.players.length === 1, 'solo created a squad');
  const x0 = r.p.x;
  key('arrowright', true); step(30); key('arrowright', false);
  assert(r.p.x > x0 + 40, 'arrows stopped working for P1 in solo');
  T.endRun(false);
});

console.log(`\nsmoke.test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
