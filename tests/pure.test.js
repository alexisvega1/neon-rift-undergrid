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
  Object.assign(arguments[0], {clamp, lerp, xpForLevel, metaCost, coresEarned, defaultSave, mergeSave, fmtTime});
`)(exported);
const { clamp, lerp, xpForLevel, metaCost, coresEarned, defaultSave, mergeSave, fmtTime } = exported;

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

console.log(`\npure.test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
