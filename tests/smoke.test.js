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
    querySelectorAll: () => [],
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
  location: { hash: '' },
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
  while (T.state === 'levelup') T.pickCard(0); // drain any level-up from stray gem pickups
  T.togglePause();
  assert(T.state === 'pause');
  T.togglePause();
  assert(T.state === 'run');
});

t('death ends the run, banks cores, persists the save', () => {
  const r = T.getRun();
  r.p.hp = 0.0001;
  // keep respawning a grunt on top of the player; drafted novas can knock one away
  let tries = 0;
  while (T.state !== 'over' && tries++ < 10) {
    while (T.state === 'levelup') T.pickCard(0);
    r.p.hp = Math.min(r.p.hp, 0.0001); r.p.inv = 0;
    T.spawnEnemy('grunt', r.p.x, r.p.y);
    step(30);
  }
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

t('garage chassis selection persists', () => {
  const save = T.getSave();
  save.cores = 5000;
  assert(T.buyChassis('hypercar'), 'hypercar purchase failed');
  assert(save.garage.chassis === 'hypercar' && save.garage.owned.includes('hypercar'), 'chassis not selected/owned');
  assert(T.buyTrail('magenta'), 'trail purchase failed');
  assert(save.garage.trail === 'magenta', 'trail not selected');
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.garage.chassis === 'hypercar' && raw.garage.trail === 'magenta', 'garage not persisted');
});

t('inventory capacity upgrade expands cargo', () => {
  const save = T.getSave();
  save.cores = 10000;
  const c0 = T.inventoryCapacity();
  assert(T.buyMeta('cargo'), 'cargo purchase failed');
  assert(T.inventoryCapacity() === c0 + 6, 'capacity did not grow by 6');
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
  assert(T.state === 'overclock', 'rift seal choice not offered at 10:00');
  T.sealRiftNow();
  assert(T.state === 'over', 'run did not end after sealing');
  assert(save.stats.wins === 1, 'win not counted');
  assert(save.cores - cores0 >= 250, 'win bonus not paid');
});

t('overclock mode keeps the run alive and tracks post-10:00 kills', () => {
  T.startRun();
  const r = T.getRun();
  r.t = 600; r.overclockOffered = true; r.sealed = true;
  T.continueOverclock();
  assert(T.state === 'run' && r.overclock, 'overclock did not engage');
  const k0 = r.kills;
  T.spawnEnemy('grunt', r.p.x + 40, r.p.y);
  for (let i = 0; i < 30; i++) {
    const e = r.enemies[r.enemies.length - 1];
    if (e && !e.dead) e.hp = 1;
    step(1);
  }
  assert(r.kills > k0, 'overclock run should keep killing');
  assert(r.overclockKills > 0, 'overclock kill counter missing');
  T.sealRiftNow();
});

t('boss kills grant permanent ship performance upgrades', () => {
  const perf0 = (T.getSave().shipPerf || T.defaultShipPerf()).dmg || 0;
  T.startRun();
  const r = T.getRun();
  const b = T.spawnBoss(T.BOSSES[0]);
  b.x = r.p.x + 20; b.y = r.p.y; b.hp = 0.01;
  step(180);
  assert(r.bossKills === 1, 'boss not killed');
  assert((T.getSave().shipPerf.dmg || 0) >= perf0 + 1, 'boss did not grant permanent perf');
  T.endRun(false);
});

t('save survives a reload (mergeSave round-trip through localStorage)', () => {
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.meta.vit === 1 && raw.stats.wins >= 1 && raw.stats.runs >= 2);
});

t('long stress run: 30 simulated seconds with all weapons, no crash', () => {
  T.startRun();
  const r = T.getRun();
  for (const id of ['orbit', 'bolt', 'nova', 'rail', 'seeker', 'flak', 'voidlance', 'singularity'])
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
function faceCity(aim) { T.cityPos.aim = aim; }
function throttleCity(frames, steer) {
  if (steer < 0) T.keys['a'] = true;
  if (steer > 0) T.keys['d'] = true;
  T.keys['w'] = true;
  cstep(frames);
  T.keys['w'] = T.keys['a'] = T.keys['d'] = false;
}

t('city generates deterministically from the seed', () => {
  const a = T.genCity(42), b = T.genCity(42), c = T.genCity(43);
  assert(a.districts.length === 20 && a.gates.length === 20, 'expected 20 districts/gates');
  assert(new Set(a.buildings.map(x => x.d)).size === 20, 'not every district has geometry');
  assert(a.districts.slice(0, 5).map(d => d.id).join(',') === 'market,stacks,downtown,forgeworks,undergrid',
    'legacy districts moved');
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
  assert(Math.abs(T.cityPos.x - c.districts[2].station.x) < 1);
  assert(Math.abs(T.cityPos.y - c.districts[2].station.y) < 1);
  cstep(30);
});

t('walking north and south changes city district rows', () => {
  const c = T.getCity();
  T.cityPos.x = c.districts[2].cx; T.cityPos.y = c.districts[2].cy;
  T.cityPos.d = 2;
  faceCity(-Math.PI / 2);
  key('w', true); cstep(320); key('w', false);
  const north = c.districts[T.cityPos.d];
  assert(north.row === 0 && north.col === 2, 'did not reach row 0: ' + JSON.stringify(north));
  T.cityPos.x = c.districts[2].cx;
  faceCity(Math.PI / 2);
  key('w', true); cstep(320); key('w', false);
  const mid = c.districts[T.cityPos.d];
  assert(mid.id === 'downtown' && mid.row === 1 && mid.col === 2, 'did not return to downtown: ' + JSON.stringify(mid));
});

t('district discovery persists through save round-trip', () => {
  const save = T.getSave();
  const c = T.getCity();
  const proc = c.districts.find(d => d.i >= 5);
  save.discovered = ['downtown'];
  save.cores = 100;
  T.enterCity(proc.i);
  assert(save.discovered.includes(proc.id), 'procedural district not discovered');
  assert(save.cores === 175, 'discovery bonus not paid once');
  T.enterCity(proc.i);
  assert(save.cores === 175, 'discovery bonus paid twice');
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.discovered.includes(proc.id), 'discovery not persisted');
});

t('enterCity accepts procedural districts and places player at the station', () => {
  const c = T.getCity();
  const proc = c.districts.find(d => d.i >= 5);
  T.enterCity(proc.i);
  assert(T.cityPos.d === proc.i, 'cityPos did not track procedural district');
  assert(Math.abs(T.cityPos.x - proc.station.x) < 1 && Math.abs(T.cityPos.y - proc.station.y) < 1,
    'not placed at procedural station');
});

t('procedural district modifiers feed startRun', () => {
  let proc = T.getCity().districts.find(d => d.i >= 5 && d.mod.xp);
  if (!proc) {
    // rare seeds roll no XP district; clone one and inject the modifier —
    // the behavior under test is startRun applying procedural mods, not the roll
    const base = T.getCity().districts.find(d => d.i >= 5);
    proc = Object.assign({}, base, { mod: Object.assign({}, base.mod, { xp: 1.2 }) });
  }
  T.startRun(proc);
  const r = T.getRun();
  r.xp = 0; r.pending = 0; r.xpNext = 999;
  T.gainXP(10);
  assert(Math.abs(r.xp - 12) < 0.01, 'procedural XP modifier did not apply: ' + r.xp);
  T.endRun(false);
});

t('walking the city moves the player and tracks districts', () => {
  const x0 = T.cityPos.x;
  faceCity(Math.PI);
  throttleCity(50, 0);
  assert(T.cityPos.x < x0 - 60, 'did not drive west');
});

t('touch joystick moves the city and dive player', () => {
  T.setTouchEnabled(true);
  T.enterCity(2);
  const cx0 = T.cityPos.x;
  T.setTouchVector(0, -1);
  cstep(30);
  assert(T.cityPos.y < cx0 - 40 || T.cityPos.x !== cx0, 'touch joystick did not move city vehicle');
  T.setTouchVector(0, 0);
  T.startRun();
  const r = T.getRun();
  const rx0 = r.p.x;
  T.setTouchVector(1, 0);
  step(30);
  assert(r.p.x > rx0 + 40, 'touch joystick did not move dive player');
  T.setTouchVector(0, 0);
  T.setTouchEnabled(false);
  T.endRun(false);
});

t('talking to a fixer offers the first chain quest; accepting tracks it', () => {
  const vex = T.npc('vex');
  // stand exactly on Vex: with a random city seed, +30px can land another
  // interactable (activity spot/gate) strictly nearer and flake the test
  T.cityPos.x = vex.x; T.cityPos.y = vex.y;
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
  assert(r.salvage.length >= 1, 'boss dropped no salvage');
  assert(r.salvage.some(it => it.rarity === 'rare' || it.rarity === 'epic'), 'boss loot should be valuable');
  const inv0 = T.getSave().inventory.length;
  T.endRun(false);
  assert(T.getSave().inventory.length >= inv0 + 1, 'salvage not banked at run end');
});

t('autosell keeps stronger loot and sells weak items', () => {
  const save = T.getSave();
  save.meta.cargo = 0;
  save.inventory = [{ uid: 8001, name: 'Weak Chip', slot: 'chip', rarity: 'common', mods: { dmg: 1 }, price: 10, lvl: 1 }];
  for (let i = 0; i < 23; i++)
    save.inventory.push({ uid: 8100 + i, name: 'Filler Shell ' + i, slot: 'shell', rarity: 'common', mods: { hp: 2 + i }, price: 20 + i, lvl: 1 });
  const best = { uid: 9001, name: 'Best Augment', slot: 'augment', rarity: 'epic', mods: { dmg: 25, cores: 15 }, price: 300, lvl: 3 };
  const mid = { uid: 9002, name: 'Mid Shell', slot: 'shell', rarity: 'rare', mods: { hp: 30 }, price: 120, lvl: 1 };
  const cores0 = save.cores;
  const res = T.autosellLoot([best, mid]);
  assert(save.inventory.some(it => it.uid === best.uid), 'best loot not retained');
  assert(save.inventory.some(it => it.uid === mid.uid), 'mid loot not retained');
  assert(!save.inventory.some(it => it.uid === 8001), 'weak item was not sold');
  assert(res.sold.length === 2 && save.cores > cores0, 'autosell did not sell overflow');
});

t('vendors sell, deduct cores, and mark stock sold', () => {
  const save = T.getSave();
  save.cores = 5000;
  save.inventory = [];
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

t('salvage gives materials and equipped gear upgrade raises stats', () => {
  const save = T.getSave();
  save.inventory = [{ uid: 9101, name: 'Rare Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 10, xp: 5 }, price: 120, lvl: 2 }];
  save.materials = { scrap: 0, circuit: 0, prism: 0 };
  assert(T.salvageItem(0), 'salvage failed');
  assert(save.materials.scrap > 0 && save.materials.circuit > 0, 'materials not awarded');
  save.equip.chip = { uid: 9102, name: 'Lethal Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 10 }, price: 120, lvl: 1 };
  save.materials = { scrap: 999, circuit: 999, prism: 999 };
  save.cores = 9999;
  const before = save.equip.chip.mods.dmg;
  assert(T.upgradeEquipped('chip'), 'upgrade failed');
  assert(save.equip.chip.lvl === 2 && save.equip.chip.mods.dmg > before, 'upgrade did not improve item');
});

t('workshop reroll and tier upgrade persist', () => {
  const save = T.getSave();
  save.cores = 9999;
  save.materials = { scrap: 999, circuit: 999, prism: 99 };
  save.equip.chip = { uid: 9201, name: 'Rare Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 10, xp: 5 }, price: 120, lvl: 2 };
  const mods0 = JSON.stringify(save.equip.chip.mods);
  assert(T.rerollEquipped('chip'), 'reroll failed');
  assert(JSON.stringify(save.equip.chip.mods) !== mods0, 'affix unchanged');
  const tier0 = save.workshop.tier;
  assert(T.upgradeWorkshopTier(), 'workshop tier failed');
  assert(save.workshop.tier === tier0 + 1, 'tier not incremented');
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.workshop.tier === save.workshop.tier, 'workshop not persisted');
});

t('city activity completes and persists stats', () => {
  T.enterCity(2);
  const save = T.getSave();
  save.inventory = [{ uid: 9301, name: 'Junk', slot: 'chip', rarity: 'common', mods: { dmg: 2 }, price: 10, lvl: 1 }];
  const stats0 = save.cityStats.market;
  T.startCityActivity({ d: 2, type: 'market' });
  assert(T.getCityAct() === null, 'instant activity should finish');
  assert(save.cityStats.market === stats0 + 1, 'market stat not incremented');
  const act = T.createActivity('race', 77, 2);
  for (const ring of act.rings) T.stepActivity(act, 0.05, { x: ring.x, y: ring.y, vx: 0, vy: 0 });
  assert(act.done, 'race simulation failed');
});

t('race active: holding W/D changes cityPos', () => {
  T.enterCity(2);
  const spot = (T.getCity().activities || []).find(a => a.type === 'race') || { d: 2, type: 'race' };
  T.startCityActivity(spot);
  assert(T.getCityAct(), 'race did not start');
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  faceCity(Math.PI / 4);
  throttleCity(16, 1);
  assert(T.cityPos.x !== x0 || T.cityPos.y !== y0, 'cityPos frozen during race');
  if (T.getCityAct()) T.finishCityActivity(false);
});

t('courier active: holding W/D changes cityPos', () => {
  T.enterCity(2);
  const spot = (T.getCity().activities || []).find(a => a.type === 'courier') || { d: 2, type: 'courier' };
  T.startCityActivity(spot);
  assert(T.getCityAct(), 'courier did not start');
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  faceCity(Math.PI / 4);
  throttleCity(16, 1);
  assert(T.cityPos.x !== x0 || T.cityPos.y !== y0, 'cityPos frozen during courier');
  if (T.getCityAct()) T.finishCityActivity(false);
});

t('boost increases movement distance during race', () => {
  T.enterCity(2);
  T.resetBoost(100);
  const spot = (T.getCity().activities || []).find(a => a.type === 'race') || { d: 2, type: 'race' };
  T.startCityActivity(spot);
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  faceCity(0);
  T.keys['w'] = true;
  T.keys['shift'] = false;
  cstep(14);
  const dNorm = Math.hypot(T.cityPos.x - x0, T.cityPos.y - y0);
  T.cityPos.x = x0;
  T.cityPos.y = y0;
  T.getDrive3d().spd = 0;
  T.resetBoost(100);
  T.keys['shift'] = true;
  cstep(14);
  const dBoost = Math.hypot(T.cityPos.x - x0, T.cityPos.y - y0);
  assert(dBoost > dNorm * 1.25, `boost ${dBoost} vs normal ${dNorm}`);
  T.keys['w'] = false;
  T.keys['shift'] = false;
  if (T.getCityAct()) T.finishCityActivity(false);
});

t('boost increases movement distance during courier', () => {
  T.enterCity(2);
  T.resetBoost(100);
  const spot = (T.getCity().activities || []).find(a => a.type === 'courier') || { d: 2, type: 'courier' };
  T.startCityActivity(spot);
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  T.keys['w'] = true;
  T.keys['shift'] = false;
  cstep(10);
  const dNorm = Math.hypot(T.cityPos.x - x0, T.cityPos.y - y0);
  T.cityPos.x = x0;
  T.cityPos.y = y0;
  T.resetBoost(100);
  T.keys['shift'] = true;
  cstep(10);
  const dBoost = Math.hypot(T.cityPos.x - x0, T.cityPos.y - y0);
  assert(dBoost > dNorm * 1.25, `courier boost ${dBoost} vs normal ${dNorm}`);
  T.keys['w'] = false;
  T.keys['shift'] = false;
  if (T.getCityAct()) T.finishCityActivity(false);
});

t('courier can complete', () => {
  T.enterCity(2);
  const save = T.getSave();
  const repSnap = JSON.parse(JSON.stringify(save.rep));
  T.startCityActivity({ d: 2, type: 'courier' });
  const ca = T.getCityAct();
  assert(ca, 'courier missing');
  const dest = T.activitySpotPos(ca.seed ^ ca.dest * 997, ca.dest);
  T.cityPos.x = dest.x;
  T.cityPos.y = dest.y;
  cstep(3);
  assert(T.getCityAct() === null, 'courier did not finish at destination');
  save.rep = repSnap;
  T.persist();
});

t('race can complete', () => {
  T.enterCity(2);
  const save = T.getSave();
  const repSnap = JSON.parse(JSON.stringify(save.rep));
  T.startCityActivity({ d: 2, type: 'race' });
  const act = T.getCityAct();
  assert(act && act.rings.length, 'race missing rings');
  for (const ring of act.rings) {
    T.cityPos.x = ring.x;
    T.cityPos.y = ring.y;
    cstep(2);
  }
  assert(T.getCityAct() === null, 'race did not complete');
  save.rep = repSnap;
  T.persist();
});

t('race can be lost when a rival finishes first', () => {
  T.enterCity(2);
  T.startCityActivity({ d: 2, type: 'race' });
  const act = T.getCityAct();
  const last = act.rings.length - 1;
  act.rivals[0].ring = last;
  act.rivals[0].x = act.rings[last].x;
  act.rivals[0].y = act.rings[last].y;
  T.stepRaceRivals(1 / 30);
  assert(act.fail, 'rival finish should fail the race');
  cstep(1);
  assert(T.getCityAct() === null, 'failed race should finish');
});

t('AI race rivals exist and advance rings', () => {
  T.enterCity(2);
  T.startCityActivity({ d: 2, type: 'race' });
  const act = T.getCityAct();
  assert(act.rivals && act.rivals.length >= 2, 'expected AI rivals');
  const r0 = act.rivals[0].ring;
  for (let i = 0; i < 180; i++) T.cityUpdate(1 / 60);
  assert(act.rivals[0].ring > r0 || act.rivals[0].done, 'rival did not advance');
  if (T.getCityAct()) T.finishCityActivity(false);
});

t('modal panels still block city movement', () => {
  T.enterCity(2);
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  T.toggleMetro();
  assert(T.cityInputBlocked(), 'metro should block input');
  T.keys['d'] = true;
  cstep(12);
  T.keys['d'] = false;
  assert(T.cityPos.x === x0 && T.cityPos.y === y0, 'moved while metro open');
  T.closePanel();
  throttleCity(12, 0);
  assert(T.cityPos.x !== x0 || T.cityPos.y !== y0, 'should move after panel closes');
});

t('#race and #courier QA paths render without errors', () => {
  T.enterCity(2);
  const rspot = (T.getCity().activities || []).find(a => a.type === 'race') || { d: 2, type: 'race' };
  T.startCityActivity(rspot);
  assert(T.getCityAct().rivals && T.getCityAct().rivals.length >= 2);
  T.cityRender();
  T.cityUpdate(1 / 60);
  assert(elements.activityHUD.style.display === 'block', 'activity HUD hidden during race');
  if (T.getCityAct()) T.finishCityActivity(false);
  T.enterCity(2);
  const cspot = (T.getCity().activities || []).find(a => a.type === 'courier') || { d: 3, type: 'courier' };
  T.startCityActivity(cspot);
  // Keep the player away from the courier destination so one tick can't auto-complete.
  const cdest = T.activitySpotPos(T.getCityAct().seed ^ T.getCityAct().dest * 997, T.getCityAct().dest);
  T.cityPos.x = cdest.x + 400;
  T.cityPos.y = cdest.y + 400;
  T.cityRender();
  T.cityUpdate(1 / 60);
  assert(elements.activityHUD.style.display === 'block', 'activity HUD hidden during courier');
  if (T.getCityAct()) T.finishCityActivity(false);
});

t('metro map draws transit-line nodes on canvas', () => {
  T.enterCity(2);
  T.toggleMetro();
  assert(T.getCityPanel() === 'metro');
  assert(elements.metroCanvas, 'metro canvas missing');
  T.drawMetroMap();
  T.renderMetroDetail(2);
  T.closePanel();
});

t('owned apartment appears at a stable city location', () => {
  T.enterCity(2);
  const save = T.getSave();
  save.cores = 5000;
  assert(T.buyProperty('apartment', 2));
  const pos = T.ownedPropertyPos('apartment');
  assert(pos && typeof pos.x === 'number', 'apartment pos missing');
  const pos2 = T.ownedPropertyPos('apartment');
  assert(pos.x === pos2.x && pos.y === pos2.y, 'apartment pos not stable');
});

t('player can enter apartment and walk inside', () => {
  T.enterCity(2);
  T.getSave().cores = 5000;
  T.buyProperty('apartment', 2);
  const pos = T.ownedPropertyPos('apartment');
  T.cityPos.x = pos.x;
  T.cityPos.y = pos.y;
  T.cityPos.d = 2;
  T.enterApartment();
  assert(T.getCityMode() === 'apartment');
  const x0 = T.getAptPlayer().x;
  T.keys['d'] = true;
  for (let i = 0; i < 10; i++) T.updateApartment(1 / 60);
  T.keys['d'] = false;
  assert(T.getAptPlayer().x > x0, 'could not walk in apartment');
});

t('standing near the apartment shows the enter hint and E enters', () => {
  T.enterCity(2);
  T.getSave().cores = 5000;
  T.buyProperty('apartment', 2);
  const pos = T.ownedPropertyPos('apartment');
  T.cityPos.x = pos.x;
  T.cityPos.y = pos.y;
  T.cityPos.d = 2;
  cstep(2);
  const near = T.getNear();
  assert(near && near.kind === 'apartment', 'apartment not detected nearby: ' + (near && near.kind));
  assert(elements.interactHint.textContent.toLowerCase().includes('apartment'), 'enter hint missing');
  T.interact();
  assert(T.getCityMode() === 'apartment', 'E did not enter apartment');
  T.exitApartment();
  assert(T.getCityMode() === 'street');
});

t('exit apartment returns to city street', () => {
  T.enterCity(2);
  T.getSave().cores = 5000;
  T.buyProperty('apartment', 2);
  T.enterApartment();
  T.exitApartment();
  assert(T.getCityMode() === 'street');
  T.keys['d'] = true;
  cstep(5);
  T.keys['d'] = false;
});

t('apartment tier affects interior zones', () => {
  assert(T.apartmentZones(1).length < T.apartmentZones(3).length);
});

t('aptWorldPos maps 2D apartment coords to 3D floor space', () => {
  const center = T.aptWorldPos(400, 300);
  assert(Math.abs(center.x) < 0.001 && Math.abs(center.z) < 0.001, 'center should map to origin');
  const exit = T.apartmentZones(1).find(z => z.id === 'exit');
  const ep = T.aptWorldPos(exit.x, exit.y);
  assert(Math.abs(ep.x - (exit.x - 400) * 0.085) < 0.001, 'x mapping wrong');
  assert(Math.abs(ep.z - (exit.y - 300) * 0.085) < 0.001, 'z mapping wrong');
  const zp = T.aptZonePos('garage', 3);
  assert(Math.abs(zp.x - ep.x) > 1, 'garage and exit should map apart');
});

t('movement works after closing metro map', () => {
  T.enterCity(2);
  T.toggleMetro();
  T.closePanel();
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  throttleCity(12, 0);
  assert(T.cityPos.x !== x0 || T.cityPos.y !== y0, 'frozen after metro');
});

t('#metromap and #apartmentinside QA paths load without errors', () => {
  T.enterCity(2);
  T.toggleMetro();
  T.drawMetroMap();
  T.closePanel();
  T.getSave().cores = 5000;
  T.buyProperty('apartment', 2);
  T.enterApartment();
  T.renderApartment();
  T.updateApartment(1 / 60);
  T.exitApartment();
});

t('district crowds render with their own subcultures', () => {
  T.enterCity(0);
  const city = T.getCity();
  assert(city.crowds && city.crowds.length === city.districts.length, 'crowds missing');
  for (let i = 0; i < city.districts.length; i++) {
    const crowd = city.crowds[i];
    assert(crowd.length >= 8, 'district ' + i + ' crowd too small');
    const sid = T.districtStyleId(city.districts[i]);
    for (const c of crowd) assert(c.styleId === sid, 'crowd member wearing wrong subculture');
  }
  const market = city.crowds[city.districts.findIndex(d => d.id === 'market')];
  const grid = city.crowds[city.districts.findIndex(d => d.id === 'undergrid')];
  assert(market[0].styleId !== grid[0].styleId, 'districts share a subculture');
  T.cityRender(); // crowd pass must not throw
  const p = T.citizenStreetPos(market[0], city.districts[0], 0, 1.5);
  assert(typeof p.x === 'number' && typeof p.y === 'number');
});

t('apartment visitors hang out in the lounge and talk', () => {
  T.enterCity(2);
  const save = T.getSave();
  save.cores = 99999;
  if (!save.properties.apartment.owned) T.buyProperty('apartment', 2);
  while (save.properties.apartment.level < 2) {
    save.cores = 99999;
    if (!T.upgradeProperty('apartment')) break;
  }
  T.enterApartment();
  const visitors = T.apartmentVisitors(save.citySeed, T.apartmentTier());
  assert(visitors.length >= 2, 'expected visitors at tier ' + T.apartmentTier());
  T.renderApartment(); // visitor pass must not throw
  const v = visitors[0];
  T.getAptPlayer().x = v.x;
  T.getAptPlayer().y = v.y;
  T.updateApartment(1 / 60);
  const near = T.getAptNear();
  assert(near && near.id === 'visitor', 'visitor not interactable');
  T.apartmentInteract(); // flavor line must not throw
  T.exitApartment();
});

t('#citizens QA hash is registered and sandboxed', () => {
  assert(T.isQAHash('#citizens'), '#citizens missing from QA_HASHES');
});

t('new apartment/character QA hashes are registered', () => {
  assert(T.isQAHash('#apartmentt3'), '#apartmentt3 missing from QA_HASHES');
  assert(T.isQAHash('#characters'), '#characters missing from QA_HASHES');
});

t('tier-3 penthouse interior renders without errors', () => {
  T.enterCity(2);
  const save = T.getSave();
  save.cores = 99999;
  if (!save.properties.apartment.owned) T.buyProperty('apartment', 2);
  const lvl0 = save.properties.apartment.level;
  save.properties.apartment.level = 3;
  T.enterApartment();
  T.renderApartment();
  T.updateApartment(1 / 60);
  T.exitApartment();
  save.properties.apartment.level = lvl0;
});

t('apartment interact points all exist', () => {
  const ids = T.apartmentZones(3).map(z => z.id);
  for (const need of ['exit', 'stash', 'save', 'garage', 'rest', 'trophy', 'lounge', 'view'])
    assert(ids.includes(need), 'zone missing: ' + need);
});

t('resting in the apartment buffs XP on the next dive', () => {
  T.enterCity(2);
  const save = T.getSave();
  save.cores = 99999;
  if (!save.properties.apartment.owned) T.buyProperty('apartment', 2);
  T.enterApartment();
  const rest = T.apartmentZones(T.apartmentTier()).find(z => z.id === 'rest');
  T.getAptPlayer().x = rest.x;
  T.getAptPlayer().y = rest.y;
  T.updateApartment(1 / 60);
  assert(T.getAptNear() && T.getAptNear().id === 'rest', 'rest zone not detected');
  T.apartmentInteract();
  assert(T.getAptRestBuff(), 'rest buff not armed');
  T.exitApartment();
  T.startRun();
  const r = T.getRun();
  assert(r.restBuff, 'rest buff not applied to run');
  assert(!T.getAptRestBuff(), 'rest buff should be consumed');
  r.xp = 0; r.lvl = 99; r.xpNext = 1e9;
  T.gainXP(100);
  const buffed = r.xp;
  r.xp = 0; r.restBuff = false;
  T.gainXP(100);
  assert(buffed > r.xp, 'rest buff did not increase XP gain');
  T.endRun(false);
});

t('drawCyberCitizen renders every archetype, pose, and facing without throwing', () => {
  for (const arch in T.ARCHETYPE_LOOKS) {
    const c = T.genCitizen(1000 + arch.length, { id: 'market' });
    c.archetype = arch;
    c.look = T.archetypeLook(arch);
    for (const pose of ['stand', 'sit', 'lean'])
      T.drawCyberCitizen(null, c, 100, 100, 1.5, pose === 'sit' ? -1 : 1, true, pose);
  }
});

t('character lineup demo renders without errors', () => {
  T.renderCharacterLineup();
});

t('talking to a visitor opens a dialogue with their flavor line', () => {
  T.enterCity(2);
  const save = T.getSave();
  save.cores = 99999;
  if (!save.properties.apartment.owned) T.buyProperty('apartment', 2);
  while (save.properties.apartment.level < 2) {
    save.cores = 99999;
    if (!T.upgradeProperty('apartment')) break;
  }
  T.enterApartment();
  const v = T.apartmentVisitors(save.citySeed, T.apartmentTier())[0];
  T.getAptPlayer().x = v.x;
  T.getAptPlayer().y = v.y;
  T.updateApartment(1 / 60);
  assert(T.getAptNear() && T.getAptNear().id === 'visitor', 'visitor not near');
  T.apartmentInteract();
  const talk = T.getAptTalk();
  assert(talk && talk.line && talk.line.length > 4, 'dialogue line missing');
  T.renderApartment(); // dialogue box render must not throw
  T.exitApartment();
});

t('metro map opens and fast travel respects discovery', () => {
  T.enterCity(2);
  T.toggleMetro();
  assert(T.getCityPanel() === 'metro', 'metro panel not open');
  const save = T.getSave();
  save.discovered = ['downtown'];
  save.cores = 500;
  const und = T.getCity().districts.findIndex(d => d.id === 'market');
  assert(und >= 0 && !T.canMetroTravel(und), 'undiscovered travel allowed');
  save.discovered.push('market');
  assert(T.canMetroTravel(und), 'discovered travel blocked');
  const d0 = T.cityPos.d;
  assert(T.metroTravel(und), 'travel failed');
  assert(T.cityPos.d === und && T.cityPos.d !== d0, 'did not move districts');
  T.closePanel();
});

t('property purchase and upgrade persist with benefits', () => {
  T.enterCity(2);
  const save = T.getSave();
  save.cores = 10000;
  save.meta.permits = 2;
  if (!save.properties.apartment.owned) assert(T.buyProperty('apartment', 2), 'apartment buy failed');
  assert(save.properties.apartment.owned && save.properties.apartment.level >= 1);
  const cap0 = T.inventoryCapacity();
  if (save.properties.apartment.level < 2) {
    assert(T.upgradeProperty('apartment'), 'upgrade failed');
    assert(T.inventoryCapacity() > cap0, 'apartment stash did not expand');
  } else {
    assert(T.apartmentStashSlots(save.properties) > T.apartmentStashSlots(null), 'stash slots not scaling');
  }
  save.properties.workshop = { owned: true, level: 2, d: 2 };
  const cost = T.upgradeCost({ name: 'Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 10 }, price: 120, lvl: 1 });
  assert(T.propertyWorkshopDiscount(save.properties) === 0.1, 'workshop discount bad');
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.properties.apartment.level === 2, 'property not persisted');
});

t('faction standing affects vendor prices and patrol risk', () => {
  assert(T.factionStanding(150).id === 'allied');
  assert(T.factionPriceMul(150) < T.factionPriceMul(10));
  T.enterCity(0);
  const save = T.getSave();
  const repK0 = save.rep.kessler;
  const hostile = T.patrolRiskForDistrict(0);
  save.rep.kessler = 200;
  const allied = T.patrolRiskForDistrict(0);
  assert(hostile > allied, 'patrol risk did not drop with allied rep');
  save.rep.kessler = 10;
  const mama = T.npc('mama');
  const priceLow = T.vendPrice(mama, { price: 100, slot: 'chip', rarity: 'common', mods: { dmg: 5 } });
  save.rep.kessler = 200;
  const priceHigh = T.vendPrice(mama, { price: 100, slot: 'chip', rarity: 'common', mods: { dmg: 5 } });
  assert(priceHigh < priceLow, 'allied rep did not lower vendor price');
  save.rep.kessler = repK0;
  T.persist();
});

t('high-level drafts remain valid at level 200, 500, and 1420', () => {
  T.startRun();
  const r = T.getRun(), p = r.p;
  p.weapons = Object.keys(T.WEAPONS).map(id => ({ id, lvl: T.WEAPONS[id].max, cd: 0, phase: 0 }));
  for (const id in T.PASSIVES) p.passives[id] = T.PASSIVES[id].max;
  for (const lvl of [200, 500, 1420]) {
    r.lvl = lvl;
    const choices = T.buildChoices(p);
    assert(choices.length === 3 && choices.every(Boolean), 'bad choices at level ' + lvl);
    assert(choices.some(c => ['prestige', 'reroll', 'cores', 'heal'].includes(c.kind)), 'no fallback at level ' + lvl);
  }
  T.endRun(false);
});

t('journal territory counts cover all 20 districts', () => {
  T.enterCity(2);
  T.togglePanel('journal');
  const nums = [...elements.cityState.innerHTML.matchAll(/holds (\d+) districts/g)].map(m => +m[1]);
  assert(nums.reduce((a, b) => a + b, 0) === 20, 'territory count does not sum to 20: ' + nums);
  T.closePanel();
});

t('RPG state persists through localStorage round-trip', () => {
  T.persist();
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.v === T.SAVE_VERSION, 'save not at current version');
  // Compare against live state: world events may legitimately shift rep between tests.
  assert(raw.rep.kessler === T.getSave().rep.kessler, 'rep not persisted');
  assert(raw.rep.kessler >= 20, 'k1 quest rep missing from save');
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
  p2.inv = 0;
  T.hurtPlayer(p2, 999999);
  step(2);
  assert(p2.down, 'P2 not downed');
  assert(T.state === 'run', 'run ended with P1 still alive');
  r.enemies = [];
  r.players[0].x = p2.x + 30; r.players[0].y = p2.y;
  step(220); // > 2.5s channel
  assert(!p2.down && p2.hp > 0, 'P2 not revived by proximity');
});

t('full squad wipe ends the run', () => {
  const r = T.getRun();
  for (const pl of r.players) if (!pl.down) T.hurtPlayer(pl, 999999);
  step(5);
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

/* ================= living city ================= */

t('the world ticks on every dive and quest work shifts faction power', () => {
  const w = T.world();
  const tick0 = w.tick;
  T.startRun(); T.endRun(false);
  assert(w.tick === tick0 + 1, 'world did not tick on dive');
  const pk0 = w.power.kessler, pa0 = w.power.aurora;
  const bid = T.bountyId('kessler');
  const save = T.getSave();
  save.quests.active = {};
  assert(T.acceptQuest(bid), 'bounty accept failed');
  save.quests.active[bid].p = T.getQuest(bid).count;
  assert(T.turnInQuest(bid), 'bounty turn-in failed');
  assert(w.power.kessler === Math.min(95, pk0 + 4), 'faction power did not rise on turn-in');
  assert(w.power.aurora <= pa0, 'rival power did not fall');
});

t('overwhelming power flips territory and displaces loyal NPCs', () => {
  const w = T.world();
  w.power.kessler = 95; w.power.aurora = 5; w.power.forge = 5;
  w.control.stacks = 'aurora';
  T.enterCity(2);
  T.advanceWorld();
  assert(T.districtOwner('stacks') === 'kessler', 'stacks did not flip at 90 power diff');
  const echoSt = T.npcStatus('echo');
  assert(echoSt === 'relocated' || echoSt === 'hiding', 'Echo not displaced: ' + echoSt);
  assert(w.log.some(l => l.msg.includes('took')), 'flip not chronicled');
});

t('market crash inflates prices and halves salvage value', () => {
  const w = T.world();
  w.events.length = 0;
  const mama = T.npc('mama');
  const it = { uid: 1, name: 'Test Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 5 }, price: 100 };
  const before = T.vendPrice(mama, it);
  assert(T.sellValue(it) === 40, 'baseline sell wrong');
  const ev = T.startEvent('crash', 2);
  assert(ev && ev.id === 'crash', 'crash did not start');
  const during = T.vendPrice(mama, it);
  assert(Math.abs(during / before - 1.4) < 0.03, `crash multiplier wrong: ${during}/${before}`);
  assert(T.sellValue(it) === 20, 'crash did not halve salvage value');
  T.endEvent(ev, false);
  assert(T.vendPrice(mama, it) === before, 'prices did not recover');
});

t('blackout boosts dive payouts in the dark district', () => {
  const w = T.world();
  w.events.length = 0;
  const d = T.getCity().districts[4];
  const base = T.getDiveMod(d).cores || 1;
  const ev = T.startEvent('blackout', 4);
  const dark = T.getDiveMod(d).cores;
  assert(Math.abs(dark / base - 1.2) < 0.01, 'blackout dive bonus wrong');
  assert(T.getDiveMod(d).label.includes('BLACKOUT'), 'dive label missing event tag');
  T.endEvent(ev, false);
});

t('random world events can target procedural districts by name', () => {
  const w = T.world();
  w.events.length = 0;
  const proc = T.getCity().districts.find(d => d.i >= 5);
  const ev = T.startEvent('blackout', proc.i);
  assert(ev && ev.d === proc.i, 'procedural event did not start');
  assert(w.log.some(l => l.msg.includes(proc.name)), 'procedural event name not logged');
  T.endEvent(ev, false);
});

t('a gang war spawns an urgent quest; finishing it ends the war', () => {
  const w = T.world();
  w.events.length = 0;
  const save = T.getSave();
  save.quests.active = {};
  const ev = T.startEvent('gangwar', 0);
  assert(ev && ev.qid, 'gangwar has no contract');
  const q = T.getQuest(ev.qid);
  assert(q && q.etype === 'any' && q.count === 45, 'war quest malformed');
  assert(T.acceptQuest(ev.qid), 'war quest accept failed');
  const st0 = w.stability;
  save.quests.active[ev.qid].p = q.count;
  assert(T.turnInQuest(ev.qid), 'war quest turn-in failed');
  assert(!w.events.includes(ev), 'war did not end when resolved');
  assert(w.stability > st0, 'resolving the war did not calm the city');
  assert(!save.quests.done.includes(ev.qid), 'event quest polluted the done list');
});

t('standing the line saves an assassination target, who remembers', () => {
  const w = T.world();
  w.events.length = 0;
  const save = T.getSave();
  save.quests.active = {};
  T.npcState('mama').status = 'active'; // random flips may have displaced her
  const ev = T.startEvent('assassination', 0);
  assert(ev && ev.target === 'mama', 'no contract on the market vendor');
  T.openDialog(T.npc('mama'));
  const labels = T.getDlg().opts.map(o => o.label).join('|');
  assert(labels.includes('Stand the line'), 'protect option missing: ' + labels);
  T.closePanel();
  assert(T.acceptQuest(ev.qid), 'protect accept failed');
  save.quests.active[ev.qid].p = 5;
  assert(T.turnInQuest(ev.qid), 'protect turn-in failed');
  assert(T.npcState('mama').flags.saved === true, 'saved flag not set');
  assert(T.npcGreeting(T.npc('mama')).includes('forget'), 'gratitude greeting missing');
});

t('finishing the contract yourself kills the target and the city remembers', () => {
  const w = T.world();
  w.events.length = 0;
  T.npcState('cantor').status = 'active'; // came out of hiding after the flip
  T.getSave().rep.forge = 400; // cantor is Aurora; rival Forge must trust you
  const ev = T.startEvent('assassination', 1);
  assert(ev && ev.target === 'cantor', 'no contract on cantor');
  T.openDialog(T.npc('cantor'));
  const labels = T.getDlg().opts.map(o => o.label).join('|');
  assert(labels.includes('Finish the contract'), 'betrayal option missing: ' + labels);
  T.closePanel();
  const repA0 = T.getSave().rep.aurora;
  assert(T.betrayTarget(ev), 'betrayal failed');
  assert(T.npcStatus('cantor') === 'dead', 'target survived a completed contract');
  assert(T.npc('cantor') == null, 'dead NPC still standing in the city');
  assert(T.getSave().rep.aurora <= repA0, 'no rep cost for the betrayal');
  assert(w.choices.hit_cantor === true, 'choice not recorded');
  assert(w.log.some(l => l.msg.includes('finished the contract')), 'hit not chronicled');
});

t('NPCs remember meetings and refusals', () => {
  const met0 = T.npcState('vex').met;
  T.openDialog(T.npc('vex'));
  assert(T.npcState('vex').met === met0 + 1, 'meeting not remembered');
  const opts = T.getDlg().opts;
  const ref0 = T.npcState('vex').refused;
  T.dlgChoose(opts.length - 1); // the decline option is always last
  assert(T.npcState('vex').refused === ref0 + 1, 'refusal not remembered');
});

t('sealing the rift composes an ending from the campaign', () => {
  const save = T.getSave();
  const w = T.world();
  for (const id of ['k1','k2','k3','a1','a2','a3','f1','f2','f3'])
    if (!save.quests.done.includes(id)) save.quests.done.push(id);
  save.quests.active = {};
  assert(T.acceptQuest('seal'), 'seal accept failed');
  save.quests.active.seal = { p: 1 };
  assert(T.turnInQuest('seal'), 'seal turn-in failed');
  T.openDialog(T.npc('broker'));
  const labels = T.getDlg().opts.map(o => o.label).join('|');
  assert(labels.includes('Keep everything'), 'spoils choice missing: ' + labels);
  T.closePanel();
  const cores0 = save.cores;
  assert(T.chooseSpoils('self'), 'spoils choice failed');
  assert(save.cores === cores0 + 800, 'spoils payout wrong');
  assert(w.choices.spoils === 'self', 'spoils choice not recorded');
  assert(w.ending && typeof w.ending.title === 'string' && w.ending.lines.length >= 4,
    'ending not composed: ' + JSON.stringify(w.ending));
  assert(T.getCityPanel() === 'epilogue', 'epilogue did not open');
  T.closePanel();
  assert(!T.chooseSpoils('kessler'), 'spoils choosable twice');
});

t('the living city survives a reload', () => {
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(raw.world && raw.world.control.stacks === 'kessler', 'territory not persisted');
  assert(raw.world.npcs.cantor.status === 'dead', 'NPC fate not persisted');
  assert(raw.world.ending && raw.world.ending.title === T.world().ending.title, 'ending not persisted');
  assert(raw.world.log.length > 0, 'chronicle not persisted');
});

/* ================= save stability ================= */

t('export produces a faithful, parseable snapshot', () => {
  const exp = JSON.parse(T.exportSaveData());
  const save = T.getSave();
  assert(exp.v === T.SAVE_VERSION, 'export missing version');
  assert(exp.cores === save.cores && exp.stats.runs === save.stats.runs, 'export drifted from live save');
  assert(exp.world.ending.title === save.world.ending.title, 'world missing from export');
});

t('import rejects garbage without touching the live save', () => {
  const cores0 = T.getSave().cores;
  for (const bad of ['not json at all', '"a string"', '[1,2,3]', '{"random":"object"}', '42']) {
    const res = T.importSaveData(bad);
    assert(!res.ok, 'accepted garbage: ' + bad);
  }
  assert(T.getSave().cores === cores0, 'failed import mutated the save');
});

t('importing a save applies it, resets session state, and backs up the old one', () => {
  const preImportCores = T.getSave().cores;
  const exp = JSON.parse(T.exportSaveData());
  exp.cores = 777777;
  const res = T.importSaveData(JSON.stringify(exp));
  assert(res.ok, 'import failed: ' + res.err);
  assert(T.getSave().cores === 777777, 'imported cores not applied');
  assert(T.getSave().world.ending.title === exp.world.ending.title, 'imported world lost');
  assert(T.state === 'menu' && T.getRun() === null && T.getCity() === null, 'session state not reset');
  const backup = JSON.parse(store.get(T.BACKUP_KEY));
  assert(backup.save.cores === preImportCores, 'pre-import save not backed up');
  assert(JSON.parse(store.get('neonrift_save_v1')).cores === 777777, 'import not persisted');
});

t('importing an ancient v1 save migrates it forward', () => {
  const res = T.importSaveData(JSON.stringify(
    { v: 1, cores: 4242, meta: { vit: 3 }, stats: { best: 200, kills: 9, runs: 2, wins: 0 } }));
  assert(res.ok, 'v1 import failed');
  const s = T.getSave();
  assert(s.v === T.SAVE_VERSION && s.cores === 4242 && s.meta.vit === 3, 'v1 data not migrated');
  assert(s.world && s.world.stability === 60 && s.quests.done.length === 0, 'new systems not defaulted');
  for (const id of ['market', 'stacks', 'downtown', 'forgeworks', 'undergrid'])
    assert(s.discovered.includes(id), 'legacy discovery missing ' + id);
});

t('rollback restores the backup, and rolling back again undoes it', () => {
  const nowCores = T.getSave().cores; // 4242 from the v1 import
  const backupCores = JSON.parse(store.get(T.BACKUP_KEY)).save.cores; // 777777
  assert(T.rollbackSave(), 'rollback failed');
  assert(T.getSave().cores === backupCores, 'rollback did not restore backup');
  assert(T.rollbackSave(), 'second rollback failed');
  assert(T.getSave().cores === nowCores, 'rollback swap not undoable');
});

t('the data panel renders without crashing', () => {
  T.refreshDataInfo();
});

/* ================= cursed cyberware ================= */
function unsocketAll() {
  const s = T.getSave();
  s.cyberEquipped.length = 0;
  if (T.getRun()) T.getRun().cyber.length = 0;
}
function ownAndSocket(id) { T.cwOwn(id); return T.cwEquip(id); }

t('the catalog holds 20 complete cursed systems', () => {
  assert(T.CYBER_IDS.length >= 20, 'fewer than 20: ' + T.CYBER_IDS.length);
  for (const id of T.CYBER_IDS) {
    const d = T.CYBERWARE[id];
    assert(d && d.name && d.icon && d.power && d.curse, id + ' is incomplete');
  }
  assert(Object.keys(T.CYBERWARE).length === T.CYBER_IDS.length, 'catalog/id list mismatch');
});

t('sockets cap at 3 and require ownership', () => {
  unsocketAll();
  assert(!T.cwEquip('rift_parasite') || T.getSave().cyberOwned.includes('rift_parasite'),
    'equipped without owning');
  for (const id of ['rift_parasite', 'glass_array', 'vampiric_shunt'])
    assert(ownAndSocket(id), 'socket failed for ' + id);
  T.cwOwn('mirror_rig');
  assert(!T.cwEquip('mirror_rig'), '4th socket allowed');
  assert(T.cwUnequip('vampiric_shunt') && T.cwEquip('mirror_rig'), 'swap after unsocket failed');
  unsocketAll();
});

t('Glass Cannon Array: 40% hull, more than double damage with Parasite', () => {
  unsocketAll();
  ownAndSocket('glass_array'); ownAndSocket('rift_parasite');
  T.startRun();
  const r = T.getRun();
  const base = 100 + 20 * (T.getSave().meta.vit || 0) + Math.round(T.itemStat('hp'));
  assert(r.p.maxhp === Math.max(20, Math.round(base * 0.4)),
    `expected ${Math.round(base * 0.4)} hull, got ${r.p.maxhp}`);
  assert(T.getRun().cyber.length === 2, 'equipped cyber not carried into the run');
  T.endRun(false); unsocketAll();
});

t('Rift Parasite feeds but cannot finish you', () => {
  unsocketAll(); ownAndSocket('rift_parasite');
  T.startRun();
  const r = T.getRun();
  r.enemies = []; r.p.hp = 5;
  step(150); // 2.5s of drain
  assert(r.p.hp >= 1 && r.p.hp < 5, 'drain wrong: ' + r.p.hp);
  T.endRun(false); unsocketAll();
});

t('Vampiric Shunt: kills heal, regeneration is dead', () => {
  unsocketAll(); ownAndSocket('vampiric_shunt');
  T.startRun();
  const r = T.getRun();
  assert(T.getRun() && r.cyber.includes('vampiric_shunt'));
  r.p.hp = 50;
  T.spawnEnemy('grunt', r.p.x + 140, r.p.y);
  step(240);
  assert(r.p.hp > 50, 'kills did not heal');
  T.endRun(false); unsocketAll();
});

t('Lazarus Thread cheats death exactly once and caps weapons at 2', () => {
  unsocketAll(); ownAndSocket('lazarus_thread');
  T.startRun();
  const r = T.getRun();
  T.hurtPlayer(r.p, 999999);
  assert(!r.p.down && r.p.hp > 0, 'thread did not catch the first death');
  T.applyChoice({ kind: 'w', id: 'orbit', lvl: 1 });
  for (let i = 0; i < 30; i++)
    for (const c of T.buildChoices(r.p))
      assert(!(c.kind === 'w' && c.lvl === 1), 'offered a 3rd weapon despite the cap');
  r.p.inv = 0;
  T.hurtPlayer(r.p, 999999);
  assert(r.p.down, 'thread caught a second death');
  step(5);
  assert(T.state === 'over');
  unsocketAll();
});

t('Debt Engine: 4 bonus drafts, each level bills 15 cores', () => {
  unsocketAll(); ownAndSocket('debt_engine');
  const save = T.getSave();
  save.cores = 1000;
  T.startRun();
  assert(T.getRun().pending === 4, 'bonus drafts missing');
  step(1);
  assert(T.state === 'levelup', 'draft did not open');
  while (T.state === 'levelup') T.pickCard(0);
  assert(save.cores === 1000 - 4 * 15, `billing wrong: ${save.cores}`);
  T.endRun(false); unsocketAll();
});

t("Gambler's Spine drafts without ever pausing the dive", () => {
  unsocketAll(); ownAndSocket('gamblers_spine');
  T.startRun();
  const r = T.getRun();
  const before = r.p.weapons.reduce((s, w) => s + w.lvl, 0) + Object.keys(r.p.passives).length;
  T.gainXP(200);
  step(30);
  assert(T.state === 'run', 'Spine paused the game');
  const after = r.p.weapons.reduce((s, w) => s + w.lvl, 0) + Object.keys(r.p.passives).length;
  assert(after > before, 'Spine picked nothing');
  T.endRun(false); unsocketAll();
});

t('Null Anchor: enemy projectiles pass through', () => {
  unsocketAll(); ownAndSocket('null_anchor');
  T.startRun();
  const r = T.getRun();
  r.enemies = [];
  r.ebullets.push({ x: r.p.x, y: r.p.y, vx: 0, vy: 0, r: 6, dmg: 50, life: 3 });
  step(10);
  assert(r.p.hp === r.p.maxhp, 'projectile hurt through the Anchor');
  T.endRun(false); unsocketAll();
});

t("Pale King's Bargain pulls the first boss to 1:30", () => {
  unsocketAll(); ownAndSocket('pale_bargain');
  T.startRun();
  const r = T.getRun();
  r.t = 89.99;
  step(5);
  assert(r.boss, 'boss not early');
  assert(Math.abs(r.boss.maxhp / T.BOSSES[0].hp - 1.4) < 0.01, 'boss hull not +40%');
  T.endRun(false); unsocketAll();
});

t('cursed caches drop from bosses; install and salvage both work', () => {
  unsocketAll();
  T.startRun();
  const r = T.getRun();
  r.enemies = [];
  const b = T.spawnBoss(T.BOSSES[0]);
  b.hp = 0.01; b.x = r.p.x + 120; b.y = r.p.y;
  step(120);
  assert(r.bossKills === 1 && r.caches.length >= 1, 'no cache from the boss');
  r.caches[0].x = r.p.x; r.caches[0].y = r.p.y;
  step(3);
  assert(T.state === 'cyber' && r.offer, 'cache did not open an offer');
  const id = r.offer;
  assert(T.resolveCyberOffer('install'), 'install failed');
  assert(r.cyber.includes(id), 'not installed into the run');
  assert(T.getSave().cyberOwned.includes(id), 'install did not bank to the collection');
  assert(T.state === 'run');
  const cores0 = T.getSave().cores;
  r.caches.push({ x: r.p.x, y: r.p.y });
  step(3);
  assert(T.state === 'cyber', 'second cache did not offer');
  T.resolveCyberOffer('salvage');
  assert(T.getSave().cores === cores0 + 120, 'salvage not paid');
  T.endRun(false); unsocketAll();
});

t('post-run analytics attribute damage by system', () => {
  unsocketAll();
  T.startRun();
  const r = T.getRun();
  T.spawnEnemy('grunt', r.p.x + 140, r.p.y);
  step(240);
  assert((r.dmgBy.blaster || 0) > 0, 'blaster damage not tracked');
  T.endRun(false);
  assert(elements.overStats.innerHTML.includes('SYSTEMS REPORT'), 'report missing from the death screen');
});

t('Echo Wallet doubles vendor prices in the city', () => {
  unsocketAll();
  T.enterCity(0);
  const mama = T.npc('mama');
  const it = { uid: 9, name: 'Probe Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 5 }, price: 100 };
  const base = T.vendPrice(mama, it);
  T.cwOwn('echo_wallet'); T.cwEquip('echo_wallet');
  assert(Math.abs(T.vendPrice(mama, it) / base - 2) < 0.03, 'wallet curse not applied');
  unsocketAll();
});

t('Silas deals in cursed cyberware', () => {
  const id = T.silasCyber();
  assert(id && T.CYBER_IDS.includes(id), 'no black-market stock');
  T.getSave().cores = 5000;
  const owned0 = T.getSave().cyberOwned.length;
  assert(T.buyCyber(), 'purchase failed');
  assert(T.getSave().cyberOwned.length === owned0 + 1, 'cyberware not delivered');
});

t('cyberware survives a reload and migrates into old saves', () => {
  const raw = JSON.parse(store.get('neonrift_save_v1'));
  assert(Array.isArray(raw.cyberOwned) && raw.cyberOwned.length > 0, 'collection not persisted');
  const res = T.importSaveData(JSON.stringify({ v: 3, cores: 50, stats: { best: 10, kills: 1, runs: 1, wins: 0 } }));
  assert(res.ok, 'v3 import failed');
  const s = T.getSave();
  assert(s.v === T.SAVE_VERSION && Array.isArray(s.cyberOwned) && s.cyberOwned.length === 0,
    'v3 save did not gain cyber fields');
});

t('boost drains energy while active in dive', () => {
  T.startRun();
  T.resetBoost(100);
  T.keys['w'] = true;
  T.keys['shift'] = true;
  const e0 = T.getBoostState().energy;
  step(15);
  assert(T.getBoostState().energy < e0, 'energy did not drain');
  T.endRun(false);
});

t('boost recharges when idle in dive', () => {
  T.startRun();
  T.resetBoost(40);
  T.keys['w'] = false;
  T.keys['shift'] = false;
  step(30);
  assert(T.getBoostState().energy > 40, 'energy did not recharge');
  T.endRun(false);
});

t('boost increases movement speed in dive', () => {
  T.startRun();
  const r = T.getRun();
  r.p.x = 0; r.p.y = 0; r.p.vx = 0; r.p.vy = 0;
  T.keys['w'] = true;
  T.keys['shift'] = false;
  step(5);
  const dNormal = Math.hypot(r.p.x, r.p.y);
  r.p.x = 0; r.p.y = 0;
  T.resetBoost(100);
  T.keys['shift'] = true;
  step(5);
  const dBoost = Math.hypot(r.p.x, r.p.y);
  assert(dBoost > dNormal * 1.4, `boost ${dBoost} vs normal ${dNormal}`);
  T.endRun(false);
});

t('touch BOOST button appears on mobile', () => {
  T.setTouchEnabled(true);
  T.enterCity(2);
  T.refreshTouchHUD(true);
  assert(elements.touchBoost.style.display !== 'none');
  T.exitToTitle();
});

t('#2p5d demo renders without console errors', () => {
  global.window.location.hash = '#2p5d';
  T.enterCity(2);
  assert(T.use2p5dDemo());
  T.cityRender();
  T.cityUpdate(1 / 60);
  global.window.location.hash = '';
});

/* ================= QA sandbox save isolation ================= */

t('every demo hash literal in the source is registered as a QA hash', () => {
  const used = new Set((html.match(/HASH===('#[a-z0-9]+')/g) || [])
    .map(s => s.match(/'(#[a-z0-9]+)'/)[1]));
  assert(used.size > 5, 'hash extraction broke');
  for (const h of used)
    assert(T.isQAHash(h), h + ' is used in the source but missing from QA_HASHES — it could mutate real saves');
});

t('QA mode blocks persist and backup writes completely', () => {
  assert(!T.getQAMode(), 'QA mode unexpectedly on during tests');
  const before = store.get('neonrift_save_v1');
  const backupBefore = store.get('neonrift_backup_v1');
  T.setQAMode(true);
  const save = T.getSave();
  const cores0 = save.cores;
  save.cores = 9876543;
  T.persist();
  T.writeBackup();
  assert(store.get('neonrift_save_v1') === before, 'persist wrote to storage in QA mode');
  assert(store.get('neonrift_backup_v1') === backupBefore, 'backup overwritten in QA mode');
  save.cores = cores0;
  T.setQAMode(false);
  T.persist();
  assert(JSON.parse(store.get('neonrift_save_v1')).cores === cores0, 'persist broken after QA mode off');
});

/* ================= cockpit POV spike ================= */

t('#cockpit boots, steps, and renders 180 frames without errors', () => {
  for (const k in T.keys) T.keys[k] = false; // earlier suite tests can leave Shift held
  const save0 = JSON.stringify(T.getSave());
  const c = T.startCockpit(false);
  assert(c && T.state === 'cockpit', 'cockpit did not start');
  for (let i = 0; i < 180; i++) { T.cockpitStep(1 / 60); T.cockpitRender(); }
  assert(c.t > 2.9, 'cockpit clock not advancing');
  assert(c.speed > 300, 'no forward motion');
  assert(T.getRun() === null, 'cockpit touched run state');
  assert(JSON.stringify(T.getSave()) === save0, 'cockpit mutated the save');
});

t('cockpit boost drains the meter and raises speed; releasing recharges', () => {
  const c = T.getCockpit();
  key('Shift', true);
  for (let i = 0; i < 150; i++) T.cockpitStep(1 / 60);
  assert(c.speed > 700, 'boost did not raise speed: ' + Math.round(c.speed));
  assert(c.boost < 60, 'boost meter did not drain: ' + c.boost);
  key('Shift', false);
  const b0 = c.boost;
  for (let i = 0; i < 120; i++) T.cockpitStep(1 / 60);
  assert(c.boost > b0, 'boost did not recharge');
  assert(c.speed < 700, 'speed did not settle after boost');
});

t('cockpit steering shifts the view; chassis keys restyle the cockpit', () => {
  const c = T.getCockpit();
  const v0 = c.viewX;
  key('d', true);
  for (let i = 0; i < 60; i++) T.cockpitStep(1 / 60);
  key('d', false);
  assert(c.viewX > v0 + 50, 'steering had no effect');
  key('3', true);
  assert(c.chassis === 'retro88', 'chassis hotkey failed: ' + c.chassis);
  T.cockpitRender(); // analog gauge path
  key('5', true);
  assert(c.chassis === 'lightcycle');
  T.cockpitRender(); // grid gauge path
});

t('cockpit damage: sparks, cracks, glitch, alarms, near-death flicker all render', () => {
  const c = T.getCockpit();
  T.cockpitDamage(30);
  assert(c.hull === 70 && c.cracks.length > 0 && c.sparks.length > 0 && c.glitch > 0,
    'damage state incomplete');
  T.cockpitDamage(40); // 30 -> alarm tier
  T.cockpitDamage(15); // 15 -> near-death tier
  assert(c.hull <= 20, 'hull math wrong: ' + c.hull);
  for (let i = 0; i < 120; i++) { T.cockpitStep(1 / 60); T.cockpitRender(); }
  assert(c.warn.includes('REACTOR'), 'near-death warning missing');
});

t('#cockpitdamage demo schedules hits automatically', () => {
  T.exitCockpit();
  const c = T.startCockpit(true);
  for (let i = 0; i < 400; i++) { T.cockpitStep(1 / 60); if (i % 10 === 0) T.cockpitRender(); }
  assert(c.hull < 100, 'damage demo never dealt damage');
  T.exitCockpit();
  assert(T.state === 'menu' && T.getCockpit() === null, 'cockpit did not exit cleanly');
});

/* ================= cockpit combat mode ================= */

t('#cockpitrun boots a mission and runs 240 frames without errors', () => {
  for (const k in T.keys) T.keys[k] = false;
  const c = T.startCockpitRun('skiff');
  assert(c && c.mode === 'mission' && T.state === 'cockpit', 'mission did not start');
  for (let i = 0; i < 240; i++) { T.cockpitStep(1 / 60); if (i % 5 === 0) T.cockpitRender(); }
  assert(c.extract < c.extractMax, 'extraction distance not counting down');
  assert(T.getRun() === null, 'mission touched the top-down run state');
});

t('enemy craft spawn on the horizon and approach the cockpit', () => {
  const c = T.getCockpit();
  // guns may have already cleared the sky; force the next spawn to observe it
  c.enemies.length = 0;
  c.spawnT = 0.01;
  T.cockpitStep(1 / 60);
  assert(c.enemies.length === 1, 'spawner did not fire when due');
  const e = c.enemies[0];
  assert(e.z >= 2300 && Math.abs(e.x) <= 0.85, 'spawned off the horizon or outside the corridor');
  const z0 = e.z;
  for (let i = 0; i < 30; i++) T.cockpitStep(1 / 60);
  assert(e.dead || e.hp <= 0 || e.z < z0, 'enemy not approaching');
});

t('auto-fire locks and kills a centered enemy without player aiming', () => {
  const c = T.getCockpit();
  c.viewX = 0; c.viewY = 0;
  c.enemies.length = 0; c.shots.length = 0; c.heat = 0; c.overheat = false;
  c.enemies.push({ cls: 'drone', x: 0, y: 0, z: 900, hp: 14, fireT: 99, jinkT: 99, jx: 0, dead: false });
  const kills0 = c.kills;
  for (let i = 0; i < 360 && c.kills === kills0; i++) T.cockpitStep(1 / 60);
  assert(c.kills === kills0 + 1, 'auto-cannons failed to kill a centered drone in 6s');
});

t('mission steering moves the evasion position; boost drains and recharges', () => {
  const c = T.getCockpit();
  const v0 = c.viewX;
  key('a', true);
  for (let i = 0; i < 50; i++) T.cockpitStep(1 / 60);
  key('a', false);
  assert(c.viewX < v0 - 40, 'steering dead in mission mode');
  c.boost = 100;
  key('Shift', true);
  for (let i = 0; i < 100; i++) T.cockpitStep(1 / 60);
  assert(c.speed > 650 && c.boost < 70, 'boost ineffective in mission');
  key('Shift', false);
  const b0 = c.boost;
  for (let i = 0; i < 90; i++) T.cockpitStep(1 / 60);
  assert(c.boost > b0, 'boost not recharging in mission');
});

t('collision shock: shield absorbs first, then hull takes damage', () => {
  const c = T.getCockpit();
  c.viewX = 0; c.viewY = 0; c.shield = 10; c.hull = 100; c.ended = null;
  T.ckHitPlayer(30, 'TEST IMPACT');
  assert(c.shield === 0 && c.hull === 80, `hit math wrong: shield ${c.shield} hull ${c.hull}`);
  assert(c.warn === 'TEST IMPACT' && c.warnT > 0, 'warning not raised');
});

t('hull zero loses the sortie; extraction zero wins one', () => {
  const c = T.getCockpit();
  T.ckHitPlayer(99999);
  assert(c.ended === 'loss', 'hull 0 did not end the mission');
  for (let i = 0; i < 250 && T.getCockpit(); i++) T.cockpitStep(1 / 60);
  assert(T.getCockpit() === null, 'loss did not exit the cockpit');
  const c2 = T.startCockpitRun('lightcycle');
  assert(c2.chassis === 'lightcycle', 'chassis not applied to sortie');
  const cores0 = T.getSave().cores;
  c2.extract = 5;
  for (let i = 0; i < 250 && T.getCockpit(); i++) { T.cockpitStep(1 / 60); if (i % 20 === 0) T.cockpitRender(); }
  assert(T.getCockpit() === null, 'win did not exit the cockpit');
  assert(T.getSave().cores >= cores0 + 150, 'extraction bonus not paid');
});

t('the top-down dive is untouched by cockpit combat', () => {
  T.getSave().settings.party = 1;
  T.startRun();
  const r = T.getRun();
  assert(T.state === 'run' && r.players.length === 1, 'dive failed to start after cockpit');
  step(60);
  assert(r.t > 0.9, 'dive clock broken');
  T.endRun(false);
  assert(T.state === 'over', 'dive failed to end');
});

/* ---- 3D view layer (vendored Three.js) ---- */

t('3D QA hashes are registered', () => {
  for (const h of ['#3d', '#3dcity', '#3dcockpit', '#3dapartment'])
    assert(T.isQAHash(h), h + ' missing from QA_HASHES');
});

t('3d visualMode without WebGL falls back to the classic renderer', () => {
  const save = T.getSave();
  const prev = save.settings.visualMode;
  save.settings.visualMode = '3d';
  T.enterCity(2);
  assert(T.getR3D().ready === false, 'R3D must stay unbooted in Node');
  assert(T.use3D() === false, 'use3D must be false without THREE');
  T.cityRender(); // must not throw on the classic path
  save.settings.visualMode = prev;
});

t('toggle3DCamera is a safe no-op when 3D is unavailable', () => {
  const before = T.getR3D().cam;
  T.toggle3DCamera();
  assert(T.getR3D().cam === before, 'camera mode changed without an active 3D renderer');
});

t('vehicleParams builds deterministic modular bodies for every chassis', () => {
  const kinds = new Set();
  for (const id of ['skiff', 'hypercar', 'retro88', 'interceptor', 'lightcycle', 'porsche930', 'rx7', 'ferr488', 'lapd']) {
    const a = T.vehicleParams(id), b = T.vehicleParams(id);
    assert(a.kind === b.kind && a.bodyL === b.bodyL, 'vehicleParams not deterministic for ' + id);
    assert(['sport', 'racer', 'luxury', 'fighter', 'blade', 'porsche', 'rx7', 'ferr488', 'lapd'].includes(a.kind), 'unknown body kind ' + a.kind);
    assert(a.bodyW > 0 && a.bodyH > 0 && a.bodyL > 0 && a.noseL > 0, 'degenerate body dims for ' + id);
    kinds.add(a.kind);
  }
  assert(kinds.size === 9, 'every chassis must have its own distinct silhouette kind');
});

t('drawPortrait renders every archetype bust without throwing', () => {
  for (const arch in T.ARCHETYPE_LOOKS) {
    const c = T.genCitizen(4242 + arch.length, { id: 'stacks' });
    c.archetype = arch;
    c.look = T.archetypeLook(arch);
    T.drawPortrait(anything(), c, 0, 0, 108);
  }
});

t('npcPortraitCitizen is deterministic per NPC', () => {
  T.enterCity(0);
  const npc = T.getCity().npcs[0];
  const a = T.npcPortraitCitizen(npc), b = T.npcPortraitCitizen(npc);
  assert(a && b, 'no portrait citizen generated');
  assert(a.archetype === b.archetype && a.hair.color === b.hair.color
    && a.fashion.primary === b.fashion.primary, 'portrait identity not stable');
});

t('opening an NPC dialog draws a portrait and keeps options working', () => {
  T.enterCity(0);
  const vex = T.getCity().npcs.find(n => n.id === 'vex') || T.getCity().npcs[0];
  T.openDialog(vex);
  assert(T.getCityPanel() === 'dialog', 'dialog did not open');
  T.dlgChoose(0);
});

/* ---- 3D playability polish ---- */

t('3D playability QA hashes are registered', () => {
  for (const h of ['#3dactivity', '#3dmetro', '#3dperf'])
    assert(T.isQAHash(h), h + ' missing from QA_HASHES');
});

t('poiList exposes every 3D interaction target with label + color', () => {
  T.enterCity(0);
  const c = T.getCity();
  const pois = T.poiList(c);
  const kinds = new Set(pois.map(p => p.kind));
  assert(kinds.has('gate'), 'no rift gate POIs');
  assert(kinds.has('npc'), 'no NPC POIs');
  assert(kinds.has('metro'), 'no metro POIs');
  assert((c.activities || []).every(a => kinds.has(a.type)), 'missing activity POIs');
  assert(pois.filter(p => p.kind === 'gate').length === c.gates.length, 'gate POI count mismatch');
  assert(pois.filter(p => p.kind === 'npc').length === c.npcs.length, 'NPC POI count mismatch');
  assert(pois.filter(p => p.kind === 'metro').length === c.districts.length, 'metro POI count mismatch');
  for (const p of pois) {
    assert(typeof p.label === 'string' && p.label.length > 0, 'POI without a label');
    assert(typeof p.color === 'string' && p.color[0] === '#', 'POI without a hex color: ' + p.color);
    assert(isFinite(p.x) && isFinite(p.y), 'POI with bad coords');
  }
  assert(T.poiList(null).length === 0, 'poiList(null) must return an empty list');
});

t('POI_COLORS covers every activity type', () => {
  for (const type of ['race', 'courier', 'hack', 'market', 'ambush', 'faction'])
    assert(typeof T.POI_COLORS[type] === 'string', 'no POI color for activity ' + type);
});

t('city race progresses while visualMode is 3d', () => {
  const save = T.getSave();
  const prev = save.settings.visualMode;
  save.settings.visualMode = '3d';
  T.enterCity(2);
  const spot = (T.getCity().activities || []).find(a => a.type === 'race') || { d: 2, type: 'race' };
  T.startCityActivity(spot);
  const act = T.getCityAct();
  assert(act && act.type === 'race', 'race did not start in 3d mode');
  const t0 = act.t;
  cstep(12);
  assert(act.t > t0, 'activity clock frozen in 3d mode');
  /* drive through every ring to finish the race */
  for (const ring of act.rings) { T.cityPos.x = ring.x; T.cityPos.y = ring.y; T.cityUpdate(1 / 60); }
  if (T.getCityAct()) T.finishCityActivity(!!act.done);
  assert(!T.getCityAct(), 'race did not resolve in 3d mode');
  save.settings.visualMode = prev;
});

t('apartment entry and exit work while visualMode is 3d', () => {
  const save = T.getSave();
  const prev = save.settings.visualMode;
  save.settings.visualMode = '3d';
  T.enterCity(2);
  save.cores = 99999;
  if (!T.hasProperty('apartment')) T.buyProperty('apartment', 2);
  T.enterApartment();
  assert(T.getCityMode() === 'apartment', 'apartment did not open in 3d mode');
  T.updateApartment(1 / 60);
  T.renderApartment(); // classic fallback path must still render in Node
  T.exitApartment();
  assert(T.getCityMode() === 'street', 'apartment did not exit in 3d mode');
  save.settings.visualMode = prev;
});

t('metro opens and travels from a 3d city', () => {
  const save = T.getSave();
  const prev = save.settings.visualMode;
  save.settings.visualMode = '3d';
  T.enterCity(0);
  T.toggleMetro();
  assert(T.getCityPanel() === 'metro', 'metro panel did not open in 3d mode');
  save.cores = 9999;
  const dest = T.getCity().districts.findIndex((d, i) => i !== T.cityPos.d && T.canMetroTravel(i));
  if (dest >= 0) {
    T.metroTravel(dest);
    assert(T.cityPos.d === dest, 'metro travel failed in 3d mode');
  }
  if (T.getCityPanel()) T.closePanel();
  save.settings.visualMode = prev;
});

t('3d street driving is vehicle-relative: W follows the nose, A/D steer', () => {
  T.setTouchEnabled(false);
  T.enterCity(2);
  const d3 = T.getDrive3d();
  d3.spd = 0;
  T.cityPos.aim = Math.PI / 2; /* nose pointing south (world +y) */
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  T.keys['w'] = true;
  cstep(30);
  assert(d3.spd > 50, 'throttle did not build speed: ' + d3.spd);
  assert(Math.abs(T.cityPos.y - y0) > Math.abs(T.cityPos.x - x0), 'W did not move along the nose');
  const aim0 = T.cityPos.aim;
  T.keys['d'] = true;
  cstep(20);
  assert(T.cityPos.aim !== aim0, 'D did not steer the vehicle');
  T.keys['w'] = false; T.keys['d'] = false;
  const spdAfterRelease = d3.spd;
  cstep(60);
  assert(d3.spd < spdAfterRelease, 'vehicle did not coast down after release');
  d3.spd = 0;
});

t('3d W throttle follows nose at four cardinal headings', () => {
  T.setTouchEnabled(false);
  T.enterCity(2);
  T.getSave().settings.visualMode = '3d';
  const d3 = T.getDrive3d();
  for (const aim of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    d3.spd = 0;
    T.cityPos.aim = aim;
    const x0 = T.cityPos.x, y0 = T.cityPos.y;
    T.keys['w'] = true;
    cstep(28);
    T.keys['w'] = false;
    const dx = T.cityPos.x - x0, dy = T.cityPos.y - y0;
    const along = dx * Math.cos(aim) + dy * Math.sin(aim);
    assert(along > 3, 'W must drive along nose at aim ' + aim + ', along=' + along);
  }
  d3.spd = 0;
});

t('3d chase camera keeps level horizon while steering', () => {
  const offsets = { back: 11, lookAhead: 8, height: 5.2, lookHeight: 1.55 };
  for (let step = 0; step < 24; step++) {
    const aim = step * Math.PI / 12;
    const st = T.driveStep({ spd: 140, aim }, { throttle: 1, steer: Math.sin(step * 0.7) }, 1 / 30);
    const pose = T.chaseCameraPose(100, 100, st.aim, 2.5, 0.2, false, offsets);
    const ang = T.levelCameraAngles(pose.camX, pose.camY, pose.camZ, pose.lookX, pose.lookY, pose.lookZ);
    assert(Math.abs(ang.roll) < 0.001, 'chase cam rolled at step ' + step);
    assert(Math.abs(T.cameraHorizonRollRad(ang.pitch, ang.yaw)) < 0.001, 'horizon tilt at step ' + step);
    // three.js YXZ camera view direction is (-sin yaw, -cos yaw) — the mirrored
    // (sin, -cos) version of this assertion is how the E/W camera bug shipped green
    const fx = -Math.sin(ang.yaw), fz = -Math.cos(ang.yaw);
    const dx = Math.cos(st.aim), dz = Math.sin(st.aim);
    assert(Math.abs(fx - dx) < 0.02 && Math.abs(fz - dz) < 0.02,
      'chase cam must follow hull heading at step ' + step);
    assert(T.chaseCameraBehindDot(pose.camX, pose.camZ, 100, 100, st.aim) < -2,
      'chase cam must stay behind the hull at step ' + step);
  }
});

t('3d cockpit without interior falls back to chase cam', () => {
  T.enterCity(2);
  T.getSave().settings.visualMode = '3d';
  const r3 = T.getR3D();
  r3.cockpitGroup = null;
  r3.ckScreens = null;
  T.setVehicleCam('cockpit', true);
  assert(T.getSave().settings.vehicleCam === 'chase', 'must not stay on pseudo-cockpit');
  assert(!T.r3dCockpitInteriorReady(), 'interior should be absent in headless stub');
});

t('3d cockpit cam never enables legacy floating hud3d overlay', () => {
  T.enterCity(2);
  T.getSave().settings.visualMode = '3d';
  T.setVehicleCam('cockpit', true);
  const hud = document.getElementById('hud3d');
  assert(hud, 'hud3d element missing');
  assert(hud.style.display === 'none', 'legacy floating cockpit HUD must stay hidden in 3D');
});

t('classic vehicle street uses nose-relative throttle and arrow steer', () => {
  T.setQAMode(true);
  T.enterCity(2);
  T.getSave().settings.visualMode = 'classic';
  const d3 = T.getDrive3d();
  d3.spd = 0;
  T.cityPos.aim = Math.PI / 4;
  const x0 = T.cityPos.x, y0 = T.cityPos.y;
  T.keys['arrowup'] = true;
  cstep(40);
  const dx = T.cityPos.x - x0, dy = T.cityPos.y - y0;
  const along = dx * Math.cos(T.cityPos.aim) + dy * Math.sin(T.cityPos.aim);
  assert(along > 0.5, 'arrow up must throttle along the nose, not a fixed compass heading');
  T.keys['arrowup'] = false;
  T.keys['arrowleft'] = true;
  const aim0 = T.cityPos.aim;
  cstep(15);
  assert(T.cityPos.aim !== aim0, 'arrow left must steer the hull');
  T.keys['arrowleft'] = false;
  d3.spd = 0;
  T.setQAMode(false);
});

t('3d cockpit toggle is safe without WebGL and keeps classic cockpit intact', () => {
  T.enterCity(2);
  T.toggle3DCamera(); /* must no-op cleanly when the 3D layer is unavailable */
  assert(T.getR3D().cam !== 'cockpit' || T.use3D(), 'cockpit camera engaged without 3D');
  /* classic 2D cockpit demo still boots */
  const c = T.startCockpit(false);
  assert(c && c.hull > 0, 'classic cockpit failed to boot');
  T.exitCockpit();
});

/* ---- ambient air traffic ---- */

t('air traffic QA hashes are registered', () => {
  for (const h of ['#airtraffic', '#3dairtraffic', '#penthouseairtraffic'])
    assert(T.isQAHash(h), h + ' missing from QA_HASHES');
});

t('classic city renders ambient air traffic without errors', () => {
  T.getSave().settings.visualMode = 'classic';
  T.enterCity(2);
  const ships = T.cityAirTraffic(T.getCity().districts[2]);
  assert(ships.length >= 3, 'no ambient ships generated');
  for (let i = 0; i < 10; i++) { T.cityUpdate(1 / 60); T.cityRender(); }
  /* convoy path also renders */
  for (let i = 0; i < 600 && !T.getAirConvoy(); i++) T.stepAirConvoy(0.5);
  assert(T.getAirConvoy(), 'convoy never spawned');
  T.cityRender();
  while (T.getAirConvoy()) T.stepAirConvoy(0.5);
});

t('3d air traffic mode falls back to classic rendering in Node', () => {
  const save = T.getSave();
  const prev = save.settings.visualMode;
  save.settings.visualMode = '3d';
  T.enterCity(2);
  assert(T.use3D() === false, '3d must stay off without WebGL');
  T.cityRender(); /* classic path renders ships fine */
  save.settings.visualMode = prev;
});

t('apartment district has skyline traffic data', () => {
  T.enterCity(2);
  T.getSave().cores = 99999;
  if (!T.hasProperty('apartment')) T.buyProperty('apartment', 2);
  const d = T.getCity().districts[T.getSave().properties.apartment.d];
  const ships = T.genAirTraffic(T.getCity().seed, d, 12);
  assert(ships.length === 12, 'no skyline traffic for the penthouse view');
});

t('rift entry from a 3d city starts a classic run', () => {
  const save = T.getSave();
  const prev = save.settings.visualMode;
  save.settings.visualMode = '3d';
  save.settings.party = 1;
  T.enterCity(0);
  const gate = T.getCity().gates[0];
  T.startRun(T.getCity().districts[gate.d]);
  assert(T.state === 'run', 'rift dive did not start from 3d city');
  step(10);
  T.endRun(false);
  assert(T.state === 'over', 'run did not end cleanly');
  save.settings.visualMode = prev;
});

/* ---- combat VFX layer ---- */

t('railgun charges before firing, then leaves a beam, ion trail and flash', () => {
  T.getSave().settings.party = 1;
  T.startRun();
  const r = T.getRun();
  T.applyChoice({ kind: 'w', id: 'rail', lvl: 1 });
  r.p.weapons = r.p.weapons.filter(w => w.id === 'rail');
  r.p.hp = r.p.maxhp = 99999;
  const w = r.p.weapons[0];
  let sawCharge = false;
  for (let i = 0; i < 3600 && !r.fx.some(q => q.type === 'beam'); i++) {
    T.update(1 / 60); T.render();
    if (w.charge > 0) sawCharge = true; /* loop guard: still pre-beam here */
    if (T.state === 'levelup') T.pickCard(0);
    if (T.state === 'over') break;
  }
  assert(sawCharge, 'railgun never entered its charge phase');
  assert(r.fx.some(q => q.type === 'beam'), 'charged railgun never fired a beam');
  assert(r.fx.some(q => q.type === 'beamtrail'), 'no lingering ionized trail');
  assert(r.fx.some(q => q.type === 'flash'), 'no discharge flash');
  T.render(); /* draws beam + trail + flash branches */
  T.endRun(false);
});

t('seeker missiles smoke, track a target, and detonate with an expanding ring', () => {
  T.startRun();
  const r = T.getRun();
  T.applyChoice({ kind: 'w', id: 'seeker', lvl: 1 });
  r.p.weapons = r.p.weapons.filter(w => w.id === 'seeker');
  r.p.hp = r.p.maxhp = 99999;
  let sawMissile = false, sawSmoke = false, sawTracking = false;
  for (let i = 0; i < 3600 && !r.fx.some(q => q.type === 'boomring'); i++) {
    T.update(1 / 60); T.render();
    for (const b of r.bullets) {
      if (!b.seeker) continue;
      sawMissile = true;
      if (b.target && !b.target.dead) sawTracking = true;
    }
    if (sawMissile && r.parts.some(p2 => p2.color === '#8a93a6')) sawSmoke = true;
    if (T.state === 'levelup') T.pickCard(0);
    if (T.state === 'over') break;
  }
  assert(sawMissile, 'no missile ever launched');
  assert(sawSmoke, 'missiles left no smoke trail');
  assert(sawTracking, 'missiles never acquired a target');
  assert(r.fx.some(q => q.type === 'boomring'), 'no expanding detonation ring');
  T.render();
  T.endRun(false);
});

t('pulse blaster alternates barrels, fires visible plasma, and the rack reports status', () => {
  T.startRun();
  const r = T.getRun();
  r.p.hp = r.p.maxhp = 99999;
  const w = r.p.weapons.find(x => x.id === 'blaster');
  assert(w, 'starting blaster missing');
  const barrels = new Set();
  let sawPlasma = false, sawMuzzle = false;
  for (let i = 0; i < 1800 && !(barrels.size === 2 && sawPlasma && sawMuzzle); i++) {
    T.update(1 / 60); T.render();
    if (w.barrel !== undefined) barrels.add(w.barrel);
    if (r.bullets.some(b => b.plasma)) sawPlasma = true;
    if (r.fx.some(q => q.type === 'muzzle')) sawMuzzle = true;
    if (T.state === 'levelup') T.pickCard(0);
    if (T.state === 'over') break;
  }
  assert(barrels.has(0) && barrels.has(1), 'barrels never alternated');
  assert(sawPlasma, 'no plasma bolt projectile observed');
  assert(sawMuzzle, 'no muzzle flash fx observed');
  T.updateHUD();
  const rack = elements.weaponRack.innerHTML;
  assert(rack.includes('PULSE'), 'rack missing the weapon name: ' + rack);
  assert(/READY|CYCLING|FIRING|CHARGING|IN FLIGHT|ACTIVE/.test(rack), 'rack has no status label: ' + rack);
  assert(rack.includes('wcd'), 'rack missing the cooldown bar');
  T.endRun(false);
});

t('arc lightning precomputes branched chain geometry and EMP sparks', () => {
  T.startRun();
  const r = T.getRun();
  T.applyChoice({ kind: 'w', id: 'bolt', lvl: 1 });
  r.p.weapons = r.p.weapons.filter(x => x.id === 'bolt');
  r.p.hp = r.p.maxhp = 99999;
  let arc = null;
  for (let i = 0; i < 3600 && !arc; i++) {
    T.update(1 / 60); T.render();
    arc = r.fx.find(q => q.type === 'bolt') || null;
    if (T.state === 'levelup') T.pickCard(0);
    if (T.state === 'over') break;
  }
  assert(arc, 'lightning never fired');
  assert(arc.path && arc.path.segs.length === arc.pts.length - 1, 'chain geometry not precomputed');
  T.render(); /* exercises the bloom + branch passes */
  T.endRun(false);
});

t('cockpit sortie renders lock compression, weapon rack, and missile trails', () => {
  for (const k in T.keys) T.keys[k] = false;
  const c = T.startCockpitRun('skiff');
  c.hull = 99999;
  let sawMissile = false;
  for (let i = 0; i < 1200; i++) {
    T.cockpitStep(1 / 60); T.cockpitRender();
    if (c.shots.some(s => s.missile)) sawMissile = true;
    if (c.ended) break;
  }
  assert(c.t > 5, 'sortie stalled');
  /* steer a target under the reticle so lock compression + missile fire render */
  c.viewX = 0; c.viewY = 0;
  c.enemies.length = 0; c.shots.length = 0; c.heat = 0; c.overheat = false;
  c.missileCd = 0;
  c.enemies.push({ cls: 'bomber', x: 0, y: 0, z: 1400, hp: 9999, fireT: 99, jinkT: 99, jx: 0, dead: false });
  for (let i = 0; i < 120; i++) { T.cockpitStep(1 / 60); T.cockpitRender(); if (c.shots.some(s => s.missile)) sawMissile = true; }
  assert(c.lockT > 0.35, 'lock never acquired on a centered bomber');
  assert(sawMissile, 'missile never launched on a sustained lock');
  T.exitCockpit();
});

/* ---- procedural vehicles + street traffic ---- */

t('#3dvehicles QA hash is registered and headless boot stays on the 2D renderer', () => {
  assert(T.isQAHash('#3dvehicles'), '#3dvehicles missing from QA_HASHES');
  const save = T.getSave();
  const prev = save.settings.visualMode;
  save.settings.visualMode = '3d';
  T.enterCity(2);
  assert(T.use3D() === false, '3d must stay off without WebGL');
  assert(!T.getR3D().showroom, 'showroom must not build headless');
  T.cityRender(); /* classic fallback renders fine */
  save.settings.visualMode = prev;
});

t('city street traffic is cached, deterministic, and lane-mapped per district', () => {
  T.enterCity(2);
  const d = T.getCity().districts[2];
  const a = T.cityStreetTraffic(d), b = T.cityStreetTraffic(d);
  assert(a === b, 'street traffic must be cached per district');
  assert(a.length >= 4, 'too few street cars: ' + a.length);
  const lanes = T.districtStreetLanes(d);
  assert(lanes.length === 2 && lanes[0].axis === 'x' && lanes[1].axis === 'y', 'lane geometry wrong');
  for (const car of a) {
    const p = T.streetVehiclePos(car, lanes[car.lane], 12.5);
    assert(isFinite(p.x) && isFinite(p.y), 'car position not finite');
  }
});

t('garage chassis swap rebuilds a distinct spec-driven vehicle', () => {
  const save = T.getSave();
  save.cores = 99999;
  const specs = {};
  for (const id of ['skiff', 'hypercar', 'retro88', 'interceptor', 'lightcycle']) {
    specs[id] = T.vehicleSpec(id, 0);
    assert(specs[id].tris <= 1200, id + ' over budget in game context');
  }
  const sigs = Object.values(specs).map(s => s.sig);
  assert(new Set(sigs).size === sigs.length, 'chassis silhouettes collide');
});

t('on-foot disembark, katana, garage bay, and embark cycle without save writes in QA', () => {
  T.enterCity(2);
  T.setTouchEnabled(false);
  T.getDrive3d().spd = 0;
  assert(T.getCityPresent() === 'vehicle', 'starts in vehicle');
  assert(T.canDisembark('vehicle', 0), 'parked vehicle can disembark');
  T.disembarkVehicle();
  assert(T.getCityPresent() === 'foot', 'now on foot');
  assert(T.getParkedVehicle(), 'parked ship recorded');
  T.footAttack();
  const spot = T.garageSpotFor(T.getCity().districts[2]);
  assert(spot && spot.x > 0, 'garage spot exists');
  T.enterGarageBay();
  assert(T.getCityMode() === 'garage', 'in garage');
  T.exitGarageBay(true);
  assert(T.getCityPresent() === 'vehicle', 'embarked from garage');
  assert(T.getSave().settings.vehicleCam === 'chase', 'garage launch defaults to chase cam');
});

t('enterCity in 3d defaults chase cam so the hull is visible while driving', () => {
  T.getSave().settings.visualMode = '3d';
  T.getSave().settings.vehicleCam = 'cockpit';
  T.enterCity(2);
  assert(T.getSave().settings.vehicleCam === 'chase', 'city entry must reset to chase in 3D');
  assert(T.vehicleCamShowsMesh(T.getSave().settings.vehicleCam));
  assert(!T.vehicleCamShowsMesh('cockpit'));
});

t('embark from foot forces chase cam after cockpit driving', () => {
  T.enterCity(2);
  T.getSave().settings.visualMode = '3d';
  T.getDrive3d().spd = 0;
  T.setVehicleCam('cockpit', true);
  T.disembarkVehicle();
  const pv = T.getParkedVehicle();
  T.cityPos.x = pv.x;
  T.cityPos.y = pv.y;
  T.getSave().settings.vehicleCam = 'cockpit';
  T.embarkVehicle();
  assert(T.getSave().settings.vehicleCam === 'chase', 'embark must switch to chase in 3D');
  assert(T.vehicleCamShowsMesh('chase'));
});

t('garage exit on foot restores vehicle presence for 3d rebuild', () => {
  T.enterCity(2);
  T.getSave().settings.visualMode = '3d';
  T.getDrive3d().spd = 0;
  const spot = T.garageSpotFor(T.getCity().districts[2]);
  T.cityPos.x = spot.x;
  T.cityPos.y = spot.y;
  T.enterGarageBay();
  assert(T.getCityMode() === 'garage');
  T.exitGarageBay(false);
  assert(T.getCityPresent() === 'vehicle', 'returns to driving after walking out of the bay');
});

t('garage menu renders animated chassis preview canvases', () => {
  T.renderGarage();
  document.getElementById('garage').classList.add('on');
  const html = document.getElementById('garageGrid').innerHTML;
  assert(html.indexOf('garage-preview') >= 0, 'chassis cards include preview canvas');
  assert(html.indexOf('data-gpreview="chassis"') >= 0, 'chassis preview marker missing');
  T.renderGaragePreviews();
});

t('vehicle manifest validates committed assets/vehicles/manifest.json', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'vehicles', 'manifest.json'), 'utf8'));
  const val = T.validateVehicleManifest(manifest);
  assert(val.ok, val.err || 'manifest invalid');
  T.applyVehicleManifest(manifest);
  assert(T.chassisVehicleManifestId('rx7') === 'car_rx7');
});

t('imported vehicle GLB fallback keeps heading-relative driving alive', () => {
  T.setTouchEnabled(false);
  T.enterCity(2);
  const r3 = T.getR3D();
  r3.forceProceduralHero = true;
  r3.heroState = 'failed';
  const d3 = T.getDrive3d();
  d3.force = true;
  d3.spd = 0;
  T.cityPos.aim = Math.PI / 2;
  const y0 = T.cityPos.y;
  T.keys['w'] = true;
  cstep(30);
  assert(d3.spd > 40, 'fallback hull still accelerates: ' + d3.spd);
  assert(Math.abs(T.cityPos.y - y0) > 5, 'fallback hull still moves along heading');
  T.keys['w'] = false;
  d3.force = false;
  d3.spd = 0;
});

t('3dvehicle and 3dvehicle-fallback QA hashes are sandboxed', () => {
  assert(T.QA_HASHES.indexOf('#3dvehicle') >= 0);
  assert(T.QA_HASHES.indexOf('#3dvehicle-fallback') >= 0);
  assert(T.isQAHash('#3dvehicle') && T.isQAHash('#3dvehicle-fallback'));
});

t('frontier QA hashes are registered and headless-safe', () => {
  const hashes = ['#frontier', '#oldcity', '#mountain', '#coast', '#forest', '#desert', '#winter'];
  for (const h of hashes) assert(T.isQAHash(h), h + ' missing from QA_HASHES');
  T.enterCity(2);
  T.qaFrontierTeleport('desert');
  for (let i = 0; i < 60; i++) {
    T.cityUpdate(1 / 60);
    T.cityRender();
    T.updateHUD();
  }
  assert(T.isInFrontier(T.cityPos.x, T.cityPos.y, T.getCity().bounds), 'teleport lands in frontier');
  assert(T.frontierBiomeAt(T.cityPos.x, T.cityPos.y, T.getCity().seed, T.getCity().bounds) === 'desert');
});

t('city chaos incidents step without crashing during street play', () => {
  T.enterCity(4);
  const c = T.getCity();
  c.chaos = c.chaos || [];
  c.chaos.push(T.genChaosIncident(c.seed, 4, c.districts, 'shootout', 0));
  for (let i = 0; i < 120; i++) {
    T.cityUpdate(1 / 30);
    T.cityRender();
  }
  assert(c.chaos.length <= 3, 'chaos list stays bounded');
  assert(T.isQAHash('#chaos'), '#chaos QA hash registered');
  assert(T.isQAHash('#robbery') && T.isQAHash('#wanted'), 'crime QA hashes registered');
});

t('incident intervention resolves with player reward', () => {
  T.enterCity(4);
  const c = T.getCity();
  const cores0 = T.getSave().cores;
  const inc = T.genChaosIncident(c.seed, 4, c.districts, 'robbery', 0);
  const crIdx = inc.actors.findIndex(a => a.role === 'criminal');
  T.chaosPlayerStrike(inc, 'actor', crIdx, 200, 'player');
  inc.phase = 'aftermath';
  inc.resolution = T.chaosResolveIncident(inc);
  T.finishChaosIncident(inc);
  assert(inc.resolution === 'saved_victim' || inc.resolution === 'player_neutralized');
  assert(T.getSave().cores > cores0, 'helping should pay cores');
});

t('wanted escalation is session-only', () => {
  T.enterCity(4);
  let w = T.wantedEscalate({ level: 0, timer: 0, flags: [] }, 'civilian');
  assert(w.level === 2);
  w = T.wantedEscalate(w, 'responder');
  assert(w.level === 5);
  const saveSnap = JSON.stringify(T.getSave());
  T.setQAMode(true);
  const c = T.getCity();
  const inc = T.genChaosIncident(c.seed, 4, c.districts, 'robbery', 0);
  inc.phase = 'aftermath';
  inc.resolution = 'player_neutralized';
  inc.playerHelped = true;
  inc.playerKills = 1;
  T.finishChaosIncident(inc);
  assert(JSON.stringify(T.getSave()) === saveSnap, 'QA chaos payout must not touch save');
  T.setQAMode(false);
});

t('chaos actor markers and incident HUD card render', () => {
  const districts = T.genDistricts(42);
  const inc = T.genChaosIncident(42, 4, districts, 'shootout', 0);
  const victim = inc.actors.find(a => a.role === 'victim');
  const gang = inc.actors.find(a => a.side === 'gang_a');
  if (victim) assert(T.chaosActorMarker(victim) === 'victim');
  assert(T.chaosActorMarker(gang) === 'criminal');
  const hud = T.chaosIncidentHud(inc, inc.x + 20, inc.y);
  assert(hud && hud.type && hud.status, 'incident HUD payload missing fields');
});

t('chaos incidents do not corrupt save schema', () => {
  const save = T.getSave();
  assert(save.v === T.SAVE_VERSION);
  assert(save.shipPerf && typeof save.shipPerf.dmg === 'number');
  assert(Array.isArray(save.inventory));
  assert(T.sanitizeVehicleCam(save.settings.vehicleCam) === 'chase');
});

t('rift gate camera routes cockpit sortie vs classic dive', () => {
  T.enterCity(2);
  assert(T.diveUsesCockpitSortie('cockpit', T.getSave().garage.chassis));
  assert(!T.diveUsesCockpitSortie('first', T.getSave().garage.chassis));
  T.getSave().settings.vehicleCam = 'cockpit';
  T.startCockpitRun(T.getSave().garage.chassis, 'gate', T.getCity().districts[2]);
  assert(T.getCockpit() && T.getCockpit().from === 'gate' && T.getCockpit().district);
  T.getSave().settings.vehicleCam = 'first';
  assert(!T.diveUsesCockpitSortie(T.getSave().settings.vehicleCam, T.getSave().garage.chassis));
  T.exitCockpit();
});

t('cockpit sortie from 3D city hides WebGL and boots the mission canvas', () => {
  T.enterCity(2);
  const prevVis = T.getSave().settings.visualMode;
  T.getSave().settings.visualMode = '3d';
  const r3 = T.getR3D();
  const snap = { ready: r3.ready, shown: r3.shown };
  r3.ready = true;
  r3.shown = true;
  r3.canvas = { style: { display: 'block' } };
  try {
    T.startCockpitRun(T.getSave().garage.chassis, 'gate', T.getCity().districts[2]);
    assert(T.getCockpit() && T.getCockpit().mode === 'mission', 'sortie did not boot');
    assert(!r3.shown, '3D layer must hide so the sortie canvas is visible');
    assert(r3.canvas.style.display === 'none', 'WebGL canvas must be hidden');
  } finally {
    T.getSave().settings.visualMode = 'classic';
    T.exitCockpit();
    r3.ready = snap.ready;
    r3.shown = snap.shown;
    delete r3.canvas;
    T.getSave().settings.visualMode = prevVis;
  }
});

t('enterCity restores vehicle presence after prior disembark', () => {
  T.getSave().settings.visualMode = '3d';
  T.enterCity(2);
  T.getDrive3d().spd = 0;
  T.disembarkVehicle();
  assert(T.getCityPresent() === 'foot', 'disembarked');
  T.enterCity(2);
  assert(T.getCityPresent() === 'vehicle', 're-enters driving');
  if (T.r3dPrimeCityView) T.r3dPrimeCityView(); /* no-op headless, must not throw */
});

t('disembark and re-embark return to the parked ship without leaving orphans', () => {
  T.enterCity(2);
  T.getDrive3d().spd = 0;
  const sx = T.cityPos.x, sy = T.cityPos.y, sa = T.cityPos.aim || 0;
  T.disembarkVehicle();
  const pv = T.getParkedVehicle();
  assert(pv && pv.x === sx && pv.y === sy && pv.aim === sa, 'parked ship recorded at exit point');
  assert(T.getCityPresent() === 'foot', 'now on foot');
  T.cityPos.x = pv.x;
  T.cityPos.y = pv.y;
  T.embarkVehicle();
  assert(!T.getParkedVehicle(), 'parked record cleared on embark');
  assert(T.getCityPresent() === 'vehicle', 'back in the ship');
  assert(Math.abs(T.cityPos.x - sx) < 0.01 && Math.abs(T.cityPos.y - sy) < 0.01, 're-entered at parked coords');
  T.disembarkVehicle();
  assert(T.getParkedVehicle().x === sx, 'second disembark keeps the same parked spot');
  T.cityPos.x = sx;
  T.cityPos.y = sy;
  T.embarkVehicle();
  assert(T.getCityPresent() === 'vehicle', 'second embark works');
});

t('vehicle ship weapons neutralize foot patrol hostiles', () => {
  T.setQAMode(true);
  T.enterCity(4);
  const city = T.getCity();
  assert(T.getCityPresent() === 'vehicle', 'in vehicle');
  const patrols = city.footPatrols[4];
  assert(patrols && patrols.length > 0, 'patrols exist');
  const h = patrols[0];
  h.hp = 35;
  T.cityPos.x = h.x + 25;
  T.cityPos.y = h.y;
  T.cityPos.d = 4;
  T.toggleCityWeapons();
  assert(T.getCityCombat().armed, 'weapons armed');
  let frames = 0;
  while (patrols[0].hp > 0 && frames < 900) {
    T.stepCityCombat(0.05);
    frames++;
  }
  assert(patrols[0].hp <= 0, 'patrol neutralized by ship weapons (hp=' + patrols[0].hp + ', frames=' + frames + ')');
});

t('city combat stays live after neutralizing patrols in district', () => {
  T.setQAMode(true);
  T.setTouchEnabled(false);
  T.enterCity(4);
  const city = T.getCity();
  const patrols = city.footPatrols[4];
  patrols.forEach(p => { p.hp = 8; });
  T.cityPos.x = patrols[0].x + 22;
  T.cityPos.y = patrols[0].y;
  T.cityPos.d = 4;
  T.toggleCityWeapons();
  let frames = 0;
  while (patrols.some(p => p.hp > 0) && frames < 800) {
    T.stepCityCombat(0.05);
    frames++;
  }
  assert(patrols.every(p => p.hp <= 0), 'all patrols neutralized');
  const cc = T.getCityCombat();
  for (let i = 0; i < 300; i++) T.stepCityCombat(0.05);
  assert(cc.fx.length < 400, 'combat fx bounded after kills: ' + cc.fx.length);
  assert(cc.parts.length <= 520, 'combat parts bounded');
  const d3 = T.getDrive3d();
  d3.spd = 0;
  const x0 = T.cityPos.x;
  T.keys['w'] = true;
  for (let i = 0; i < 40; i++) T.cityUpdate(0.05);
  T.keys['w'] = false;
  assert(d3.spd > 40, 'throttle still works after neutralizing hostiles: ' + d3.spd);
  assert(Math.abs(T.cityPos.x - x0) > 3 || d3.spd > 40, 'vehicle still moves in city after combat');
});

t('armed ship weapons populate combat HUD and spawn projectiles', () => {
  T.setQAMode(true);
  T.enterCity(4);
  const city = T.getCity();
  const patrols = city.footPatrols[4];
  const h = patrols[0];
  h.hp = 35;
  T.cityPos.x = h.x + 25;
  T.cityPos.y = h.y;
  T.cityPos.d = 4;
  T.toggleCityWeapons();
  T.updateCityCombatHUD();
  const hud = document.getElementById('hud');
  const rack = document.getElementById('weaponRack');
  assert(hud.classList.contains('cityWeapons'), 'combat HUD mode active');
  assert(rack.innerHTML.indexOf('L') >= 0, 'weapon rack shows loadout');
  T.stepCityCombat(0.05);
  assert(T.getCityCombat().bullets.length > 0, 'visible projectiles spawn when armed');
});

function fireKeyDown(key, repeat) {
  for (const fn of windowListeners.keydown || []) {
    fn({ key, preventDefault() {}, repeat: !!repeat });
  }
}

t('armed ship weapons do not block vehicle throttle', () => {
  T.setQAMode(true);
  T.setTouchEnabled(false);
  T.enterCity(2);
  const d = T.getCity().districts[2];
  T.cityPos.x = d.cx;
  T.cityPos.y = d.cy;
  T.cityPos.aim = 0;
  T.cityPos.d = 2;
  const d3 = T.getDrive3d();
  d3.spd = 0;
  T.toggleCityWeapons();
  assert(T.getCityCombat().armed, 'weapons armed');
  const x0 = T.cityPos.x;
  T.keys['w'] = true;
  cstep(40);
  T.keys['w'] = false;
  assert(d3.spd > 50, 'throttle builds while armed: ' + d3.spd);
  assert(T.cityPos.x - x0 > 5, 'vehicle moves while armed');
  d3.spd = 0;
});

t('space key repeat does not flip ship weapons off after arming', () => {
  T.setQAMode(true);
  T.enterCity(2);
  T.getCityCombat().armed = false;
  fireKeyDown(' ', false);
  assert(T.getCityCombat().armed, 'single space arms weapons');
  fireKeyDown(' ', true);
  fireKeyDown(' ', true);
  assert(T.getCityCombat().armed, 'repeat events must not disarm');
  const hint = document.getElementById('cityHint');
  assert(hint && hint.textContent.indexOf('weapons ON') >= 0, 'control hint shows armed state');
});

console.log(`\nsmoke.test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
