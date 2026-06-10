// Unit tests for the pure logic block in index.html (no DOM needed).
'use strict';
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/\/\* ==== PURE BEGIN ==== \*\/([\s\S]*?)\/\* ==== PURE END ==== \*\//);
if (!m) { console.error('FAIL: pure block markers not found'); process.exit(1); }

const exported = {};
// eslint-disable-next-line no-new-func
new Function(`${m[1]}
  Object.assign(arguments[0], {clamp, lerp, xpForLevel, metaCost, coresEarned, defaultSave, mergeSave, fmtTime,
    repTier, sanitizeItem, REP_TIERS, SLOT_NAMES});
`)(exported);
const { clamp, lerp, xpForLevel, metaCost, coresEarned, defaultSave, mergeSave, fmtTime,
  repTier, sanitizeItem, REP_TIERS, SLOT_NAMES } = exported;

let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { failed++; console.error('FAIL  ' + name + ' — ' + e.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

t('clamp bounds values', () => {
  assert(clamp(5, 0, 10) === 5 && clamp(-1, 0, 10) === 0 && clamp(99, 0, 10) === 10);
});
t('lerp interpolates', () => {
  assert(lerp(0, 10, 0.5) === 5 && lerp(2, 2, 0.9) === 2);
});
t('xp curve is positive and strictly increasing', () => {
  let prev = 0;
  for (let l = 1; l <= 60; l++) {
    const v = xpForLevel(l);
    assert(Number.isInteger(v) && v > 0, `level ${l} gave ${v}`);
    assert(v >= prev, `not monotonic at level ${l}`);
    prev = v;
  }
});
t('meta costs grow with level', () => {
  for (let l = 0; l < 5; l++) assert(metaCost(40, l + 1) > metaCost(40, l));
  assert(metaCost(30, 0) === 30);
});
t('cores: greed increases payout, win pays bonus, floor of 1', () => {
  const base = coresEarned(100, 300, 1, 0, false);
  assert(coresEarned(100, 300, 1, 5, false) > base, 'greed had no effect');
  assert(coresEarned(100, 300, 1, 0, true) > base, 'win bonus missing');
  assert(coresEarned(0, 0, 0, 0, false) === 1, 'minimum payout violated');
});
t('mergeSave: round-trips a valid save', () => {
  const s = defaultSave();
  s.cores = 123; s.meta.vit = 3; s.stats.best = 245; s.settings.sound = false;
  const r = mergeSave(JSON.parse(JSON.stringify(s)));
  assert(r.cores === 123 && r.meta.vit === 3 && r.stats.best === 245 && r.settings.sound === false);
});
t('mergeSave: rejects garbage without throwing', () => {
  for (const raw of [null, undefined, 'hi', 42, [], { cores: 'NaN', meta: 7, stats: 'x', settings: 3 },
    { cores: Infinity, meta: { vit: 'lots' }, stats: { best: -5 } }]) {
    const r = mergeSave(raw);
    assert(r.cores === 0 && Object.keys(r.meta).length === 0, 'garbage leaked into save');
    assert(r.stats.best === 0 && r.settings.sound === true, 'defaults not applied');
  }
});
t('mergeSave: clamps negative cores and floors floats', () => {
  assert(mergeSave({ cores: -50 }).cores === 0);
  assert(mergeSave({ cores: 12.9 }).cores === 12);
  assert(mergeSave({ meta: { pow: 2.7 } }).meta.pow === 2);
});
t('fmtTime formats minutes:seconds', () => {
  assert(fmtTime(0) === '0:00' && fmtTime(65) === '1:05' && fmtTime(600) === '10:00');
});
t('repTier maps reputation to tiers monotonically', () => {
  assert(repTier(0) === 0 && repTier(59) === 0 && repTier(60) === 1);
  assert(repTier(REP_TIERS[REP_TIERS.length - 1].at + 999) === REP_TIERS.length - 1);
});
t('sanitizeItem accepts a valid item and rounds mods', () => {
  const it = sanitizeItem({ uid: 3, name: 'Lethal Chip', slot: 'chip', rarity: 'rare',
    mods: { dmg: 11.91, hp: 20 }, price: 99.7 });
  assert(it && it.mods.dmg === 11.9 && it.mods.hp === 20 && it.price === 100 && it.uid === 3);
});
t('sanitizeItem rejects garbage', () => {
  for (const raw of [null, 7, 'x', {}, { name: 'a', slot: 'hat', rarity: 'rare', mods: { dmg: 5 } },
    { name: 'a', slot: 'chip', rarity: 'mythic', mods: { dmg: 5 } },
    { name: 'a', slot: 'chip', rarity: 'rare', mods: {} },
    { name: 'a', slot: 'chip', rarity: 'rare', mods: { dmg: -5, evil: 99 } },
    { name: 'a'.repeat(99), slot: 'chip', rarity: 'rare', mods: { dmg: 5 } }]) {
    assert(sanitizeItem(raw) === null, 'accepted: ' + JSON.stringify(raw));
  }
});
t('sanitizeItem strips unknown mod keys', () => {
  const it = sanitizeItem({ name: 'a', slot: 'shell', rarity: 'common', mods: { hp: 10, hax: 999 } });
  assert(it && it.mods.hp === 10 && !('hax' in it.mods));
});
t('mergeSave v2: round-trips inventory, equip, rep, quests', () => {
  const s = defaultSave();
  s.cores = 50; s.citySeed = 1234; s.rep.kessler = 80;
  s.inventory.push({ uid: 1, name: 'Bulwark Shell', slot: 'shell', rarity: 'epic', mods: { hp: 40 }, price: 200 });
  s.equip.chip = { uid: 2, name: 'Sage Chip', slot: 'chip', rarity: 'rare', mods: { xp: 15 }, price: 120 };
  s.quests.active.k1 = { p: 30 };
  s.quests.done.push('a1');
  s.quests.bounties.forge = 2;
  const r = mergeSave(JSON.parse(JSON.stringify(s)));
  assert(r.citySeed === 1234 && r.rep.kessler === 80);
  assert(r.inventory.length === 1 && r.inventory[0].mods.hp === 40);
  assert(r.equip.chip && r.equip.chip.mods.xp === 15);
  assert(r.quests.active.k1.p === 30 && r.quests.done[0] === 'a1' && r.quests.bounties.forge === 2);
});
t('mergeSave v2: filters corrupt items, wrong-slot equips, junk quests', () => {
  const r = mergeSave({
    inventory: [{ name: 'ok', slot: 'chip', rarity: 'rare', mods: { dmg: 5 } }, { slot: 'hat' }, 42],
    equip: { shell: { name: 'wrong', slot: 'chip', rarity: 'rare', mods: { dmg: 5 } } },
    rep: { kessler: -10, aurora: 'lots' },
    quests: { active: { k1: { p: 'NaN' }, a1: { p: 5 } }, done: ['k1', 'k1', 42] },
  });
  assert(r.inventory.length === 1, 'corrupt items leaked');
  assert(r.equip.shell === null, 'wrong-slot equip leaked');
  assert(r.rep.kessler === 0 && r.rep.aurora === 0);
  assert(!r.quests.active.k1 && r.quests.active.a1.p === 5);
  assert(r.quests.done.length === 1, 'done dedupe/filter failed: ' + JSON.stringify(r.quests.done));
});
t('mergeSave clamps squad size to 1-4 and defaults to solo', () => {
  assert(defaultSave().settings.party === 1);
  assert(mergeSave({ settings: { party: 3 } }).settings.party === 3);
  assert(mergeSave({ settings: { party: 99 } }).settings.party === 4);
  assert(mergeSave({ settings: { party: -2 } }).settings.party === 1);
  assert(mergeSave({ settings: { party: 'four' } }).settings.party === 1);
});
t('mergeSave migrates a v1 save, preserving cores/meta/stats', () => {
  const v1 = { v: 1, cores: 321, meta: { vit: 2 }, stats: { best: 100, kills: 50, runs: 3, wins: 1 },
    settings: { sound: false } };
  const r = mergeSave(v1);
  assert(r.v === 2 && r.cores === 321 && r.meta.vit === 2 && r.stats.best === 100);
  assert(r.inventory.length === 0 && r.quests.done.length === 0 && r.rep.kessler === 0);
});

console.log(`\npure.test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
